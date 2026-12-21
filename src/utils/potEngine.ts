import type {
  LedgerEntry,
  NewPotDraft,
  Pot,
  PotCategory,
  PotMember,
  UpiProviderId,
  UpiProviderMeta,
} from '../types/pot';

export const CURRENT_USER_ID = 'me';

export const UPI_PROVIDERS: UpiProviderMeta[] = [
  {
    id: 'gpay',
    name: 'Google Pay',
    shortName: 'GPay',
    handleHint: '@okaxis / @oksbi',
    scheme: 'tez://upi/pay',
    color: '#1A73E8',
    badgeBg: '#E8F0FE',
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    shortName: 'PhonePe',
    handleHint: '@ybl / @ibl',
    scheme: 'phonepe://pay',
    color: '#5F259F',
    badgeBg: '#F3E8FF',
  },
  {
    id: 'paytm',
    name: 'Paytm UPI',
    shortName: 'Paytm',
    handleHint: '@paytm',
    scheme: 'paytmmp://pay',
    color: '#00BAF2',
    badgeBg: '#E0F7FF',
  },
  {
    id: 'bhim',
    name: 'BHIM UPI',
    shortName: 'BHIM',
    handleHint: '@upi',
    scheme: 'upi://pay',
    color: '#007C41',
    badgeBg: '#E6F5EC',
  },
];

export const CATEGORY_META: Record<
  PotCategory,
  { label: string; emoji: string; tint: string; color: string }
> = {
  trip: { label: 'Trip', emoji: '🏖️', tint: '#EDE9FE', color: '#6D28D9' },
  rent: { label: 'Rent', emoji: '🏠', tint: '#FFEDD5', color: '#C2410C' },
  mess: { label: 'Mess / Food', emoji: '🍛', tint: '#FEF3C7', color: '#B45309' },
  event: { label: 'College Event', emoji: '🎉', tint: '#FCE7F3', color: '#BE185D' },
  wedding: { label: 'Wedding', emoji: '💍', tint: '#FFE4E6', color: '#BE123C' },
  gift: { label: 'Group Gift', emoji: '🎁', tint: '#DCFCE7', color: '#047857' },
};

export function formatINR(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded).toString();
  if (abs.length <= 3) return `${sign}₹${abs}`;
  const lastThree = abs.slice(-3);
  const rest = abs.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${sign}₹${rest},${lastThree}`;
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateUpiRef(): string {
  const num = Math.floor(100000000000 + Math.random() * 899999999999);
  return `UPI${num}`;
}

export function generateInviteCode(title: string): string {
  const cleaned = title
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4)
    .padEnd(4, 'X');
  const digits = Math.floor(10 + Math.random() * 89);
  return `MILKE-${cleaned}${digits}`;
}

export function getPotSummary(pot: Pot) {
  const lockedAmount = pot.members.reduce(
    (sum, m) => (m.paid ? sum + m.shareAmount : sum),
    0
  );
  const paidCount = pot.members.filter((m) => m.paid).length;
  const totalMembers = pot.members.length;
  const pendingCount = totalMembers - paidCount;
  const approvalCount = pot.members.filter((m) => m.approved).length;
  const progress =
    pot.targetAmount > 0 ? Math.min(1, lockedAmount / pot.targetAmount) : 0;
  const remainingAmount = Math.max(0, pot.targetAmount - lockedAmount);
  const currentUser = pot.members.find((m) => m.isCurrentUser);
  const userHasPaid = Boolean(currentUser?.paid);
  const userHasApproved = Boolean(currentUser?.approved);

  return {
    lockedAmount,
    paidCount,
    pendingCount,
    totalMembers,
    approvalCount,
    progress,
    progressPercent: Math.round(progress * 100),
    remainingAmount,
    currentUser,
    userHasPaid,
    userHasApproved,
  };
}

export function getDeadlineInfo(deadlineIso: string, now: Date = new Date()) {
  const target = new Date(deadlineIso).getTime();
  const diffMs = target - now.getTime();
  if (diffMs <= 0) {
    return { label: 'Deadline passed', isExpired: true, isUrgent: true };
  }
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 1) {
    return {
      label: `${days} days left`,
      isExpired: false,
      isUrgent: days <= 2,
    };
  }
  if (days === 1) {
    return { label: '1 day left', isExpired: false, isUrgent: true };
  }
  if (hours >= 1) {
    return { label: `${hours}h left`, isExpired: false, isUrgent: true };
  }
  const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
  return { label: `${mins}m left`, isExpired: false, isUrgent: true };
}

export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const diffMs = now.getTime() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function buildUpiPaymentUrl(params: {
  payeeUpiId: string;
  payeeName: string;
  amount: number;
  note: string;
  provider?: UpiProviderId;
}): string {
  const baseScheme =
    UPI_PROVIDERS.find((p) => p.id === params.provider)?.scheme ?? 'upi://pay';
  const query = [
    `pa=${encodeURIComponent(params.payeeUpiId.trim())}`,
    `pn=${encodeURIComponent(params.payeeName.trim())}`,
    `am=${params.amount.toFixed(2)}`,
    'cu=INR',
    `tn=${encodeURIComponent(params.note.slice(0, 50))}`,
  ].join('&');
  return `${baseScheme}?${query}`;
}

export function parseInviteCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/MILKE-[A-Z0-9]{4,8}/i);
  if (match) return match[0].toUpperCase();
  const fromPath = trimmed.split('/').filter(Boolean).pop() ?? trimmed;
  return fromPath.toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function recordMemberPayment(
  pot: Pot,
  memberId: string,
  provider: UpiProviderId,
  nowIso: string = new Date().toISOString()
): Pot {
  if (pot.status !== 'active') return pot;
  const member = pot.members.find((m) => m.id === memberId);
  if (!member || member.paid) return pot;

  const ref = generateUpiRef();
  const providerMeta = UPI_PROVIDERS.find((p) => p.id === provider);
  const updatedMembers = pot.members.map((m) =>
    m.id === memberId
      ? {
          ...m,
          paid: true,
          paidAt: nowIso,
          upiRef: ref,
          provider,
        }
      : m
  );

  const newEntries: LedgerEntry[] = [
    {
      id: generateId('led'),
      potId: pot.id,
      potTitle: pot.title,
      type: 'payment',
      title: `${member.name} paid share`,
      detail: `Locked via ${providerMeta?.shortName ?? 'UPI'} · Ref ${ref}`,
      amount: member.shareAmount,
      actorName: member.name,
      upiRef: ref,
      timestamp: nowIso,
    },
  ];

  const allPaid = updatedMembers.every((m) => m.paid);
  if (allPaid) {
    newEntries.unshift({
      id: generateId('led'),
      potId: pot.id,
      potTitle: pot.title,
      type: 'goal_met',
      title: 'Pot goal met!',
      detail: `${formatINR(pot.targetAmount)} locked. Waiting for ${pot.requiredApprovals} member approval${pot.requiredApprovals === 1 ? '' : 's'} to release.`,
      amount: pot.targetAmount,
      timestamp: nowIso,
    });
  }

  return {
    ...pot,
    status: allPaid ? 'goal_met' : 'active',
    members: updatedMembers,
    ledger: [...newEntries, ...pot.ledger],
  };
}

export function simulateEveryonePays(
  pot: Pot,
  nowIso: string = new Date().toISOString()
): Pot {
  if (pot.status !== 'active') return pot;
  const pending = pot.members.filter((m) => !m.paid);
  if (pending.length === 0) return pot;

  const providers: UpiProviderId[] = ['gpay', 'phonepe', 'paytm', 'bhim'];
  let nextPot = pot;
  pending.forEach((m, idx) => {
    const provider = providers[idx % providers.length];
    nextPot = recordMemberPayment(nextPot, m.id, provider, nowIso);
  });
  return nextPot;
}

export function recordApproval(
  pot: Pot,
  memberId?: string,
  nowIso: string = new Date().toISOString()
): Pot {
  if (pot.status !== 'goal_met') return pot;

  const targetMember = memberId
    ? pot.members.find((m) => m.id === memberId && !m.approved)
    : pot.members.find((m) => !m.approved);
  if (!targetMember) return pot;

  const updatedMembers = pot.members.map((m) =>
    m.id === targetMember.id
      ? { ...m, approved: true, approvedAt: nowIso }
      : m
  );
  const approvalCount = updatedMembers.filter((m) => m.approved).length;
  const reachedThreshold = approvalCount >= pot.requiredApprovals;

  const newEntries: LedgerEntry[] = [
    {
      id: generateId('led'),
      potId: pot.id,
      potTitle: pot.title,
      type: 'approval',
      title: `${targetMember.name} approved release`,
      detail: `${approvalCount} of ${pot.requiredApprovals} required approvals confirmed.`,
      actorName: targetMember.name,
      timestamp: nowIso,
    },
  ];

  let releaseRef: string | undefined;
  if (reachedThreshold) {
    releaseRef = generateUpiRef();
    newEntries.unshift({
      id: generateId('led'),
      potId: pot.id,
      potTitle: pot.title,
      type: 'release',
      title: `Released to ${pot.vendorName}`,
      detail: `Sent ${formatINR(pot.targetAmount)} to ${pot.vendorUpiId} · Ref ${releaseRef}`,
      amount: pot.targetAmount,
      upiRef: releaseRef,
      timestamp: nowIso,
    });
  }

  return {
    ...pot,
    status: reachedThreshold ? 'released' : 'goal_met',
    releasedAt: reachedThreshold ? nowIso : undefined,
    releaseRef: reachedThreshold ? releaseRef : undefined,
    members: updatedMembers,
    ledger: [...newEntries, ...pot.ledger],
  };
}

export function triggerDeadlineRefund(
  pot: Pot,
  nowIso: string = new Date().toISOString()
): Pot {
  if (pot.status !== 'active') return pot;
  const paidMembers = pot.members.filter((m) => m.paid);
  const refundedTotal = paidMembers.reduce((sum, m) => sum + m.shareAmount, 0);

  const refundEntries: LedgerEntry[] = paidMembers.map((m) => ({
    id: generateId('led'),
    potId: pot.id,
    potTitle: pot.title,
    type: 'refund',
    title: `Auto-refunded ${m.name}`,
    detail: `Goal missed before deadline · Returned to UPI · Ref ${generateUpiRef()}`,
    amount: m.shareAmount,
    actorName: m.name,
    timestamp: nowIso,
  }));

  const summaryEntry: LedgerEntry = {
    id: generateId('led'),
    potId: pot.id,
    potTitle: pot.title,
    type: 'refund',
    title: 'Deadline passed — Auto-refunded',
    detail:
      paidMembers.length > 0
        ? `Returned ${formatINR(refundedTotal)} across ${paidMembers.length} paid member${paidMembers.length === 1 ? '' : 's'}.`
        : 'Deadline passed with no locked payments to refund.',
    amount: refundedTotal,
    timestamp: nowIso,
  };

  return {
    ...pot,
    status: 'refunded',
    refundedAt: nowIso,
    ledger: [summaryEntry, ...refundEntries, ...pot.ledger],
  };
}

export function recordReminder(
  pot: Pot,
  memberId: string,
  nowIso: string = new Date().toISOString()
): Pot {
  const member = pot.members.find((m) => m.id === memberId);
  if (!member || member.paid) return pot;

  const entry: LedgerEntry = {
    id: generateId('led'),
    potId: pot.id,
    potTitle: pot.title,
    type: 'reminder',
    title: `Nudged ${member.name}`,
    detail: `Friendly reminder sent for ${formatINR(member.shareAmount)} share.`,
    actorName: member.name,
    timestamp: nowIso,
  };

  return {
    ...pot,
    members: pot.members.map((m) =>
      m.id === memberId ? { ...m, lastRemindedAt: nowIso } : m
    ),
    ledger: [entry, ...pot.ledger],
  };
}

export function validateNewPotDraft(draft: NewPotDraft): string | null {
  if (draft.title.trim().length < 2) {
    return 'Give your pot a short name (at least 2 characters).';
  }
  const numericAmount = Number(draft.amount.replace(/,/g, '').trim());
  if (!Number.isFinite(numericAmount) || numericAmount < 10) {
    return 'Enter a valid amount of at least ₹10.';
  }
  const validMembers = draft.memberNames.map((n) => n.trim()).filter(Boolean);
  if (validMembers.length < 1) {
    return 'Add at least 1 other friend to create a shared pot.';
  }
  if (draft.vendorName.trim().length < 2) {
    return 'Enter the vendor or organiser name who receives the pot.';
  }
  if (!draft.vendorUpiId.includes('@') || draft.vendorUpiId.trim().length < 5) {
    return 'Enter a valid recipient UPI ID (for example, vendor@okaxis).';
  }
  const totalMembers = validMembers.length + 1;
  if (draft.requiredApprovals < 1 || draft.requiredApprovals > totalMembers) {
    return `Approvals must be between 1 and ${totalMembers}.`;
  }
  return null;
}

export function createPotFromDraft(
  draft: NewPotDraft,
  currentUserName: string,
  currentUserUpiId: string,
  now: Date = new Date()
): Pot {
  const numericAmount = Math.round(Number(draft.amount.replace(/,/g, '').trim()));
  const friendNames = draft.memberNames.map((n) => n.trim()).filter(Boolean);
  const totalMembers = friendNames.length + 1;

  const perPersonAmount =
    draft.amountMode === 'per_person'
      ? numericAmount
      : Math.ceil(numericAmount / totalMembers);
  const targetAmount = perPersonAmount * totalMembers;

  const deadlineDate = new Date(now.getTime() + draft.deadlineDays * 24 * 60 * 60 * 1000);
  const potId = generateId('pot');
  const nowIso = now.toISOString();

  const members: PotMember[] = [
    {
      id: CURRENT_USER_ID,
      name: currentUserName.trim() || 'You',
      upiId: currentUserUpiId.trim(),
      isCurrentUser: true,
      isOrganizer: true,
      shareAmount: perPersonAmount,
      paid: false,
      approved: false,
    },
    ...friendNames.map((name, idx) => ({
      id: generateId(`mem${idx}`),
      name,
      shareAmount: perPersonAmount,
      paid: false,
      approved: false,
    })),
  ];

  const createdEntry: LedgerEntry = {
    id: generateId('led'),
    potId,
    potTitle: draft.title.trim(),
    type: 'created',
    title: 'Pot created',
    detail: `Goal ${formatINR(targetAmount)} (${formatINR(perPersonAmount)} × ${totalMembers}) · ${draft.requiredApprovals} approvals needed.`,
    amount: targetAmount,
    actorName: currentUserName.trim() || 'You',
    timestamp: nowIso,
  };

  return {
    id: potId,
    title: draft.title.trim(),
    description:
      draft.description.trim() ||
      `Shared ${CATEGORY_META[draft.category].label.toLowerCase()} pot for ${totalMembers} members.`,
    category: draft.category,
    inviteCode: generateInviteCode(draft.title),
    vendorName: draft.vendorName.trim(),
    vendorUpiId: draft.vendorUpiId.trim(),
    perPersonAmount,
    targetAmount,
    deadline: deadlineDate.toISOString(),
    requiredApprovals: draft.requiredApprovals,
    recurring: draft.recurring,
    status: 'active',
    createdAt: nowIso,
    members,
    ledger: [createdEntry],
    isCustom: true,
  };
}
