export type PotStatus = 'active' | 'goal_met' | 'released' | 'refunded';

export type PotCategory = 'trip' | 'rent' | 'mess' | 'event' | 'wedding' | 'gift';

export type RecurringFrequency = 'none' | 'weekly' | 'monthly';

export type UpiProviderId = 'gpay' | 'phonepe' | 'paytm' | 'bhim';

export type LedgerEntryType =
  | 'created'
  | 'payment'
  | 'reminder'
  | 'goal_met'
  | 'approval'
  | 'release'
  | 'refund'
  | 'joined';

export interface PotMember {
  id: string;
  name: string;
  upiId?: string;
  isCurrentUser?: boolean;
  isOrganizer?: boolean;
  shareAmount: number;
  paid: boolean;
  paidAt?: string;
  upiRef?: string;
  provider?: UpiProviderId;
  approved: boolean;
  approvedAt?: string;
  lastRemindedAt?: string;
}

export interface LedgerEntry {
  id: string;
  potId: string;
  potTitle: string;
  type: LedgerEntryType;
  title: string;
  detail: string;
  amount?: number;
  actorName?: string;
  upiRef?: string;
  timestamp: string;
}

export interface Pot {
  id: string;
  title: string;
  description: string;
  category: PotCategory;
  inviteCode: string;
  vendorName: string;
  vendorUpiId: string;
  perPersonAmount: number;
  targetAmount: number;
  deadline: string; // ISO string
  requiredApprovals: number;
  recurring: RecurringFrequency;
  status: PotStatus;
  createdAt: string;
  releasedAt?: string;
  releaseRef?: string;
  refundedAt?: string;
  members: PotMember[];
  ledger: LedgerEntry[];
  isCustom?: boolean;
}

export interface UserProfile {
  name: string;
  phone: string;
  upiId: string;
  liveUpiLinks: boolean;
  autoReminders: boolean;
  approvalAlerts: boolean;
}

export interface UpiProviderMeta {
  id: UpiProviderId;
  name: string;
  shortName: string;
  handleHint: string;
  scheme: string;
  color: string;
  badgeBg: string;
}

export interface NewPotDraft {
  title: string;
  description: string;
  category: PotCategory;
  amountMode: 'per_person' | 'total';
  amount: string;
  vendorName: string;
  vendorUpiId: string;
  deadlineDays: number;
  requiredApprovals: number;
  recurring: RecurringFrequency;
  memberNames: string[];
}
