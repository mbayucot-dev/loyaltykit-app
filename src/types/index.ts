export type Role = "ADMIN" | "MANAGER" | "MEMBER";

export type User = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  tenantId: string;
};

export type Tenant = {
  id: string;
  refCode: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
};

export type TenantUser = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
};

// Shape returned by switch-tenant / impersonate / stop-impersonation
export type IdentityResponse = {
  accessToken: string;
  user: {
    id: string;
    email: string;
    name: string | null;
    role: Role;
    tenantId: string;
    isPlatformAdmin?: boolean;
    impersonating?: boolean;
    actor?: { sub: string; email: string };
  };
};

// --- RBAC / CASL permissions ---
export type GrantEffect = "ALLOW" | "DENY";
export type PermissionGrant = { action: string; subject: string; effect: GrantEffect };

export type StaffUser = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  isPlatformAdmin: boolean;
  permissionGrants: PermissionGrant[];
};

export type PermissionCatalog = { actions: string[]; subjects: string[]; roles: Role[] };

export type AbilityRule = {
  action: string | string[];
  subject: string | string[];
  inverted?: boolean;
  conditions?: unknown;
  fields?: string[];
};
export type AbilitiesResponse = { role: Role; rules: AbilityRule[] };

// --- Staff chat ---
export type ChatUser = {
  id: string;
  email: string;
  name: string | null;
  role: Role;
};

export type ChatMessage = {
  id: string;
  tenantId: string;
  senderId: string;
  recipientId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type ChatThreadPage = { messages: ChatMessage[]; nextCursor: string | null };
export type ChatUnread = { total: number; byUser: Record<string, number> };

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  limit: number;
};

// --- Loyalty domain ---

export type Member = {
  id: string;
  refCode: string;
  tenantId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  birthDate: string;
  birthMonth: number;
  pointsBalance: number;
  createdAt: string;
  updatedAt: string;
};

export type RewardType = "VOUCHER" | "POINTS";

export type Reward = {
  id: string;
  refCode: string;
  tenantId: string;
  name: string;
  type: RewardType;
  pointsValue: number | null;
  voucherValue: string | null;
  merchant: string | null;
  validFrom: string;
  validTo: string;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type CampaignStatus = "DRAFT" | "ACTIVE" | "PAUSED" | "ENDED";
export type CampaignFrequency = "ONCE" | "MONTHLY" | "YEARLY";

export type Campaign = {
  id: string;
  refCode: string;
  tenantId: string;
  name: string;
  status: CampaignStatus;
  frequency: CampaignFrequency;
  minAge: number | null;
  maxAge: number | null;
  birthMonth: number | null;
  startsAt: string;
  endsAt: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  rewards: { reward: Reward }[];
};

export type RewardTransaction = {
  id: string;
  refCode: string;
  type: RewardType;
  pointsAwarded: number | null;
  voucherCode: string | null;
  status: "ISSUED" | "FAILED";
  issuedAt: string;
  member: { id: string; email: string; firstName: string | null; lastName: string | null };
  reward: { id: string; name: string; type: RewardType };
  campaign: { id: string; name: string };
};

export type AudiencePreview = {
  count: number;
  sample: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    birthDate: string;
  }[];
};

// State machine — allowed campaign transitions from each status.
export const CAMPAIGN_TRANSITIONS: Record<CampaignStatus, CampaignStatus[]> = {
  DRAFT: ["ACTIVE"],
  ACTIVE: ["PAUSED", "ENDED"],
  PAUSED: ["ACTIVE", "ENDED"],
  ENDED: [],
};

export const STATUS_LABELS: Record<CampaignStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  PAUSED: "Paused",
  ENDED: "Ended",
};

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
