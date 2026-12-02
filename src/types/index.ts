export type Role = "owner" | "user";

export interface UserRecord extends Record<string, unknown> {
  id: string;
  email: string;
  name: string;
  image: string;
  role: Role;
  balance: string;
  created_at: string;
  last_login: string;
  ip: string;
  city: string;
  country: string;
  lat: string;
  lon: string;
}

export type TopupStatus = "pending" | "approved" | "rejected";

export interface TopupRecord extends Record<string, unknown> {
  id: string;
  user_email: string;
  user_name?: string;
  amount_claimed: string;
  proof_url: string;
  status: TopupStatus;
  created_at: string;
  verified_at: string;
  verified_by: string;
  note: string;
  city?: string;
  country?: string;
  ip?: string;
  maps_url?: string;
}

export type OrderStatus =
  | "PENDING"
  | "WAIT_CODE"
  | "COMPLETED"
  | "CANCELLED"
  | "EXPIRED"
  | "FAILED";

export interface OrderRecord extends Record<string, unknown> {
  id: string;
  user_email: string;
  product_code: string;
  product_name?: string;
  country: string;
  country_name?: string;
  provider_id: string;
  provider_order_id: string;
  phone_number: string;
  status: OrderStatus;
  otp_code: string;
  price_buy: string;
  price_sell: string;
  created_at: string;
  expires_at: string;
  completed_at: string;
}

export type TransactionType = "topup" | "purchase" | "refund" | "adjustment";

export interface TransactionRecord extends Record<string, unknown> {
  id: string;
  user_email: string;
  type: TransactionType;
  amount: string;
  balance_after: string;
  reference: string;
  note?: string;
  created_at: string;
}

export interface CountryItem {
  id: string;
  name: string;
  flag?: string;
}

export interface ServiceItem {
  code: string;
  name: string;
  country: string;
}

export interface PriceServer {
  provider_id: string;
  label: string;
  price_buy: number;
  price_sell: number;
  stock: number;
  level: string;
}

export interface AppSettings {
  markup_percent: number;
  min_topup: number;
}
