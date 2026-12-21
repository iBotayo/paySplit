// Shared API types for the PaySplit backend.
// Shapes follow the hosted API contract (/api/v1). Optional fields are kept
// loose where the backend may add data over time.

export type KycStatusValue =
  | 'not_started'
  | 'in_progress'
  | 'pending_review'
  | 'action_required'
  | 'approved'
  | 'rejected'
  | 're_verification_required'
  | 'reverification_required'
  | (string & {});

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  countryCode: string | null;
  currencyCode: string | null;
  profileImageUrl: string | null;
  isEmailVerified: boolean;
  kycStatus: KycStatusValue;
  role: string;
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface Onboarding {
  emailVerified: boolean;
  passwordSet: boolean;
  profileCompleted: boolean;
  kycStatus: KycStatusValue;
  kyc: { identityStatus: KycStatusValue; livenessStatus: KycStatusValue };
  setupChecklist: {
    salaryDateSet: boolean;
    hasWallet: boolean;
    hasBeneficiary: boolean;
    hasSplitRule: boolean;
    completed: boolean;
  };
  progress: {
    signupCompleted: boolean;
    kycCompleted: boolean;
    setupCompleted: boolean;
    percent: number;
  };
  nextStep: string | null;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
  onboarding: Onboarding;
}

export interface MeResponse {
  user: User;
  onboarding: Onboarding;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface AccentColor {
  key: string;
  hex: string;
}

export interface Wallet {
  id: string;
  name: string;
  category: Category;
  accentColor: string;
  accentHex: string;
  targetAmount: number | null;
  balance: number;
  progressPercent: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

export interface SplitRule {
  id: string;
  name: string;
  priority: number;
  status: 'active' | 'paused' | string;
  destinationType: 'wallet' | 'beneficiary' | string;
  destination: {
    type: string;
    id: string;
    name: string;
    label: string;
    color: string;
    paused: boolean;
  };
  method: 'fixed' | 'percentage' | string;
  value: number;
  displayValue: string;
  plannedAmount: number;
  allocatedThisMonth: number;
  createdAt: string;
  updatedAt: string;
}

export interface WalletDetail extends Wallet {
  stats: {
    availableBalance: number;
    totalAllocated: number;
    totalMovedBack: number;
  };
  linkedRule: SplitRule | null;
}

export interface RuleSummary {
  baselineSalary: number | null;
  totalAllocated: number;
  allocatedPercent: number;
  remainder: number;
  remainderPercent: number;
  overAllocated: boolean;
  activeRules: number;
  toWallets: number;
  toBeneficiaries: number;
  segments: Array<{
    id?: string;
    ruleId?: string;
    name?: string;
    label?: string;
    color?: string;
    amount: number;
    percent?: number;
    type?: string;
  }>;
}

export interface BeneficiaryRow {
  id: string;
  accountName: string;
  bankCode?: string;
  bankName: string;
  maskedAccountNumber: string;
  accountNumber?: string;
  narration?: string | null;
  category: Category;
  status: 'active' | 'paused' | string;
  nextSplitDate: string | null;
  createdAt: string;
}

export interface BeneficiaryDetail extends BeneficiaryRow {
  linkedRule: SplitRule | null;
  stats?: { totalAllocated?: number; totalTransfers?: number };
  totalAllocated?: number;
}

export interface Transaction {
  id: string;
  reference: string;
  type: string;
  status: string;
  title: string;
  direction: 'in' | 'out' | string;
  amount: number;
  signedAmount: number;
  fee: number;
  currency: string;
  category: Category | null;
  destination: { type: string; id: string | null; name: string };
  narration: string;
  createdAt: string;
  completedAt: string | null;
  recipient?: {
    name: string;
    type: string;
    bankName: string | null;
    maskedAccountNumber: string | null;
  };
  settlementReference?: string | null;
  providerReference?: string | null;
  splitRuleId?: string | null;
  failureReason?: string | null;
}

export interface Paged<T> {
  data: T[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

export interface SalaryAccount {
  status: string;
  accountNumber: string | null;
  maskedAccountNumber: string | null;
  bankName: string | null;
  accounts: Array<{ bankName: string; accountNumber: string; accountName?: string }>;
  actionRequired: string | null;
  balance: number;
  currency: string;
  accountName: string;
}

export interface Income {
  employerName: string;
  monthlyAmount: number;
  currency: string;
  paydayDay: number;
  paydayLabel: string;
  nextPayday: string;
  updatedAt?: string;
}

export interface DashboardSummary {
  firstName: string;
  tier: number;
  salaryAccount: SalaryAccount;
  income: Income | null;
  splitAllocation: { amount: number; activeRules: number; percentOfSalary: number };
  wallets: { total: number; activeCount: number; withTargetCount: number };
  nextSplitRun: { date: string | null; fundStatus: string };
  partition: {
    baselineSalary: number | null;
    toWallets: number;
    toBeneficiaries: number;
    remaining: number;
    remainingPercent: number;
  };
  unreadNotifications: number;
  onboarding: Onboarding;
}

export interface CashFlowBucket {
  period: string;
  inflow: number;
  toWallets: number;
  toBeneficiaries: number;
  movedBack: number;
}

export interface CashFlow {
  from: string;
  to: string;
  granularity: string;
  buckets: CashFlowBucket[];
  totals: { inflow: number; toWallets: number; toBeneficiaries: number; movedBack: number };
  monthOverMonth: { current: number; previous: number; changePercent: number | null };
}

export interface NotificationItem {
  id: string;
  title?: string;
  message?: string;
  body?: string;
  type?: string;
  category?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt: string;
  link?: string | null;
  actionUrl?: string | null;
  metadata?: Record<string, unknown>;
}

export interface NotificationsResponse {
  data: NotificationItem[];
  pagination: { total: number; page: number; limit: number; pages: number };
  unreadCount: number;
}

export interface KycCountry {
  code: string;
  name: string;
  dialCode: string;
  currency: string;
  region: 'nigeria' | 'international' | string;
  methods: string[];
}

export interface KycStepState {
  status: KycStatusValue;
  failureReason?: string | null;
  attemptsRemaining?: number;
  retryAvailableAt?: string | null;
}

export interface KycStatus {
  kycStatus: KycStatusValue;
  currentStep: 'profile' | 'identity' | 'liveness' | 'complete' | string;
  steps: {
    profile: { completed: boolean; countryCode: string | null; phoneNumber: string | null; currencyCode: string | null };
    identity: KycStepState & { region: string | null; method: string | null; maskedIdNumber: string | null };
    liveness: KycStepState;
  };
  onboarding?: Onboarding;
}

export interface NotificationPrefs {
  preferences: Record<'push' | 'sms' | 'email', Record<string, boolean>>;
  topics: Record<string, string>;
  deliveredChannels: string[];
}

export interface NotificationPreferencesResponse {
  preferences: NotificationPrefs['preferences'];
  topics: Record<string, string>;
  deliveredChannels: string[];
}

export interface ProfileResponse {
  user: User;
  accountId: string;
  memberSince: string;
  tier: number;
  namesLocked: boolean;
  salaryAccount: SalaryAccount;
  income: Income | null;
  security: { passwordLastUpdated: string | null };
  notificationPreferences: NotificationPreferencesResponse;
  onboarding: Onboarding;
}

export interface Bank {
  code: string;
  name: string;
}

export interface SplitRunAllocation {
  id?: string;
  ruleId?: string;
  ruleName?: string;
  name?: string;
  destination?: { type?: string; id?: string; name?: string; label?: string; color?: string };
  destinationType?: string;
  method?: string;
  value?: number;
  displayValue?: string;
  priority?: number;
  requestedAmount?: number;
  allocatedAmount?: number;
  amount?: number;
  actualAmount?: number;
  status?: string;
  reason?: string | null;
  transactionId?: string | null;
  reference?: string | null;
}

export interface SplitRun {
  id: string;
  reference?: string;
  trigger?: string;
  source?: string;
  type?: string;
  status: string;
  salaryAmount?: number;
  amount?: number;
  totalAllocated?: number;
  toWallets?: number;
  toBeneficiaries?: number;
  remaining?: number;
  rulesCount?: number;
  createdAt: string;
  completedAt?: string | null;
  skipped?: SplitRunAllocation[] | number;
  transactions?: Transaction[];
  allocations?: SplitRunAllocation[];
  items?: SplitRunAllocation[];
  rules?: SplitRunAllocation[];
  details?: SplitRunAllocation[];
  [key: string]: unknown;
}

export interface SetupIncomeResponse {
  income: Income | null;
  onboarding?: Onboarding;
}
