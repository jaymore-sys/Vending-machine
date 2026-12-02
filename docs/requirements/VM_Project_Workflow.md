# Vending Machine Software – Project Workflow

## Overview

We are building three parts that work together, and the database lives on the Hostinger VPS from day one. The dashboard and the screen app never touch the database directly; everything goes through the backend.

| Part                                 | What it does                                                                      | Who uses it                        |
|--------------------------------------|-----------------------------------------------------------------------------------|------------------------------------|
| Database + backend (Hostinger VPS)   | Stores all data. The backend is the only thing that reads or writes the database. | Developers                         |
| Admin Dashboard (web)                | Create machines, products and stock; see sales, alerts and reports.               | Admin, Warehouse Manager, Refiller |
| Screen App (Android, on the machine) | Shows products, takes the QR payment, dispenses the product.                      | Customers, technicians             |

The work follows three steps, each explained below with a flow chart: what we start first, how a machine is created and paired with its screen, and how products reach the machine.

## 1. What we start first

We start with the design agreement and the VPS, because both apps depend on them. Nobody builds screens against real data until the tables and the API list are agreed.

1.  **Agree the design.** Final table list (about 36 tables), the API list (every request and what it returns), status names, and the Figma screens.

2.  **Set up the VPS.** Secure the server, install PostgreSQL, and turn on daily automatic backups.

3.  **Create the database on the VPS.** One PostgreSQL database from the start, used for building, testing and go-live.

4.  **Create the tables** in that database from the agreed design.

5.  **Put the backend on the VPS** with a domain and SSL (HTTPS), so both apps can reach it from anywhere.

6.  **Create two code repositories** (dashboard and screen app) and agree how code is reviewed.

7.  **Start building in parallel.** The backend adds features one by one. Until an API is ready, the dashboard and screen app use sample data shaped exactly like the API list.

<img src="media/workflow/media/image1.png" style="width:6in;height:5.86607in" alt="Start-up flow · 6 setup steps, then two teams in parallel" />

Start-up flow · 6 setup steps, then two teams in parallel

Everything above the split happens once; below it, the two app teams work side by side and meet at each feature.

## 2. Creating a machine and setting up its screen

A machine is created first in the dashboard, and the screen app joins it once using a one-time pairing PIN. After that the screen never asks for the PIN again, even after a restart.

1.  **Admin creates the machine.** Machines → Add Machine: name, warehouse, location and model.

2.  **The system creates a pairing PIN.** It works only once and expires after a set time (for example, 24 hours). The PIN appears on that machine’s page in the dashboard (Machines → open the machine → Pairing PIN), where Admin can view or copy it and give it to the technician.

3.  **Admin sets up the slots.** The machine's trays and coils, and how many items each coil holds.

4.  **Technician opens the screen app** on the machine. On first start it shows only one screen: “Enter Pairing PIN”.

5.  **The backend checks the PIN.** If it is correct, unused and not expired, the backend links this device to that machine, gives it a secret device token, and marks the PIN as used.

6.  **Wrong or expired PIN?** The app shows an error. After a few wrong tries it locks for a short time, and Admin can generate a new PIN.

7.  **The screen downloads its setup** (slots, products, prices) and opens the home screen. The machine shows as Online in the dashboard.

<img src="media/workflow/media/image2.png" style="width:6in;height:5.67857in" alt="Machine pairing flow · dashboard and screen app" />

Machine pairing flow · dashboard and screen app

The left side happens in the dashboard, the right side on the machine; the PIN is the only link between them.

If a screen device is replaced, Admin clicks “Generate New PIN” on that machine’s page. The old device stops working and the new one pairs the same way. The pairing PIN is separate from the Technician Service Mode PIN.

## 3. Adding products and putting them in a machine

A product shows on the screen only when three things are true: it is active, it is assigned to a slot, and that slot has stock. Product details and stock quantity are kept as separate records, even though both are managed from the Inventory section.

1.  **Create the product.** Inventory → Products: name, SKU, image, price, status Active. There is no stock yet.

2.  **Receive stock in the warehouse.** Inventory → Stock In: product, quantity, batch and expiry. Warehouse stock goes up.

3.  **Assign the product to a slot.** Machines → Slots: pick the product for each coil and set its capacity.

4.  **Refill the machine.** A refill task is created, the warehouse issues the stock, and the refiller loads it and confirms the quantity. Warehouse stock goes down and slot stock goes up.

5.  **The screen updates itself.** The screen app picks up the change and shows the product with its price. A slot with no stock shows “Out of stock”.

<img src="media/workflow/media/image3.png" style="width:6in;height:3.05357in" alt="Product flow · 4 steps, then the sell check" />

Product flow · 4 steps, then the sell check

Steps 1–4 happen in the dashboard; the screen app only reads the result and decides what to show.

Price changes made in the dashboard reach the screen the same way. Orders already created keep the price they were created with.

## 4. Server setup during development (Hostinger KVM 1)

During development and the pilot (below 100 machines), everything runs on one KVM 1 server: the database, the backend, the dashboard and the image files. With one server we need good backups, not a standby database, failover or a load balancer.

**What KVM 1 gives us and what it does not**

| KVM 1 gives us                           | KVM 1 does not give us                 |
|------------------------------------------|----------------------------------------|
| 1 vCPU, 4 GB RAM, 50 GB NVMe disk        | Load balancer                          |
| 4 TB bandwidth per month, 1 Gbps network | Object storage for images              |
| Full control (root access) of Ubuntu     | Managed database or automatic failover |
| India data centre option, dedicated IP   | Backup to a different location         |
| Firewall and DDoS protection             |                                        |
| Free weekly backup (snapshot)            |                                        |

KVM 1 is enough for development and a pilot below 100 machines.

**What we need on KVM 1 and what we don't**

| Item                      | Needed now?                  | Why, in simple words                                                                                                            |
|---------------------------|------------------------------|---------------------------------------------------------------------------------------------------------------------------------|
| Backup database (standby) | No                           | A standby on the same server stops when that server stops. It is like keeping the spare key in the same pocket as the main key. |
| Failover                  | No                           | Failover means switching to another server. With one server there is nothing to switch to.                                      |
| Load balancer             | No                           | A load balancer shares work between several servers. With one server there is nothing to share.                                 |
| Nginx (web server)        | Yes                          | The single front door: it handles HTTPS, sends requests to the backend, keeps machine connections open and serves images.       |
| Backups                   | Yes, the most important item | If the server crashes or data is deleted by mistake, backups are the only way to get it back.                                   |

**How we set up backups on KVM 1**

1.  **Nightly full backup** of the database and the image folder.

2.  **Change-log backup every minute.** PostgreSQL records every change in a log (called WAL). Sending these logs off the server every minute means we lose at most about one minute of data.

3.  **Store backups outside Hostinger,** for example in AWS S3 Mumbai or DigitalOcean Spaces (about ₹500 per month). If the whole server is lost, the backups survive.

4.  **Hostinger's free weekly snapshot** is only an extra safety net. On its own it could lose up to 7 days of data.

5.  **Test a restore every week** during development and the pilot. A backup that has never been restored is only a hope.

We also run two copies of the backend on KVM 1 (using PM2). This is not for safety; it proves early that our code works when it is split across several servers later.

## 5. Image storage

Image files are saved in a folder on the server, and PostgreSQL stores only each image's path. The database is like a register that says “the photo for Product X is in drawer 3, file abc.webp”; the photo itself sits in the drawer.

### Why we don't store images directly in the database

A product image is about 100–200 KB, while a complete order record is under 1 KB. Storing images inside the database mixes heavy files with small, critical payment data, and that hurts us in eight ways:

| Problem                       | If images are inside PostgreSQL                                                                                         | With images in a folder (our approach)                                                             |
|-------------------------------|-------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------|
| Speed of payments             | Every image download becomes a database request. Machines downloading images compete with live orders and payments.     | Nginx sends images straight from the folder. The database only handles orders, payments and stock. |
| Database size                 | Grows with every image and every replaced version.                                                                      | Stays small: only text and numbers.                                                                |
| Backup and restore time       | Every backup copies all images again, and a restore after a failure takes much longer, so machines stay offline longer. | The database backup is small and fast. Images are backed up separately, only new ones each night.  |
| Memory (RAM)                  | The database keeps images in memory and pushes out the order and stock data it needs for speed.                         | Memory stays free for sales data.                                                                  |
| Fast delivery to machines     | Hard to cache, and a CDN cannot be used.                                                                                | Normal files can be cached for a long time and later served through a CDN.                         |
| Standby copy in production    | Every image is copied byte by byte to the standby database, adding load.                                                | Only small text rows are copied.                                                                   |
| Moving to cloud storage later | Every image must be pulled out of the database and uploaded again.                                                      | Change one setting and copy the folder.                                                            |

**In short:** the database is for small, important records that must be fast and safe. Files belong in file storage. Keeping them apart keeps payments fast, backups quick and the move to production simple.

<img src="media/workflow/media/image4.png" style="width:6in;height:2.74107in" alt="Image flow · saving (top) and delivery to machines (bottom)" />

Image flow · saving (top) and delivery to machines (bottom)

The top row is what happens on upload; the bottom row is how a machine gets the picture. The database only ever holds a short text path.

### Folder setup on KVM 1

One media folder sits outside the code folder, so deploying new code never deletes images:

/var/vending-media/  
products/ ← product images  
apk/ ← screen app update files (OTA)  
temp/ ← uploads being processed, cleaned automatically

Only the backend may write into this folder; Nginx may only read from it.

### What happens when Admin uploads an image

1.  **Admin picks an image** in the dashboard (Products → Add/Edit → Upload image).

2.  **The backend checks it.** Only JPG, PNG or WebP under 5 MB. It checks the real file content, not just the name, so a harmful file renamed to “.jpg” is rejected.

3.  **The backend resizes it** into two versions: a main image (about 800 × 800 px, WebP, roughly 100–200 KB) and a thumbnail (about 300 × 300 px) for grid views.

4.  **The backend gives it a unique name,** for example products/P1023/8f3a2c.webp. The uploader's original file name is never used, which avoids clashes and unsafe names.

5.  **The file is saved** in the media folder.

6.  **One row is saved** in the product_images table

    1.  file_key – the path of the main image, for example products/P1023/8f3a2c.webp. Never the full web address.

    2.  thumb_key – the path of the thumbnail, saved the same way.

    3.  width, height and size_bytes of the main image, and uploaded_by (the Admin who uploaded it).

    4.  is_primary – true for the image shown on the screen app. A product can have only one primary image: when a new primary image is saved, the old one is set to false in the same step. The database refuses two.

    5.  **File first, row second.** If saving the row fails, the backend deletes the files it just saved, so no unused files are left in the folder.

### How machines and the dashboard get the image

1.  When the screen app downloads its product list, each product includes its image path.

2.  The app builds the full address from one base setting, for example https://api.yourdomain.com/media/ + products/P1023/8f3a2c.webp.

3.  **Nginx sends the file directly** from the folder. The backend is not involved, so it stays fast.

4.  **The machine saves the image on its own storage** and downloads it again only when the path changes. Each image is downloaded once per machine, not every time a customer looks at it, which saves internet data.

5.  Because every new image gets a new name, machines can safely cache images for a long time without ever showing an old picture.

### Replacing and deleting images

- **Replacing:** the new image gets a new file name, and the database row points to it. The old file is marked “replaced”.

- **Deleting:** the image is first marked inactive, not removed immediately.

- **Cleanup:** a nightly job permanently deletes files that no product uses and that are older than 30 days, so a mistake can be undone within that time.

### Backup of images

Images are backed up together with the database. Otherwise, after a restore, the database would point to files that no longer exist.

- **Nightly:** copy the whole /var/vending-media/ folder to the same off-site storage as the database backups.

- **Copy only what is new or changed,** so the nightly backup is quick.

- **Restore test:** when testing a database restore, also check that product images open.

### How much space this needs

| Item                                     | Estimate                         |
|------------------------------------------|----------------------------------|
| One product (main image + thumbnail)     | about 200–250 KB                 |
| 1,000 products                           | about 250 MB                     |
| Replaced images kept 30 days + APK files | about 1–2 GB                     |
| **Total**                                | **under 3 GB of the 50 GB disk** |

A warning alert is set for when the disk passes 75% full.

### Making the move to cloud storage easy

Three rules are built in from day one:

1.  **Store only the path** (products/P1023/8f3a2c.webp) in the database, never the full web address.

2.  **Keep the base address in a setting** (for example MEDIA_BASE_URL), not in the code.

3.  **Put all saving and deleting in one storage module** in the backend, with a setting STORAGE = local.

When we move to production object storage (S3, Spaces or similar), we change the setting to STORAGE = s3, update the base address and copy the folder across. No database changes and no app changes are needed.
