# Vending Machine Software – Database Schema

## Overview

This document is the first version of the database design: every table, what it stores, its primary key, and the foreign keys that connect it to other tables. More columns will be added during development; what we agree on now is the list of tables and how they connect.

**Decisions this design is built on**

| Area             | Decision                                                                                                                                                             |
|------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Roles            | Administrator (our company, sees everything), Admin (client who rents machines, sees only machines assigned to them), Warehouse Manager, Refiller. More roles later. |
| Access           | Administrator assigns whole warehouses and/or single machines to users.                                                                                              |
| Refilling        | Done from the dashboard and from the machine screen (Refiller ID + PIN).                                                                                             |
| Stock path       | Warehouse → refiller → machine slot. We always know how much stock each refiller is holding.                                                                         |
| Stock in         | Stock is simply received into a warehouse. No suppliers or purchase orders.                                                                                          |
| Batches          | Batch and expiry are tracked all the way down to each machine slot.                                                                                                  |
| Price            | Each product has an MRP. Each slot has its own selling price, never above MRP.                                                                                       |
| Temperature      | Only the latest reading is stored. The dashboard can set the target temperature.                                                                                     |
| Popular badge    | Ticked manually by the admin.                                                                                                                                        |
| Refunds          | A confirmed stuck item is refunded automatically. Unknown results go to manual review.                                                                               |
| Grouping         | Machines belong to one warehouse and can be in several machine groups.                                                                                               |
| Machine models   | Several models, each with its own standard tray and slot layout.                                                                                                     |
| Images           | Stored as files on the server; the database keeps only the file path.                                                                                                |
| Helpline         | One number for all machines, kept in system settings.                                                                                                                |
| Not included now | Offers, cash or offline sales, purchasing, GPS or attendance, service tickets, contract details.                                                                     |

**Conventions used in every table**

| Rule        | What it means                                                                                                                                                                           |
|-------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Names       | Lower-case table and column names with underscores (machine_slots, created_at).                                                                                                         |
| Primary key | id, a bigint that the database numbers automatically. Records created on the machine (orders, events) also carry a uuid made on the machine, so a retried request is never saved twice. |
| Foreign key | Named after the table it points to: machine_id points to machines.id.                                                                                                                   |
| Money       | Whole paise in bigint columns ending in \_paise (₹32 = 3200). Never decimals.                                                                                                           |
| Time        | timestamptz, always stored in UTC. Every table has created_at; editable tables also have updated_at.                                                                                    |
| Status      | A short text value (active, blocked) checked against an allowed list.                                                                                                                   |
| Deleting    | Records are never deleted once other records point to them; they are switched to inactive.                                                                                              |
| JSON        | jsonb only for raw data from Razorpay or the machine hardware. Business data stays in normal columns.                                                                                   |

## In the tables below, PK = primary key, FK = foreign key, UQ = must be unique.

## 1. Starting the database on Hostinger KVM 1

Development runs on one Hostinger KVM 1 server (1 vCPU, 4 GB RAM, 50 GB NVMe disk) with Ubuntu. The database, the backend and the image folder all sit on it, so we keep PostgreSQL small and closed to the outside world. These are the steps in order, as a guide for the developer doing it, not the exact commands.

1.  **Prepare the server.** Update Ubuntu, create a normal admin user (not root), log in with SSH keys only, and turn on the firewall: allow SSH only from the office IP, plus web traffic (80 and 443). The database port (5432) stays closed.

2.  **Install PostgreSQL.** Use PostgreSQL's official package source and install version 17 or 18. Use the same version we will use in production later.

3.  **Lock it down.** PostgreSQL listens only on the server itself (localhost). Every login needs a password (scram-sha-256). Give the built-in postgres superuser a strong password and never use it from the app.

4.  **Size it for 4 GB of RAM.** About 1 GB for PostgreSQL's own memory (shared_buffers), 3 GB as the cache estimate, a small memory per query (about 8 MB), and at most 50 connections. The backend uses a connection pool so it never needs more.

5.  **Create three database users.**

    - an **owner** user, used only to create and change tables;

    - an **app** user for the backend, which can read and write data but cannot change or drop tables;

    - a **read-only** user for reports and pgAdmin browsing.

6.  **Create the database.** One database (for example vending_db), owned by the owner user, with UTF-8 text and UTC time zone. Turn on two extensions: pgcrypto (for UUIDs) and citext (for case-insensitive emails).

7.  **Create the tables through migration files, not by hand.** Every table in this document is written as a numbered SQL migration file kept in the backend code, using a migration tool (for example node-pg-migrate, Knex or Prisma Migrate). Running the migrations builds the same database on any server. Order of creation, so every foreign key has something to point to:

    1.  roles, permissions, warehouses, locations, machine models, brands, categories

    2.  users and access tables

    3.  machines, slots, groups, devices

    4.  products, images, batches

    5.  inventory, refill, orders, payments, dispensing

    6.  errors, alerts, settings and logs

8.  **Load the starting data (seed).** The four roles and their permissions, the first Administrator account, system settings (max 5 items, timeouts, helpline number) and the first machine model's layout.

9.  **Connect pgAdmin safely.** pgAdmin on a developer's laptop connects through an SSH tunnel, never through an open database port.

10. **Switch on backups before any real data.** A nightly full backup plus change-log (WAL) archiving every minute, both copied off the server, with a restore test every week. Same plan as in the Project Workflow document.

11. **Watch the disk.** 50 GB fills faster than KVM 2's 100 GB. Alert at 70%, act at 80%. If the pilot grows, move to KVM 2; the migration files rebuild the same tables there.

## 2. Table map

The database has 52 tables in nine areas. Each area has its own section below with the columns and a smaller ER diagram.

| Area                                         | Tables                                                                                                                                                                         | Count |
|----------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|-------|
| 1\. Users and access                         | roles, permissions, role_permissions, users, user_sessions, user_warehouse_access, user_machine_access, audit_logs                                                             | 8     |
| 2\. Warehouses, locations and groups         | warehouses, locations, machine_groups, machine_group_members                                                                                                                   | 4     |
| 3\. Machine models, machines and slots       | machine_models, model_layout_slots, machines, machine_slots, machine_config_versions                                                                                           | 5     |
| 4\. Machine device, connectivity and updates | machine_devices, machine_pairing_codes, machine_status_history, machine_commands, service_access_codes, service_mode_sessions, app_releases, app_rollouts, machine_app_updates | 9     |
| 5\. Products                                 | brands, categories, products, product_images, product_batches, price_history                                                                                                   | 6     |
| 6\. Inventory and batches                    | stock_receipts, stock_receipt_items, warehouse_inventory, refiller_inventory, machine_slot_batches, stock_adjustments, inventory_ledger                                        | 7     |
| 7\. Refilling                                | refill_tasks, refill_items                                                                                                                                                     | 2     |
| 8\. Sales, payments and dispensing           | cart_sessions, orders, order_items, payments, payment_events, refunds, dispense_events                                                                                         | 7     |
| 9\. Errors, alerts and system                | machine_errors, alerts, processed_events, system_settings                                                                                                                      | 4     |

### Overview ER diagram

The main tables and how they connect. \|\|--o{ means “one to many”: one warehouse has many machines.

<img src="media/schema/media/image1.png" style="width:5.46667in;height:8.2in" alt="Overview ER diagram" />

## 1. Users and access

Who can log in, what their role allows, and which warehouses and machines they can see. An Administrator sees everything. Every other user sees only the warehouses and machines assigned to them in user_warehouse_access and user_machine_access. Refillers also use their Refiller ID and PIN to sign in on the machine screen.

<img src="media/schema/media/image2.png" style="width:6in;height:3.22959in" alt="ER diagram: users and access" />

### roles

The four roles: administrator, admin, warehouse_manager, refiller.

| Column      | Type        | Key | Notes                                                     |
|-------------|-------------|-----|-----------------------------------------------------------|
| id          | bigint      | PK  |                                                           |
| code        | text        | UQ  | administrator, admin, warehouse_manager, refiller         |
| name        | text        |     | Name shown in the dashboard                               |
| description | text        |     |                                                           |
| is_system   | boolean     |     | True for the four built-in roles, which cannot be deleted |
| created_at  | timestamptz |     |                                                           |

### permissions

Every action that can be allowed or blocked, such as refunds.initiate or machines.edit.

| Column      | Type   | Key | Notes                                       |
|-------------|--------|-----|---------------------------------------------|
| id          | bigint | PK  |                                             |
| code        | text   | UQ  | module.action, for example slots.edit_price |
| module      | text   |     | Machines, Inventory, Refill, Sales…         |
| description | text   |     |                                             |

### role_permissions

Which permissions each role has.

| Column        | Type   | Key                  | Notes |
|---------------|--------|----------------------|-------|
| role_id       | bigint | PK, FK → roles       |       |
| permission_id | bigint | PK, FK → permissions |       |

### users

Everyone who logs in to the dashboard or signs in on a machine as a refiller.

| Column                 | Type        | Key        | Notes                                                   |
|------------------------|-------------|------------|---------------------------------------------------------|
| id                     | bigint      | PK         |                                                         |
| role_id                | bigint      | FK → roles |                                                         |
| full_name              | text        |            |                                                         |
| email                  | citext      | UQ         | Login for the dashboard                                 |
| phone                  | text        |            |                                                         |
| password_hash          | text        |            | Never the plain password                                |
| refiller_code          | text        | UQ         | Refiller ID typed on the machine screen; refillers only |
| machine_pin_hash       | text        |            | Refiller PIN, stored as a hash                          |
| pin_failed_attempts    | int         |            | Locks the PIN after repeated wrong tries                |
| pin_locked_until       | timestamptz |            |                                                         |
| status                 | text        |            | active, inactive, blocked                               |
| last_login_at          | timestamptz |            |                                                         |
| created_by             | bigint      | FK → users | Who created this user                                   |
| created_at, updated_at | timestamptz |            |                                                         |

### user_sessions

Dashboard log-ins, so a session can be logged out or cut off.

| Column                             | Type        | Key        | Notes                      |
|------------------------------------|-------------|------------|----------------------------|
| id                                 | uuid        | PK         |                            |
| user_id                            | bigint      | FK → users |                            |
| refresh_token_hash                 | text        | UQ         | Hash only, never the token |
| ip_address                         | inet        |            |                            |
| user_agent                         | text        |            | Browser                    |
| created_at, expires_at, revoked_at | timestamptz |            |                            |

### user_warehouse_access

Warehouses given to a user. The user sees every machine of that warehouse.

| Column                  | Type        | Key             | Notes                        |
|-------------------------|-------------|-----------------|------------------------------|
| id                      | bigint      | PK              |                              |
| user_id                 | bigint      | FK → users      |                              |
| warehouse_id            | bigint      | FK → warehouses |                              |
| assigned_by             | bigint      | FK → users      |                              |
| assigned_at, removed_at | timestamptz |                 | Removed rows stay as history |

One active row per user and warehouse.

### user_machine_access

Single machines given to a user, for example machines rented to an Admin or a refiller's machines.

| Column                  | Type        | Key           | Notes |
|-------------------------|-------------|---------------|-------|
| id                      | bigint      | PK            |       |
| user_id                 | bigint      | FK → users    |       |
| machine_id              | bigint      | FK → machines |       |
| assigned_by             | bigint      | FK → users    |       |
| assigned_at, removed_at | timestamptz |               |       |

One active row per user and machine.

### audit_logs

A permanent record of every important change. Rows are only ever added, never edited.

| Column                 | Type        | Key           | Notes                                      |
|------------------------|-------------|---------------|--------------------------------------------|
| id                     | bigint      | PK            |                                            |
| actor_user_id          | bigint      | FK → users    | Empty when a machine made the change       |
| actor_machine_id       | bigint      | FK → machines | Empty when a user made the change          |
| action                 | text        |               | price.changed, refund.initiated…           |
| entity_type, entity_id | text        |               | The table and row that changed             |
| old_values, new_values | jsonb       |               | Before and after                           |
| reason                 | text        |               | Required for stock corrections and refunds |
| ip_address             | inet        |               |                                            |
| request_id             | text        |               | Links to the backend request log           |
| created_at             | timestamptz |               |                                            |

## 2. Warehouses, locations and machine groups

Where stock is kept, where machines stand, and how machines are grouped for updates and reports.

### warehouses

The places where stock is received and stored before refillers take it out.

| Column                        | Type        | Key | Notes                             |
|-------------------------------|-------------|-----|-----------------------------------|
| id                            | bigint      | PK  |                                   |
| code                          | text        | UQ  | Short code, for example WH-MUM-01 |
| name                          | text        |     |                                   |
| address, city, state, pincode | text        |     |                                   |
| phone                         | text        |     |                                   |
| status                        | text        |     | active, inactive                  |
| created_at, updated_at        | timestamptz |     |                                   |

### locations

The sites where machines are installed, such as an office, a gym or a college.

| Column                                     | Type         | Key | Notes                                 |
|--------------------------------------------|--------------|-----|---------------------------------------|
| id                                         | bigint       | PK  |                                       |
| name                                       | text         |     | Site name                             |
| location_type                              | text         |     | office, gym, college, hospital, other |
| address, city, state, pincode              | text         |     |                                       |
| latitude, longitude                        | numeric(9,6) |     | For the map view                      |
| contact_name, contact_phone, contact_email | text         |     | Person in charge at the site          |
| status                                     | text         |     | active, inactive                      |
| created_at, updated_at                     | timestamptz  |     |                                       |

### machine_groups

Named groups of machines, for example "Mumbai offices". Used to send updates and filter reports.

| Column                 | Type        | Key        | Notes |
|------------------------|-------------|------------|-------|
| id                     | bigint      | PK         |       |
| name                   | text        | UQ         |       |
| description            | text        |            |       |
| created_by             | bigint      | FK → users |       |
| created_at, updated_at | timestamptz |            |       |

### machine_group_members

Which machines are in which group. A machine can be in more than one group.

| Column     | Type        | Key                     | Notes |
|------------|-------------|-------------------------|-------|
| group_id   | bigint      | PK, FK → machine_groups |       |
| machine_id | bigint      | PK, FK → machines       |       |
| added_at   | timestamptz |                         |       |

## 4. Machine models, machines and slots

A machine model is the hardware type and its tray layout. Each machine is one physical unit. Each machine has slots, and each slot holds one product at its own price.

<img src="media/schema/media/image3.png" style="width:6in;height:3.35204in" alt="ER diagram: warehouses, locations, groups, models, machines and slots (sections 4 and 5)" />

### machine_models

Hardware types, for example "Orion 10". New models can be added later without code changes.

| Column                 | Type        | Key | Notes                              |
|------------------------|-------------|-----|------------------------------------|
| id                     | bigint      | PK  |                                    |
| name                   | text        | UQ  |                                    |
| manufacturer           | text        |     |                                    |
| board_type             | text        |     | Controller board used by the model |
| tray_count             | int         |     |                                    |
| total_slot_positions   | int         |     |                                    |
| notes                  | text        |     |                                    |
| status                 | text        |     | active, inactive                   |
| created_at, updated_at | timestamptz |     |                                    |

### model_layout_slots

The default slot layout of a model. Used to create a new machine's slots in one go.

| Column           | Type    | Key                 | Notes                                            |
|------------------|---------|---------------------|--------------------------------------------------|
| id               | bigint  | PK                  |                                                  |
| model_id         | bigint  | FK → machine_models |                                                  |
| tray_no          | int     |                     |                                                  |
| slot_no          | int     |                     | Unique within the model                          |
| slot_type        | text    |                     | spring, belt                                     |
| default_capacity | int     |                     |                                                  |
| is_usable        | boolean |                     | False for positions hidden by double-width slots |

Unique: (model_id, slot_no).

### machines

Each physical vending machine.

| Column                                 | Type         | Key                 | Notes                                             |
|----------------------------------------|--------------|---------------------|---------------------------------------------------|
| id                                     | bigint       | PK                  |                                                   |
| machine_code                           | text         | UQ                  | Shown on screen, for example VM-0142              |
| name                                   | text         |                     |                                                   |
| serial_number                          | text         | UQ                  | From the manufacturer                             |
| model_id                               | bigint       | FK → machine_models |                                                   |
| warehouse_id                           | bigint       | FK → warehouses     | Warehouse that refills it                         |
| location_id                            | bigint       | FK → locations      | Where it stands                                   |
| status                                 | text         |                     | new, active, maintenance, out_of_service, retired |
| connectivity                           | text         |                     | online, offline                                   |
| last_seen_at                           | timestamptz  |                     | Last heartbeat                                    |
| installed_at                           | date         |                     |                                                   |
| working_start_time, working_end_time   | time         |                     | Hours the machine sells                           |
| refill_window_start, refill_window_end | time         |                     | Preferred refill hours                            |
| app_version                            | text         |                     | Screen app version now running                    |
| config_version                         | int          |                     | Latest config the machine confirmed               |
| current_temperature_c                  | numeric(4,1) |                     | Latest reading only                               |
| temperature_read_at                    | timestamptz  |                     |                                                   |
| target_temperature_c                   | numeric(4,1) |                     | Set from the dashboard                            |
| target_temperature_set_by              | bigint       | FK → users          |                                                   |
| kiosk_mode_state                       | text         |                     | locked, unlocked                                  |
| service_mode_active                    | boolean      |                     |                                                   |
| created_by                             | bigint       | FK → users          |                                                   |
| created_at, updated_at                 | timestamptz  |                     |                                                   |

### machine_slots

Each slot in a machine: which product it holds, how many, and at what price.

| Column               | Type        | Key           | Notes                                                   |
|----------------------|-------------|---------------|---------------------------------------------------------|
| id                   | bigint      | PK            |                                                         |
| machine_id           | bigint      | FK → machines |                                                         |
| tray_no              | int         |               |                                                         |
| slot_no              | int         |               | Unique within the machine                               |
| slot_code            | text        |               | Label shown on the product card, for example 12         |
| slot_type            | text        |               | spring, belt                                            |
| product_id           | bigint      | FK → products | Empty when no product is assigned                       |
| capacity             | int         |               |                                                         |
| quantity_on_hand     | int         |               | Total of its batch rows in machine_slot_batches         |
| selling_price_paise  | bigint      |               | Must not be more than the product's MRP                 |
| is_visible           | boolean     |               | Show on the kiosk                                       |
| is_enabled           | boolean     |               | Can be sold                                             |
| status               | text        |               | ok, blocked, faulty                                     |
| consecutive_failures | int         |               | Slot is blocked after repeated failures                 |
| blocked_at           | timestamptz |               |                                                         |
| stock_verified       | boolean     |               | False after an UNKNOWN dispense until a refiller checks |
| version              | int         |               | Stops two people overwriting each other                 |
| updated_at           | timestamptz |               |                                                         |

Unique: (machine_id, slot_no). Check: quantity_on_hand between 0 and capacity.

### machine_config_versions

A saved copy of a machine's full setup each time it changes, so the machine can download it and old setups can be seen.

| Column          | Type        | Key           | Notes                                               |
|-----------------|-------------|---------------|-----------------------------------------------------|
| id              | bigint      | PK            |                                                     |
| machine_id      | bigint      | FK → machines |                                                     |
| version_no      | int         |               |                                                     |
| snapshot        | jsonb       |               | Slots, products, prices and settings at that moment |
| changed_by      | bigint      | FK → users    |                                                     |
| change_note     | text        |               |                                                     |
| created_at      | timestamptz |               |                                                     |
| acknowledged_at | timestamptz |               | When the machine confirmed it applied it            |

Unique: (machine_id, version_no).

## 5. Device, connectivity, service mode and app updates

How a tablet is paired to a machine, how the server sends it commands, how a technician gets into service mode, and how new app versions are rolled out.

<img src="media/schema/media/image4.png" style="width:6in;height:3.45918in" alt="ER diagram: device, service mode and app updates" />

### machine_devices

The Android tablet paired to a machine. If a tablet is replaced, the old row is revoked and a new one is added.

| Column                              | Type        | Key           | Notes                                  |
|-------------------------------------|-------------|---------------|----------------------------------------|
| id                                  | bigint      | PK            |                                        |
| machine_id                          | bigint      | FK → machines |                                        |
| device_uid                          | text        | UQ            | ID generated by the app on first start |
| device_model                        | text        |               |                                        |
| os_version                          | text        |               |                                        |
| token_hash                          | text        |               | Device login token, stored as a hash   |
| status                              | text        |               | active, revoked                        |
| paired_at, revoked_at, last_seen_at | timestamptz |               |                                        |

Only one active device per machine.

### machine_pairing_codes

The one-time PIN made in the dashboard and typed on the new tablet to pair it.

| Column                          | Type        | Key                  | Notes                            |
|---------------------------------|-------------|----------------------|----------------------------------|
| id                              | bigint      | PK                   |                                  |
| machine_id                      | bigint      | FK → machines        |                                  |
| code_hash                       | text        |                      | PIN stored as a hash             |
| created_by                      | bigint      | FK → users           |                                  |
| created_at, expires_at, used_at | timestamptz |                      | Expires after a few minutes      |
| used_by_device_id               | bigint      | FK → machine_devices |                                  |
| failed_attempts                 | int         |                      |                                  |
| status                          | text        |                      | active, used, expired, cancelled |

### machine_status_history

Every change of a machine's status, for uptime reports.

| Column               | Type        | Key           | Notes                                        |
|----------------------|-------------|---------------|----------------------------------------------|
| id                   | bigint      | PK            |                                              |
| machine_id           | bigint      | FK → machines |                                              |
| status               | text        |               | online, offline, maintenance, out_of_service |
| reason               | text        |               |                                              |
| started_at, ended_at | timestamptz |               | ended_at empty while still in this status    |

### machine_commands

Instructions the server sends to a machine, and the result.

| Column                                | Type        | Key           | Notes                                                                                             |
|---------------------------------------|-------------|---------------|---------------------------------------------------------------------------------------------------|
| id                                    | uuid        | PK            |                                                                                                   |
| machine_id                            | bigint      | FK → machines |                                                                                                   |
| command_type                          | text        |               | sync_config, maintenance_on, set_temperature, restart_app, upload_logs, motor_home, test_dispense |
| payload                               | jsonb       |               | Command details                                                                                   |
| status                                | text        |               | pending, delivered, done, failed, expired                                                         |
| issued_by                             | bigint      | FK → users    |                                                                                                   |
| issued_at, delivered_at, completed_at | timestamptz |               |                                                                                                   |
| result                                | jsonb       |               | What the machine sent back                                                                        |

### service_access_codes

Short-lived codes that open service mode or exit kiosk mode on a machine.

| Column                                     | Type        | Key           | Notes               |
|--------------------------------------------|-------------|---------------|---------------------|
| id                                         | bigint      | PK            |                     |
| machine_id                                 | bigint      | FK → machines |                     |
| issued_to_user_id                          | bigint      | FK → users    | Optional            |
| code_hash                                  | text        |               |                     |
| purpose                                    | text        |               | service, kiosk_exit |
| issued_by                                  | bigint      | FK → users    |                     |
| issued_at, expires_at, used_at, revoked_at | timestamptz |               |                     |

### service_mode_sessions

Each time someone opened service mode on a machine, and what they did.

| Column               | Type        | Key                       | Notes                                  |
|----------------------|-------------|---------------------------|----------------------------------------|
| id                   | bigint      | PK                        |                                        |
| machine_id           | bigint      | FK → machines             |                                        |
| user_id              | bigint      | FK → users                | Refiller who logged in with ID and PIN |
| access_code_id       | bigint      | FK → service_access_codes | When a code was used instead           |
| login_method         | text        |                           | refiller_pin, access_code              |
| started_at, ended_at | timestamptz |                           |                                        |
| end_reason           | text        |                           | logout, timeout                        |
| actions              | jsonb       |                           | Short list of actions taken            |

### app_releases

Each screen app version uploaded for over-the-air updates. The APK file sits in file storage; only its path is kept here.

| Column          | Type        | Key        | Notes                                     |
|-----------------|-------------|------------|-------------------------------------------|
| id              | bigint      | PK         |                                           |
| version_name    | text        | UQ         | For example 2.3.1                         |
| version_code    | int         | UQ         | Android version code                      |
| file_key        | text        |            | Path to the APK in storage                |
| checksum_sha256 | text        |            | Machine checks the file before installing |
| size_bytes      | bigint      |            |                                           |
| release_notes   | text        |            |                                           |
| status          | text        |            | draft, released, withdrawn                |
| created_by      | bigint      | FK → users |                                           |
| created_at      | timestamptz |            |                                           |

### app_rollouts

Which machines should get a release: all, one group, one warehouse, or one machine.

| Column              | Type        | Key                 | Notes                                |
|---------------------|-------------|---------------------|--------------------------------------|
| id                  | bigint      | PK                  |                                      |
| release_id          | bigint      | FK → app_releases   |                                      |
| target_type         | text        |                     | all, group, warehouse, machine       |
| target_group_id     | bigint      | FK → machine_groups | Filled only for its target type      |
| target_warehouse_id | bigint      | FK → warehouses     |                                      |
| target_machine_id   | bigint      | FK → machines       |                                      |
| status              | text        |                     | active, paused, completed, cancelled |
| started_by          | bigint      | FK → users          |                                      |
| started_at          | timestamptz |                     |                                      |

### machine_app_updates

The update progress of each machine for a release.

| Column        | Type        | Key               | Notes                                                |
|---------------|-------------|-------------------|------------------------------------------------------|
| id            | bigint      | PK                |                                                      |
| machine_id    | bigint      | FK → machines     |                                                      |
| release_id    | bigint      | FK → app_releases |                                                      |
| rollout_id    | bigint      | FK → app_rollouts |                                                      |
| status        | text        |                   | pending, downloading, installed, failed, rolled_back |
| error_message | text        |                   |                                                      |
| updated_at    | timestamptz |                   |                                                      |

Unique: (machine_id, release_id).

## 6. Products

The product catalogue, its images, its batches with expiry dates, and every price change.

<img src="media/schema/media/image5.png" style="width:6in;height:4.28571in" alt="ER diagram: products" />

### brands

| Column                 | Type        | Key | Notes            |
|------------------------|-------------|-----|------------------|
| id                     | bigint      | PK  |                  |
| name                   | text        | UQ  |                  |
| status                 | text        |     | active, inactive |
| created_at, updated_at | timestamptz |     |                  |

### categories

The category tabs shown on the screen app, for example Drinks and Snacks.

| Column                 | Type        | Key | Notes                       |
|------------------------|-------------|-----|-----------------------------|
| id                     | bigint      | PK  |                             |
| name                   | text        | UQ  |                             |
| sort_order             | int         |     | Order of tabs on the screen |
| status                 | text        |     | active, inactive            |
| created_at, updated_at | timestamptz |     |                             |

### products

Every item that can be sold.

| Column                 | Type        | Key             | Notes                                  |
|------------------------|-------------|-----------------|----------------------------------------|
| id                     | bigint      | PK              |                                        |
| sku                    | text        | UQ              | Internal product code                  |
| name                   | text        |                 |                                        |
| brand_id               | bigint      | FK → brands     |                                        |
| category_id            | bigint      | FK → categories |                                        |
| description            | text        |                 |                                        |
| size_value             | numeric     |                 | For example 200                        |
| size_unit              | text        |                 | ml, g, pcs                             |
| uom                    | text        |                 | Unit it is stocked in, for example box |
| pieces_per_uom         | int         |                 | For example 24 bottles per box         |
| barcode                | text        |                 |                                        |
| shelf_life_days        | int         |                 |                                        |
| mrp_paise              | bigint      |                 | Printed MRP                            |
| default_price_paise    | bigint      |                 | Starting price for new slots           |
| is_popular             | boolean     |                 | Shows the POPULAR badge; set by hand   |
| low_stock_threshold    | int         |                 | Alert level                            |
| status                 | text        |                 | active, inactive                       |
| created_at, updated_at | timestamptz |                 |                                        |

### product_images

The image files of a product. Only the file path is stored, not the image itself.

| Column        | Type        | Key           | Notes                             |
|---------------|-------------|---------------|-----------------------------------|
| id            | bigint      | PK            |                                   |
| product_id    | bigint      | FK → products |                                   |
| file_key      | text        |               | Path to the full image in storage |
| thumb_key     | text        |               | Path to the small version         |
| width, height | int         |               |                                   |
| size_bytes    | bigint      |               |                                   |
| is_primary    | boolean     |               | The image shown on the screen app |
| status        | text        |               | active, deleted                   |
| uploaded_by   | bigint      | FK → users    |                                   |
| uploaded_at   | timestamptz |               |                                   |

### product_batches

Each batch of a product, with its expiry date. Used to sell the oldest stock first.

| Column      | Type        | Key           | Notes               |
|-------------|-------------|---------------|---------------------|
| id          | bigint      | PK            |                     |
| product_id  | bigint      | FK → products |                     |
| batch_no    | text        |               | Printed on the pack |
| mfg_date    | date        |               |                     |
| expiry_date | date        |               |                     |
| created_at  | timestamptz |               |                     |

Unique: (product_id, batch_no).

### price_history

Every change of MRP or selling price, either for the product or for one slot.

| Column                       | Type        | Key                | Notes                            |
|------------------------------|-------------|--------------------|----------------------------------|
| id                           | bigint      | PK                 |                                  |
| product_id                   | bigint      | FK → products      |                                  |
| machine_slot_id              | bigint      | FK → machine_slots | Empty for a product-level change |
| mrp_paise                    | bigint      |                    |                                  |
| selling_price_paise          | bigint      |                    |                                  |
| effective_from, effective_to | timestamptz |                    |                                  |
| changed_by                   | bigint      | FK → users         |                                  |
| Reason                       | text        |                    |                                  |

## 7. Inventory

Stock is tracked in four places: the warehouse, the refiller's hands, the machine slot, and (for each slot) which batch is inside it. Every movement between them is written to inventory_ledger. The balance tables give the current count fast; the ledger shows how it got there.

<img src="media/schema/media/image6.png" style="width:6in;height:3.08418in" alt="ER diagram: inventory and refill (sections 8 and 9)" />

### stock_receipts

Each delivery of stock into a warehouse.

| Column       | Type        | Key             | Notes                                |
|--------------|-------------|-----------------|--------------------------------------|
| id           | bigint      | PK              |                                      |
| receipt_no   | text        | UQ              |                                      |
| warehouse_id | bigint      | FK → warehouses |                                      |
| source_name  | text        |                 | Who sent it, for example the factory |
| received_at  | timestamptz |                 |                                      |
| status       | text        |                 | draft, received, cancelled           |
| received_by  | bigint      | FK → users      |                                      |
| notes        | text        |                 |                                      |
| created_at   | timestamptz |                 |                                      |

### stock_receipt_items

The products and batches in one delivery.

| Column          | Type   | Key                  | Notes           |
|-----------------|--------|----------------------|-----------------|
| id              | bigint | PK                   |                 |
| receipt_id      | bigint | FK → stock_receipts  |                 |
| product_id      | bigint | FK → products        |                 |
| batch_id        | bigint | FK → product_batches |                 |
| received_qty    | int    |                      |                 |
| accepted_qty    | int    |                      | Goes into stock |
| damaged_qty     | int    |                      |                 |
| unit_cost_paise | bigint |                      | Optional        |

### warehouse_inventory

Current stock in each warehouse, per product and batch.

| Column       | Type        | Key                  | Notes                       |
|--------------|-------------|----------------------|-----------------------------|
| id           | bigint      | PK                   |                             |
| warehouse_id | bigint      | FK → warehouses      |                             |
| product_id   | bigint      | FK → products        |                             |
| batch_id     | bigint      | FK → product_batches |                             |
| qty_on_hand  | int         |                      | Never below 0               |
| qty_reserved | int         |                      | Kept aside for refill tasks |
| qty_damaged  | int         |                      |                             |
| version      | int         |                      | Stops two updates clashing  |
| updated_at   | timestamptz |                      |                             |

Unique: (warehouse_id, product_id, batch_id).

### refiller_inventory

Stock a refiller has taken from the warehouse but not yet loaded or returned.

| Column      | Type        | Key                  | Notes        |
|-------------|-------------|----------------------|--------------|
| id          | bigint      | PK                   |              |
| user_id     | bigint      | FK → users           | The refiller |
| product_id  | bigint      | FK → products        |              |
| batch_id    | bigint      | FK → product_batches |              |
| qty_on_hand | int         |                      |              |
| updated_at  | timestamptz |                      |              |

Unique: (user_id, product_id, batch_id).

### machine_slot_batches

Which batches are inside each slot and how many of each. The total for a slot always equals machine_slots.quantity_on_hand. Sales take from the batch with the nearest expiry first.

| Column          | Type        | Key                  | Notes                     |
|-----------------|-------------|----------------------|---------------------------|
| id              | bigint      | PK                   |                           |
| machine_slot_id | bigint      | FK → machine_slots   |                           |
| batch_id        | bigint      | FK → product_batches |                           |
| quantity        | int         |                      |                           |
| loaded_at       | timestamptz |                      |                           |
| refill_item_id  | bigint      | FK → refill_items    | The refill that loaded it |

Unique: (machine_slot_id, batch_id).

### stock_adjustments

Manual corrections after a count, damage or expiry. Need a reason and an approver.

| Column                    | Type        | Key                  | Notes                                            |
|---------------------------|-------------|----------------------|--------------------------------------------------|
| id                        | bigint      | PK                   |                                                  |
| adjustment_no             | text        | UQ                   |                                                  |
| warehouse_id              | bigint      | FK → warehouses      | Filled for a warehouse correction                |
| machine_slot_id           | bigint      | FK → machine_slots   | Filled for a slot correction                     |
| product_id                | bigint      | FK → products        |                                                  |
| batch_id                  | bigint      | FK → product_batches |                                                  |
| qty_change                | int         |                      | Plus or minus                                    |
| reason                    | text        |                      | count_mismatch, damaged, expired, missing, other |
| status                    | text        |                      | pending, approved, rejected                      |
| requested_by, approved_by | bigint      | FK → users           |                                                  |
| created_at, approved_at   | timestamptz |                      |                                                  |

### inventory_ledger

Every stock movement, ever. Rows are only added, never edited. Any balance can be rebuilt from this table.

| Column                       | Type         | Key                  | Notes                                                                                                                                                    |
|------------------------------|--------------|----------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|
| id                           | bigint       | PK                   |                                                                                                                                                          |
| movement_type                | text         |                      | RECEIPT, ISSUE (warehouse → refiller), REFILL (refiller → slot), RETURN, SALE, DAMAGE, EXPIRED, MISSING, ADJUSTMENT, TEST_DISPENSE, REMOVED_FROM_MACHINE |
| product_id                   | bigint       | FK → products        |                                                                                                                                                          |
| batch_id                     | bigint       | FK → product_batches |                                                                                                                                                          |
| quantity                     | int          |                      | Always positive; from/to give the direction                                                                                                              |
| from_warehouse_id            | bigint       | FK → warehouses      | Only the "from" that applies is filled                                                                                                                   |
| from_user_id                 | bigint       | FK → users           |                                                                                                                                                          |
| from_slot_id                 | bigint       | FK → machine_slots   |                                                                                                                                                          |
| to_warehouse_id              | bigint       | FK → warehouses      | Only the "to" that applies is filled                                                                                                                     |
| to_user_id                   | bigint       | FK → users           |                                                                                                                                                          |
| to_slot_id                   | bigint       | FK → machine_slots   |                                                                                                                                                          |
| balance_after                | int          |                      | Balance at the destination after this move                                                                                                               |
| unit_cost_paise              | bigint       |                      |                                                                                                                                                          |
| reference_type, reference_id | text, bigint |                      | The receipt, refill, order or adjustment that caused it                                                                                                  |
| user_id                      | bigint       | FK → users           | Who did it                                                                                                                                               |
| machine_id                   | bigint       | FK → machines        | For quick machine reports                                                                                                                                |
| created_at                   | timestamptz  |                      |                                                                                                                                                          |

## 8. Refill

A refill task sends a refiller to one machine. It can be created in the dashboard, or started on the machine when the refiller signs in with their Refiller ID and PIN.

### refill_tasks

| Column                   | Type        | Key             | Notes                                              |
|--------------------------|-------------|-----------------|----------------------------------------------------|
| id                       | bigint      | PK              |                                                    |
| task_no                  | text        | UQ              |                                                    |
| machine_id               | bigint      | FK → machines   |                                                    |
| warehouse_id             | bigint      | FK → warehouses | Where the stock comes from                         |
| assigned_to              | bigint      | FK → users      | The refiller                                       |
| created_by               | bigint      | FK → users      |                                                    |
| type                     | text        |                 | scheduled, urgent                                  |
| source                   | text        |                 | dashboard, machine                                 |
| status                   | text        |                 | planned, issued, in_progress, completed, cancelled |
| scheduled_for            | timestamptz |                 |                                                    |
| started_at, completed_at | timestamptz |                 |                                                    |
| cancelled_reason         | text        |                 |                                                    |
| created_at, updated_at   | timestamptz |                 |                                                    |

### refill_items

One row per slot and batch in a refill task. Shows what was planned, what was taken, what went in, and what came back.

| Column          | Type   | Key                  | Notes                         |
|-----------------|--------|----------------------|-------------------------------|
| id              | bigint | PK                   |                               |
| task_id         | bigint | FK → refill_tasks    |                               |
| machine_slot_id | bigint | FK → machine_slots   |                               |
| product_id      | bigint | FK → products        |                               |
| batch_id        | bigint | FK → product_batches |                               |
| planned_qty     | int    |                      |                               |
| issued_qty      | int    |                      | Taken from the warehouse      |
| loaded_qty      | int    |                      | Put into the slot             |
| returned_qty    | int    |                      | Brought back to the warehouse |
| damaged_qty     | int    |                      |                               |
| missing_qty     | int    |                      |                               |

Check: issued = loaded + returned + damaged + missing when the task is completed.

## 9. Sales, payments and refunds

A customer builds a cart (up to 5 items), an order is created, a Razorpay UPI QR is shown, the payment is confirmed by webhook, and each item is dispensed. A STUCK item is refunded automatically; an UNKNOWN result goes to manual review.

<img src="media/schema/media/image7.png" style="width:6in;height:3.57398in" alt="ER diagram: sales, payments, refunds and alerts (sections 10 and 11)" />

### cart_sessions

Carts that were started on the screen, including the ones that timed out or were cleared. Used for drop-off reports.

| Column               | Type        | Key           | Notes                            |
|----------------------|-------------|---------------|----------------------------------|
| id                   | bigint      | PK            |                                  |
| machine_id           | bigint      | FK → machines |                                  |
| client_session_id    | uuid        |               | Made by the screen app           |
| items                | jsonb       |               | Slots and quantities in the cart |
| started_at, ended_at | timestamptz |               |                                  |
| end_reason           | text        |               | timeout, cleared, checkout       |
| order_id             | bigint      | FK → orders   | Filled when it became an order   |

### orders

One row per checkout.

| Column                                          | Type        | Key           | Notes                                                                                                     |
|-------------------------------------------------|-------------|---------------|-----------------------------------------------------------------------------------------------------------|
| id                                              | bigint      | PK            |                                                                                                           |
| order_no                                        | text        | UQ            | Shown to the customer, for example A7K-2041                                                               |
| machine_id                                      | bigint      | FK → machines |                                                                                                           |
| idempotency_key                                 | uuid        |               | Made by the machine; stops duplicate orders on retry                                                      |
| status                                          | text        |               | created, awaiting_payment, paid, dispensing, completed, partially_completed, cancelled, expired, refunded |
| subtotal_mrp_paise                              | bigint      |               | Total at MRP                                                                                              |
| discount_paise                                  | bigint      |               | MRP minus selling price                                                                                   |
| total_paise                                     | bigint      |               | Amount charged                                                                                            |
| item_count                                      | int         |               | Max 5                                                                                                     |
| created_at, paid_at, completed_at, cancelled_at | timestamptz |               |                                                                                                           |

Unique: (machine_id, idempotency_key).

### order_items

Each line in an order.

| Column                                 | Type   | Key                | Notes                                        |
|----------------------------------------|--------|--------------------|----------------------------------------------|
| id                                     | bigint | PK                 |                                              |
| order_id                               | bigint | FK → orders        |                                              |
| line_no                                | int    |                    |                                              |
| machine_slot_id                        | bigint | FK → machine_slots |                                              |
| product_id                             | bigint | FK → products      |                                              |
| quantity                               | int    |                    |                                              |
| mrp_paise                              | bigint |                    | Copied at the time of sale                   |
| unit_price_paise                       | bigint |                    | Copied at the time of sale                   |
| line_total_paise                       | bigint |                    |                                              |
| item_status                            | text   |                    | pending, dispensed, stuck, unknown, refunded |
| dispensed_qty, failed_qty, unknown_qty | int    |                    |                                              |

### payments

Each payment attempt for an order. A new QR after expiry is a new attempt.

| Column                       | Type        | Key         | Notes                                       |
|------------------------------|-------------|-------------|---------------------------------------------|
| id                           | bigint      | PK          |                                             |
| order_id                     | bigint      | FK → orders |                                             |
| attempt_no                   | int         |             |                                             |
| razorpay_qr_id               | text        | UQ          |                                             |
| razorpay_order_id            | text        |             |                                             |
| razorpay_payment_id          | text        | UQ          | Filled once paid                            |
| upi_ref                      | text        |             | Shown on the receipt screen                 |
| amount_paise                 | bigint      |             |                                             |
| currency                     | text        |             | INR                                         |
| method                       | text        |             | upi                                         |
| status                       | text        |             | created, pending, captured, failed, expired |
| qr_expires_at                | timestamptz |             |                                             |
| confirmed_at                 | timestamptz |             |                                             |
| failure_code, failure_reason | text        |             |                                             |
| reconciliation_status        | text        |             | pending, matched, mismatch                  |
| created_at, updated_at       | timestamptz |             |                                             |

### payment_events

Every webhook received from Razorpay, saved as it came. The same event is never processed twice.

| Column                    | Type        | Key           | Notes                                          |
|---------------------------|-------------|---------------|------------------------------------------------|
| id                        | bigint      | PK            |                                                |
| payment_id                | bigint      | FK → payments | Empty if it could not be matched               |
| razorpay_event_id         | text        | UQ            |                                                |
| event_type                | text        |               | For example qr_code.credited, refund.processed |
| signature_valid           | boolean     |               |                                                |
| payload                   | jsonb       |               | Raw webhook body                               |
| received_at, processed_at | timestamptz |               |                                                |
| processing_result         | text        |               | ok, ignored, error                             |

### refunds

Money returned to the customer, automatically for a STUCK item or by an Administrator.

| Column                   | Type        | Key              | Notes                                                 |
|--------------------------|-------------|------------------|-------------------------------------------------------|
| id                       | bigint      | PK               |                                                       |
| order_id                 | bigint      | FK → orders      |                                                       |
| order_item_id            | bigint      | FK → order_items | Empty for a full-order refund                         |
| payment_id               | bigint      | FK → payments    |                                                       |
| razorpay_refund_id       | text        | UQ               |                                                       |
| amount_paise             | bigint      |                  | Total refunds can never be more than the payment      |
| reason                   | text        |                  | stuck, unknown_reviewed, manual, payment_after_expiry |
| trigger                  | text        |                  | auto, manual                                          |
| status                   | text        |                  | pending, processed, failed                            |
| initiated_by             | bigint      | FK → users       | Empty for auto                                        |
| created_at, processed_at | timestamptz |                  |                                                       |
| failure_reason           | text        |                  |                                                       |

### dispense_events

The result of every motor run, for sales and for test dispenses in service mode. The id is made by the machine so a resend is not counted twice.

| Column                               | Type        | Key                        | Notes                                 |
|--------------------------------------|-------------|----------------------------|---------------------------------------|
| id                                   | uuid        | PK                         | From the machine                      |
| order_item_id                        | bigint      | FK → order_items           | Empty for a test                      |
| service_session_id                   | bigint      | FK → service_mode_sessions | Filled for a test                     |
| machine_id                           | bigint      | FK → machines              |                                       |
| machine_slot_id                      | bigint      | FK → machine_slots         |                                       |
| batch_id                             | bigint      | FK → product_batches       | Batch taken (nearest expiry)          |
| unit_no                              | int         |                            | Which unit of the line, 1 to quantity |
| attempt_no                           | int         |                            |                                       |
| command_id                           | text        | UQ                         | Command sent to the board             |
| result                               | text        |                            | success, failed, unknown              |
| controller_code                      | text        |                            | Raw code from the board               |
| error_code                           | text        |                            |                                       |
| is_test                              | boolean     |                            |                                       |
| started_at, finished_at, received_at | timestamptz |                            |                                       |

Unique: (order_item_id, unit_no, attempt_no).

## 10. Errors, alerts and system tables

### machine_errors

Every error reported by a machine, as it came.

| Column                   | Type        | Key                | Notes                              |
|--------------------------|-------------|--------------------|------------------------------------|
| id                       | bigint      | PK                 |                                    |
| machine_id               | bigint      | FK → machines      |                                    |
| slot_id                  | bigint      | FK → machine_slots | Optional                           |
| order_id                 | bigint      | FK → orders        | Optional                           |
| error_code               | text        |                    |                                    |
| error_message            | text        |                    |                                    |
| severity                 | text        |                    | info, warning, critical            |
| occurred_at, received_at | timestamptz |                    |                                    |
| event_id                 | uuid        |                    | From the machine; stops duplicates |

### alerts

Problems someone must act on, shown in the dashboard. Repeats of the same problem update one alert instead of making many.

| Column                       | Type        | Key                 | Notes                                                                                                                 |
|------------------------------|-------------|---------------------|-----------------------------------------------------------------------------------------------------------------------|
| id                           | bigint      | PK                  |                                                                                                                       |
| alert_type                   | text        |                     | machine_offline, slot_blocked, low_stock, expiry_near, temperature, payment_mismatch, refund_failed, unknown_dispense |
| severity                     | text        |                     | info, warning, critical                                                                                               |
| status                       | text        |                     | open, acknowledged, resolved                                                                                          |
| machine_id                   | bigint      | FK → machines       | Optional                                                                                                              |
| warehouse_id                 | bigint      | FK → warehouses     | Optional                                                                                                              |
| slot_id                      | bigint      | FK → machine_slots  | Optional                                                                                                              |
| order_id                     | bigint      | FK → orders         | Optional                                                                                                              |
| source_error_id              | bigint      | FK → machine_errors | Optional                                                                                                              |
| title, details               | text        |                     |                                                                                                                       |
| dedupe_key                   | text        |                     | Same key = same alert                                                                                                 |
| assigned_to                  | bigint      | FK → users          |                                                                                                                       |
| acknowledged_by, resolved_by | bigint      | FK → users          |                                                                                                                       |
| acknowledged_at, resolved_at | timestamptz |                     |                                                                                                                       |
| resolution_note              | text        |                     |                                                                                                                       |
| occurrence_count             | int         |                     |                                                                                                                       |
| first_seen, last_seen        | timestamptz |                     |                                                                                                                       |

Only one open alert per dedupe_key.

### processed_events

IDs of every event already handled, so a retry from a machine or Razorpay is ignored.

| Column       | Type        | Key           | Notes             |
|--------------|-------------|---------------|-------------------|
| id           | bigint      | PK            |                   |
| event_id     | text        |               |                   |
| source       | text        |               | machine, razorpay |
| machine_id   | bigint      | FK → machines | Optional          |
| status       | text        |               | done, failed      |
| processed_at | timestamptz |               |                   |

Unique: (source, event_id).

### system_settings

Settings that can change without a new app release.

| Column      | Type        | Key        | Notes                                                                                |
|-------------|-------------|------------|--------------------------------------------------------------------------------------|
| key         | text        | PK         | For example max_cart_items, cart_timeout_seconds, qr_expiry_seconds, helpline_number |
| value       | jsonb       |            |                                                                                      |
| description | text        |            |                                                                                      |
| updated_by  | bigint      | FK → users |                                                                                      |
| updated_at  | timestamptz |            |                                                                                      |

## 11. Which tables each flow touches

| Flow                    | Tables written, in order                                                                                                                                                                |
|-------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Pair a new tablet       | machine_pairing_codes (PIN made) → machine_devices (tablet saved) → machine_pairing_codes (marked used) → audit_logs                                                                    |
| Put a product in a slot | machine_slots (product, price, capacity) → price_history → machine_config_versions → machine_commands (sync_config) → audit_logs                                                        |
| Receive stock           | stock_receipts → stock_receipt_items → product_batches (if new) → warehouse_inventory → inventory_ledger (RECEIPT)                                                                      |
| Refill a machine        | refill_tasks → refill_items → warehouse_inventory and refiller_inventory + ledger (ISSUE) → machine_slots and machine_slot_batches + ledger (REFILL) → leftovers back + ledger (RETURN) |
| Customer sale           | cart_sessions → orders → order_items → payments → payment_events (webhook) → dispense_events → machine_slots and machine_slot_batches → inventory_ledger (SALE)                         |
| Item stuck              | dispense_events (failed) → order_items (stuck) → refunds (auto) → machine_slots (failure count, maybe blocked) → alerts                                                                 |
| Result unknown          | dispense_events (unknown) → machine_slots (stock_verified false) → alerts (manual review) → refund or not after a check                                                                 |
| App update              | app_releases → app_rollouts → machine_app_updates → machines (app_version)                                                                                                              |

## 

## 12. Added later (not in this version)

- More roles and finer permissions, using the roles and permissions tables already here.

- Rental contracts and agreements for Admins.

- Refill templates (a saved plan for a machine).

- Offers and discount codes.

- Refiller attendance and GPS check-in.

- Service tickets.

Each of these is a new table that links to the ones above, so none of them needs today's tables to be changed.
