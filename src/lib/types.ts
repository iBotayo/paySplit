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

/** User. */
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

/** Onboarding. */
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

/** Auth Response. */
export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: User;
  onboarding: Onboarding;
}

/** Me Response. */
export interface MeResponse {
  user: User;
  onboarding: Onboarding;
}

/** Category. */
export interface Category {
  id: string;
  name: string;
  slug: string;
}

/** Accent Color. */
export interface AccentColor {
  key: string;
  hex: string;
}

/** Wallet. */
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

/** Split Rule. */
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

/** Wallet Detail. */
export interface WalletDetail extends Wallet {
  stats: {
    availableBalance: number;
    totalAllocated: number;
    totalMovedBack: number;
  };
  linkedRule: SplitRule | null;
}

/** Rule Summary. */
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

/** Beneficiary Row. */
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

/** Beneficiary Detail. */
export interface BeneficiaryDetail extends BeneficiaryRow {
  linkedRule: SplitRule | null;
  stats?: { totalAllocated?: number; totalTransfers?: number };
  totalAllocated?: number;
}

/** Transaction. */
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

/** Paged. */
export interface Paged<T> {
  data: T[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

/** Salary Account. */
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

/** Income. */
export interface Income {
  employerName: string;
  monthlyAmount: number;
  currency: string;
  paydayDay: number;
  paydayLabel: string;
  nextPayday: string;
  updatedAt?: string;
}

/** Dashboard Summary. */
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

/** Cash Flow Bucket. */
export interface CashFlowBucket {
  period: string;
  inflow: number;
  toWallets: number;
  toBeneficiaries: number;
  movedBack: number;
}

/** Cash Flow. */
export interface CashFlow {
  from: string;
  to: string;
  granularity: string;
  buckets: CashFlowBucket[];
  totals: { inflow: number; toWallets: number; toBeneficiaries: number; movedBack: number };
  monthOverMonth: { current: number; previous: number; changePercent: number | null };
}

/** Notification Item. */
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

/** Notifications Response. */
export interface NotificationsResponse {
  data: NotificationItem[];
  pagination: { total: number; page: number; limit: number; pages: number };
  unreadCount: number;
}

/** Kyc Country. */
export interface KycCountry {
  code: string;
  name: string;
  dialCode: string;
  currency: string;
  region: 'nigeria' | 'international' | string;
  methods: string[];
}

/** Kyc Step State. */
export interface KycStepState {
  status: KycStatusValue;
  failureReason?: string | null;
  attemptsRemaining?: number;
  retryAvailableAt?: string | null;
}

/** Kyc Status. */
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

/** Notification Prefs. */
export interface NotificationPrefs {
  preferences: Record<'push' | 'sms' | 'email', Record<string, boolean>>;
  topics: Record<string, string>;
  deliveredChannels: string[];
}

/** Notification Preferences Response. */
export interface NotificationPreferencesResponse {
  preferences: NotificationPrefs['preferences'];
  topics: Record<string, string>;
  deliveredChannels: string[];
}

/** Profile Response. */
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

/** Bank. */
export interface Bank {
  code: string;
  name: string;
}

/** Split Run Allocation. */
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

/** Split Run. */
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

/** Setup Income Response. */
export interface SetupIncomeResponse {
  income: Income | null;
  onboarding?: Onboarding;
}
