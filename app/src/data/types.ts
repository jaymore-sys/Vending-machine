// Types mirror docs/requirements/VM_Database_Schema.md (snake_case, money in paise, ISO UTC timestamps).
// Nested arrays stand in for child tables so the mock stays small; the API swap maps them 1:1.
export type ID = number;
export type ISO = string;
export type RoleCode = 'administrator' | 'admin' | 'warehouse_manager' | 'refiller';

export interface Role { id: ID; code: RoleCode; name: string; description: string; is_system: boolean }
export interface Permission { code: string; module: string; description: string }
export interface User {
  id: ID; role: RoleCode; full_name: string; email: string; phone: string; refiller_code?: string;
  pin_failed_attempts: number; pin_locked_until: ISO | null; status: 'active' | 'inactive' | 'blocked';
  last_login_at: ISO | null; created_at: ISO; tint: number; has_machine_pin?: boolean;
  warehouse_ids: ID[]; machine_ids: ID[]; // user_warehouse_access / user_machine_access (active rows)
}
export interface Session { id: string; user_id: ID; ip_address: string; user_agent: string; created_at: ISO; expires_at: ISO; revoked_at: ISO | null }
export interface Warehouse { id: ID; code: string; name: string; address: string; city: string; state: string; pincode: string; phone: string; status: 'active' | 'inactive'; created_at: ISO }
export interface Location {
  id: ID; name: string; location_type: 'office' | 'gym' | 'college' | 'hospital' | 'other'; address: string; city: string; state: string; pincode: string;
  latitude: number | null; longitude: number | null; contact_name: string; contact_phone: string; contact_email: string; status: 'active' | 'inactive';
}
export interface MachineGroup { id: ID; name: string; description: string; machine_ids: ID[]; created_at: ISO }
export interface LayoutSlot { tray_no: number; slot_no: number; slot_type: 'spring' | 'belt'; default_capacity: number; is_usable: boolean }
export interface MachineModel { id: ID; name: string; manufacturer: string; board_type: string; tray_count: number; total_slot_positions: number; notes: string; status: 'active' | 'inactive'; kind?: 'cold' | 'snack' | 'combo'; layout: LayoutSlot[] }
export type MachineStatus = 'new' | 'active' | 'maintenance' | 'out_of_service' | 'retired';
export interface Machine {
  id: ID; machine_code: string; name: string; serial_number: string; model_id: ID; warehouse_id: ID; location_id: ID;
  status: MachineStatus; connectivity: 'online' | 'offline'; last_seen_at: ISO | null; installed_at: string | null;
  working_start_time: string; working_end_time: string; refill_window_start: string; refill_window_end: string;
  app_version: string; config_version: number; current_temperature_c: number | null; temperature_read_at: ISO | null;
  target_temperature_c: number | null; target_temperature_set_by?: ID | null; paired?: boolean; kiosk_mode_state: 'locked' | 'unlocked'; service_mode_active: boolean; created_at: ISO;
}
export interface SlotBatch { batch_id: ID; quantity: number }
export interface Slot {
  id: ID; machine_id: ID; tray_no: number; slot_no: number; slot_code: string; slot_type: 'spring' | 'belt'; product_id: ID | null;
  capacity: number; quantity_on_hand: number; selling_price_paise: number; is_visible: boolean; is_enabled: boolean;
  status: 'ok' | 'blocked' | 'faulty'; consecutive_failures: number; stock_verified: boolean; version: number; batches: SlotBatch[];
}
export interface ConfigVersion { id: ID; machine_id: ID; version_no: number; changed_by: ID; changed_by_name?: string; change_note: string; created_at: ISO; acknowledged_at: ISO | null; slot_count: number }
export interface Device { id: ID; machine_id: ID; device_uid: string; device_model: string; os_version: string; status: 'active' | 'revoked'; paired_at: ISO; revoked_at: ISO | null; last_seen_at: ISO | null }
export interface PairingCode { id: ID; machine_id: ID; code: string; created_by: ID; created_at: ISO; expires_at: ISO; used_at: ISO | null; failed_attempts: number; status: 'active' | 'used' | 'expired' | 'cancelled' }
export interface StatusHistory { id: ID; machine_id: ID; status: 'online' | 'offline' | 'maintenance' | 'out_of_service'; reason: string; started_at: ISO; ended_at: ISO | null }
export type CommandType = 'sync_config' | 'maintenance_on' | 'set_temperature' | 'restart_app' | 'upload_logs' | 'motor_home' | 'test_dispense';
export interface Command { id: string; machine_id: ID; command_type: CommandType; payload: Record<string, unknown>; status: 'pending' | 'delivered' | 'done' | 'failed' | 'expired'; issued_by: ID; issued_at: ISO; delivered_at: ISO | null; completed_at: ISO | null; result: string | null }
export interface ServiceCode { id: ID; machine_id: ID; code: string; purpose: 'service' | 'kiosk_exit'; issued_to_user_id: ID | null; issued_by: ID; issued_at: ISO; expires_at: ISO; used_at: ISO | null; revoked_at: ISO | null }
export interface ServiceSession { id: ID; machine_id: ID; user_id: ID | null; user_name?: string | null; login_method: 'refiller_pin' | 'access_code'; started_at: ISO; ended_at: ISO | null; end_reason: 'logout' | 'timeout' | null; actions: string[] }
/** Part 9 (API): a screen-app version. Counts come with the list. */
export interface AppRelease { id: ID; version_name: string; version_code: number; size_bytes: number; checksum_sha256: string; release_notes: string | null; status: 'draft' | 'released' | 'withdrawn'; download_url?: string; created_by: ID; created_by_name?: string; created_at: ISO; machines_targeted?: number; machines_installed?: number; machines_running?: number }
export interface Rollout { id: ID; release_id: ID; target_type: 'all' | 'group' | 'warehouse' | 'machine'; target_group_id?: ID | null; target_warehouse_id?: ID | null; target_machine_id?: ID | null; target_name?: string | null; status: 'active' | 'completed' | 'cancelled'; created_at?: ISO; created_by_name?: string }
export interface ReleaseMachine { machine_id: ID; machine_code: string; name: string; app_version: string | null; connectivity: string; rollout_id: ID; status: 'pending' | 'installed' | 'failed'; error_message: string | null; updated_at: ISO }
export interface ReleaseDetail extends AppRelease { rollouts: Rollout[]; machines: ReleaseMachine[] }

export interface Brand { id: ID; name: string; status: 'active' | 'inactive' }
export interface Category { id: ID; name: string; sort_order: number; status: 'active' | 'inactive' }
export interface ProductImage { id: ID; url: string; thumb_url?: string; is_primary: boolean; status: 'active' | 'inactive' | 'deleted'; uploaded_at: ISO }
export interface Product {
  id: ID; sku: string; name: string; brand_id: ID; category_id: ID; description: string; size_value: number; size_unit: 'ml' | 'g' | 'pcs';
  uom: string; pieces_per_uom: number; barcode: string; shelf_life_days: number; mrp_paise: number; default_price_paise: number;
  is_popular: boolean; low_stock_threshold: number; status: 'active' | 'inactive'; created_at: ISO; updated_at: ISO; color: string; thumb_url?: string | null; images: ProductImage[];
}
export interface Batch { id: ID; product_id: ID; batch_no: string; mfg_date: string; expiry_date: string }
export interface PriceHistory { id: ID; product_id: ID; machine_slot_id: ID | null; mrp_paise: number; selling_price_paise: number; effective_from: ISO; changed_by: ID; reason: string }
export interface WarehouseInv { id: ID; warehouse_id: ID; product_id: ID; batch_id: ID; qty_on_hand: number; qty_reserved: number; qty_damaged: number; updated_at: ISO }
export interface RefillerInv { id: ID; user_id: ID; product_id: ID; batch_id: ID; qty_on_hand: number; updated_at: ISO }
export interface ReceiptItem { id?: ID; product_id: ID; batch_id: ID; received_qty: number; accepted_qty: number; damaged_qty: number; unit_cost_paise: number | null }
export interface Receipt { id: ID; receipt_no: string; warehouse_id: ID; source_name: string; received_at: ISO; status: 'draft' | 'received' | 'cancelled'; received_by: ID; notes: string; created_at: ISO; items: ReceiptItem[] }
export type AdjReason = 'count_mismatch' | 'damaged' | 'expired' | 'missing' | 'other';
export interface Adjustment { id: ID; adjustment_no: string; warehouse_id: ID | null; machine_slot_id: ID | null; product_id: ID; batch_id: ID | null; qty_change: number; reason: AdjReason; note: string; status: 'pending' | 'approved' | 'rejected'; requested_by: ID; approved_by: ID | null; created_at: ISO; approved_at: ISO | null }
export type Movement = 'RECEIPT' | 'ISSUE' | 'REFILL' | 'RETURN' | 'SALE' | 'DAMAGE' | 'EXPIRED' | 'MISSING' | 'ADJUSTMENT' | 'TEST_DISPENSE' | 'REMOVED_FROM_MACHINE';
export interface Place { kind: 'warehouse' | 'user' | 'slot'; id: ID }
export interface Ledger { id: ID; movement_type: Movement; product_id: ID; batch_id: ID | null; quantity: number; from: Place | null; to: Place | null; balance_after: number | null; reference_type: string; reference_id: string; user_id: ID | null; machine_id: ID | null; created_at: ISO }

export type RefillStatus = 'planned' | 'issued' | 'in_progress' | 'completed' | 'cancelled';
export interface RefillItem { id: ID; machine_slot_id: ID; product_id: ID; batch_id: ID | null; planned_qty: number; issued_qty: number; loaded_qty: number; returned_qty: number; damaged_qty: number; missing_qty: number }
export interface RefillTask { id: ID; task_no: string; machine_id: ID; warehouse_id: ID; assigned_to: ID; created_by: ID; type: 'scheduled' | 'urgent'; source: 'dashboard' | 'machine'; status: RefillStatus; scheduled_for: ISO; started_at: ISO | null; completed_at: ISO | null; cancelled_reason: string | null; created_at: ISO; items: RefillItem[] }

export type OrderStatus = 'created' | 'awaiting_payment' | 'paid' | 'dispensing' | 'completed' | 'partially_completed' | 'cancelled' | 'expired' | 'refunded';
export type ItemStatus = 'pending' | 'dispensed' | 'stuck' | 'unknown' | 'refunded';
export interface OrderItem { id?: ID; line_no: number; machine_slot_id: ID; product_id: ID; quantity: number; mrp_paise: number; unit_price_paise: number; line_total_paise: number; item_status: ItemStatus; dispensed_qty: number; failed_qty: number; unknown_qty: number; review: 'none' | 'pending' | 'refunded' | 'no_refund'; review_note?: string }
export interface PaymentEvent { id: string; event_type: string; signature_valid: boolean; processing_result: 'ok' | 'ignored' | 'error'; received_at: ISO }
export interface Payment { id: ID; attempt_no: number; razorpay_qr_id: string; razorpay_order_id: string; razorpay_payment_id: string | null; upi_ref: string | null; amount_paise: number; method: 'upi'; status: 'created' | 'pending' | 'captured' | 'failed' | 'expired'; qr_expires_at: ISO; confirmed_at: ISO | null; failure_reason: string | null; reconciliation_status: 'pending' | 'matched' | 'mismatch'; events: PaymentEvent[] }
export interface DispenseEvent { id: string; line_no: number; unit_no: number; machine_slot_id: ID; batch_id: ID | null; result: 'success' | 'failed' | 'unknown'; error_code: string | null; finished_at: ISO }
export interface Order { id: ID; order_no: string; machine_id: ID; status: OrderStatus; subtotal_mrp_paise: number; discount_paise: number; total_paise: number; item_count: number; created_at: ISO; paid_at: ISO | null; completed_at: ISO | null; items: OrderItem[]; payments: Payment[]; dispense: DispenseEvent[] }
export interface Refund { id: ID; refund_no: string; order_id: ID; line_no: number | null; order_item_id?: ID | null; payment_id: ID; razorpay_refund_id: string | null; amount_paise: number; reason: 'stuck' | 'unknown_reviewed' | 'manual' | 'payment_after_expiry'; trigger: 'auto' | 'manual'; status: 'pending' | 'processed' | 'failed'; initiated_by: ID | null; created_at: ISO; processed_at: ISO | null; failure_reason: string | null }

export type AlertType = 'machine_offline' | 'slot_blocked' | 'low_stock' | 'expiry_near' | 'temperature' | 'payment_mismatch' | 'refund_failed' | 'unknown_dispense' | 'machine_error';
export type Severity = 'info' | 'warning' | 'critical';
export interface Alert { id: ID; alert_type: AlertType; severity: Severity; status: 'open' | 'acknowledged' | 'resolved'; machine_id: ID | null; warehouse_id: ID | null; slot_id: ID | null; order_id: ID | null; title: string; details: string; dedupe_key: string; assigned_to: ID | null; acknowledged_by: ID | null; acknowledged_at: ISO | null; resolved_by: ID | null; resolved_at: ISO | null; resolution_note: string | null; occurrence_count: number; first_seen: ISO; last_seen: ISO; read: boolean }
export interface MachineError { id: ID; machine_id: ID; slot_id: ID | null; order_id: ID | null; error_code: string; error_message: string; severity: Severity; occurred_at: ISO; received_at: ISO }
export interface Audit { id: ID; actor_user_id: ID | null; actor_machine_id: ID | null; action: string; entity_type: string; entity_id: string; old_values: Record<string, unknown> | null; new_values: Record<string, unknown> | null; reason: string | null; ip_address: string; created_at: ISO }
export interface Setting { key: string; value: number | string; description: string; updated_by: ID | null; updated_at: ISO }
export interface GeneratedReport { id: ID; report_no: string; template_id: string; params: string; requested_by: ID; created_at: ISO; status: 'queued' | 'ready' | 'failed'; rows: number }
export interface ScheduledReport { id: ID; template_id: string; schedule: 'daily' | 'weekly' | 'monthly'; file_type: 'excel' | 'csv' | 'pdf'; recipients: string[]; user_id: ID; next_trigger: ISO; created_at: ISO; status: 'active' | 'disabled' }
