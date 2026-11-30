export type LatestRate = {
  provider: string;
  base: string;
  quote: string;
  rate: number;
  rate_date: string;
  previous_rate: number | null;
  change: number | null;
  change_percent: number | null;
};

export type LatestRatesResponse = {
  provider: string;
  quote: string;
  rates: LatestRate[];
};

export type HistoryPoint = {
  rate_date: string;
  rate: number;
};

export type HistoryStats = {
  high: number;
  low: number;
  average: number;
  change: number;
  change_percent: number | null;
};

export type RateHistoryResponse = {
  provider: string;
  base: string;
  quote: string;
  start: string;
  end: string;
  points: HistoryPoint[];
  stats: HistoryStats;
};

export type Currency = {
  code: string;
  name: string;
  symbol: string | null;
};

export type RateProvider = "BI" | "ECB";

export type User = {
  id: number;
  email: string;
  full_name: string;
  is_admin: boolean;
  default_provider: RateProvider;
  created_at: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type RegisterInput = LoginInput & {
  full_name: string;
};

export type Favorite = {
  id: number;
  base: string;
  quote: string;
  created_at: string;
};

export type FavoriteInput = {
  base: string;
  quote?: string;
};

export type AlertDirection = "above" | "below";

export type RateAlert = {
  id: number;
  base: string;
  quote: string;
  provider: string;
  direction: AlertDirection;
  target_rate: number;
  triggered_at: string | null;
  triggered_rate: number | null;
  created_at: string;
};

export type AlertInput = {
  base: string;
  quote?: string;
  provider?: string;
  direction: AlertDirection;
  target_rate: number;
};

export type AlertChanges = {
  direction?: AlertDirection;
  target_rate?: number;
};

export type AppNotification = {
  id: number;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

export type UnreadCount = {
  unread: number;
};

export type ReadAllResult = {
  updated: number;
};

export type ProfileUpdateInput = {
  full_name?: string;
  email?: string;
  default_provider?: RateProvider;
};

export type PasswordChangeInput = {
  current_password: string;
  new_password: string;
};

export type AccountDeleteInput = {
  password: string;
};

export type SyncStatus = "running" | "success" | "partial" | "failed";

export type SyncLog = {
  id: number;
  provider_code: string;
  started_at: string;
  finished_at: string | null;
  status: SyncStatus;
  rows_saved: number;
  message: string | null;
};

export type ProviderHealth = {
  code: string;
  name: string;
  last_status: SyncStatus | null;
  last_finished_at: string | null;
};

export type AdminOverview = {
  last_sync: SyncLog | null;
  providers: ProviderHealth[];
  rates_stored: number;
  active_alerts: number;
  users: number;
};

export type AdminCurrency = {
  code: string;
  name: string;
  is_active: boolean;
  providers: string[];
};

export type SyncStarted = {
  detail: string;
};
