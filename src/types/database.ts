export type UserRole = "customer" | "admin";
export type SubmissionStatus = "pending" | "approved" | "rejected";
export type RequestStatus = "pending" | "approved" | "rejected" | "completed";

export interface Profile {
  id: string;
  user_id: string;
  username: string;
  display_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  offer: string | null;
  enabled: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  account_reference: string;
  qr_image_url: string | null;
  payment_url: string | null;
  instructions: string | null;
  enabled: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Submission {
  id: string;
  reference_number: string;
  user_id: string;
  username: string;
  amount_paid: number;
  payment_method_id: string | null;
  transaction_reference: string;
  screenshot_url: string | null;
  note: string | null;
  status: SubmissionStatus;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubmissionItem {
  id: string;
  submission_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  created_at: string;
}

export interface RequestMethod {
  id: string;
  name: string;
  instructions: string | null;
  enabled: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface CustomerRequest {
  id: string;
  reference_number: string;
  user_id: string;
  username: string;
  amount: number;
tip: number;
request_method_id: string | null;
  account_details: string;
 message: string | null;
payment_qr_image_url: string | null;
status: RequestStatus;
  admin_response: string | null;
  created_at: string;
  updated_at: string;
}

export interface RequestRule {
  id: string;
  title: string;
  content: string | null;
  minimum_amount: number | null;
  maximum_amount: number | null;
  instructions: string | null;
  enabled: boolean;
  image_url: string | null;
  updated_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const SUB_AGENT_PERMISSIONS = [
  "manage_offers",
  "manage_products",
  "manage_games",
  "manage_requests",
  "manage_notifications",
  "manage_messages",
  "manage_submissions",
  "manage_offer_claims",
  "manage_payment_methods",
  "manage_backend_details",
] as const;

export type SubAgentPermission = (typeof SUB_AGENT_PERMISSIONS)[number];

export interface SubAgent {
  id: string;
  name: string;
  description: string | null;
  instructions: string | null;
  enabled: boolean;
  auth_user_id: string | null;
  email: string | null;
  permissions: SubAgentPermission[];
  created_at: string;
  updated_at: string;
}

export interface Offer {
  id: string;
  title: string;
  description: string | null;
  offer_type: string | null;
  button_text: string;
  enabled: boolean;
  display_order: number;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClaimableOffer {
  id: string;
  title: string;
  description: string | null;
  button_text: string;
  enabled: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}
export interface OfferClaim {
  id: string;
  claimable_offer_id: string;
  user_id: string;
  product_id: string | null;
  status: "pending" | "approved" | "rejected" | "completed";
  created_at: string;
  updated_at: string;
}
export interface Message {
  id: string;
  customer_id: string;
  sender_id: string;
  sender_role: "customer" | "admin";
  body: string;
  image_url: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_role: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}
