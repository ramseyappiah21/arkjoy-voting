export type UserRole = "voter" | "organizer" | "admin";

export type EventStatus =
  | "draft"
  | "scheduled"
  | "live"
  | "ended"
  | "suspended";

export type PaymentStatus =
  | "pending"
  | "success"
  | "failed"
  | "abandoned"
  | "expired";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Organizer {
  id: string;
  user_id: string;
  business_name: string;
  phone: string | null;
  paystack_subaccount_code: string | null;
  paystack_business_name: string | null;
  settlement_bank: string | null;
  settlement_account_number: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContestEvent {
  id: string;
  organizer_id: string;
  title: string;
  slug: string;
  description: string | null;
  banner_url: string | null;
  status: EventStatus;
  starts_at: string | null;
  ends_at: string | null;
  show_live_results: boolean;
  /** When false, public nomination forms are closed. */
  nominations_open: boolean;
  /** When false, paid voting checkout is closed. */
  voting_open: boolean;
  platform_commission_percent: number;
  created_at: string;
  updated_at: string;
  /** Human-friendly Event ID for organizer login (e.g. SCH26-7QK4). */
  public_event_code: string;
  /** Hash of the access PIN — never store plaintext. */
  access_pin_hash: string;
  last_login_at: string | null;
  /** Soft-deleted events are hidden while financial/audit records are retained. */
  deleted_at: string | null;
  // joined
  organizer?: Organizer | null;
  category_count?: number;
  nominee_count?: number;
}

export interface Category {
  id: string;
  event_id: string;
  name: string;
  slug: string;
  code: string;
  price_per_vote: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
  nominee_count?: number;
}

export interface Nominee {
  id: string;
  category_id: string;
  event_id: string;
  name: string;
  slug: string;
  code: string;
  photo_url: string | null;
  bio: string | null;
  vote_count: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface BulkPackage {
  id: string;
  category_id: string;
  vote_count: number;
  price: number;
  label: string | null;
  created_at: string;
}

export interface PaymentAttempt {
  id: string;
  reference: string;
  event_id: string;
  category_id: string;
  nominee_id: string;
  organizer_id: string;
  email: string | null;
  vote_quantity: number;
  unit_price: number;
  total_amount: number;
  platform_fee: number;
  organizer_amount: number;
  currency: string;
  status: PaymentStatus;
  paystack_access_code: string | null;
  paystack_authorization_url: string | null;
  metadata: Record<string, unknown>;
  expires_at: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface WebhookEvent {
  id: string;
  provider: string;
  event_type: string;
  reference: string | null;
  payload: Record<string, unknown>;
  signature_valid: boolean;
  processed: boolean;
  processing_error: string | null;
  created_at: string;
}

export interface VoteAllocation {
  id: string;
  payment_id: string;
  payment_reference: string;
  event_id: string;
  category_id: string;
  nominee_id: string;
  vote_quantity: number;
  created_at: string;
}

export interface SettlementRecord {
  id: string;
  payment_id: string;
  organizer_id: string;
  event_id: string;
  gross_amount: number;
  platform_fee: number;
  organizer_amount: number;
  currency: string;
  paystack_subaccount_code: string | null;
  created_at: string;
}

export interface PlatformSettings {
  id: string;
  default_commission_percent: number;
  updated_at: string;
}

export interface NominationRow {
  id: string;
  event_id: string;
  category_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  photo_url: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface EventSessionRow {
  token: string;
  event_id: string;
  expires_at: string;
  created_at: string;
}

export interface AuditLogRow {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface RateLimitRow {
  key: string;
  count: number;
  reset_at: string;
}

type TableDef<T> = {
  Row: T;
  Insert: Partial<T>;
  Update: Partial<T>;
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<Profile>;
      organizers: TableDef<Organizer>;
      events: TableDef<ContestEvent>;
      categories: TableDef<Category>;
      nominees: TableDef<Nominee>;
      bulk_packages: TableDef<BulkPackage>;
      payment_attempts: TableDef<PaymentAttempt>;
      webhook_events: TableDef<WebhookEvent>;
      vote_allocations: TableDef<VoteAllocation>;
      settlement_records: TableDef<SettlementRecord>;
      platform_settings: TableDef<PlatformSettings>;
      nominations: TableDef<NominationRow>;
      event_sessions: TableDef<EventSessionRow>;
      audit_logs: TableDef<AuditLogRow>;
      rate_limits: TableDef<RateLimitRow>;
    };
    Functions: {
      fulfill_successful_payment: {
        Args: { p_reference: string };
        Returns: {
          ok: boolean;
          idempotent: boolean;
          allocation_id?: string;
        };
      };
    };
  };
}
