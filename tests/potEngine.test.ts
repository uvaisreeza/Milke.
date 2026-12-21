import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildUpiPaymentUrl,
  createPotFromDraft,
  CURRENT_USER_ID,
  formatINR,
  getPotSummary,
  parseInviteCode,
  recordApproval,
  recordMemberPayment,
  recordReminder,
  simulateEveryonePays,
  triggerDeadlineRefund,
  validateNewPotDraft,
} from '../src/utils/potEngine.ts';
import type { NewPotDraft } from '../src/types/pot.ts';

function makeDraft(overrides: Partial<NewPotDraft> = {}): NewPotDraft {
  return {
    title: 'Goa Trip',
    description: 'Villa & scooties',
    category: 'trip',
    amountMode: 'per_person',
    amount: '8000',
    vendorName: 'Anjuna Stay Villas',
    vendorUpiId: 'anjunastays@icici',
    deadlineDays: 5,
    requiredApprovals: 2,
    recurring: 'none',
    memberNames: ['Aarav', 'Diya'],
    ...overrides,
  };
}

describe('potEngine', () => {
  it('formats Indian Rupee numbers with lakh/crore grouping', () => {
    assert.equal(formatINR(0), '₹0');
    assert.equal(formatINR(850), '₹850');
    assert.equal(formatINR(8000), '₹8,000');
    assert.equal(formatINR(125000), '₹1,25,000');
    assert.equal(formatINR(12345678), '₹1,23,45,678');
  });

  it('validates new pot drafts cleanly', () => {
    assert.equal(validateNewPotDraft(makeDraft()), null);
    assert.ok(validateNewPotDraft(makeDraft({ title: 'A' })));
    assert.ok(validateNewPotDraft(makeDraft({ amount: '5' })));
    assert.ok(validateNewPotDraft(makeDraft({ memberNames: [] })));
    assert.ok(validateNewPotDraft(makeDraft({ vendorUpiId: 'invalid-upi' })));
    assert.ok(validateNewPotDraft(makeDraft({ requiredApprovals: 5 })));
  });

  it('creates a pot and computes per-person and total goals accurately', () => {
    const pot = createPotFromDraft(makeDraft(), 'Uways', 'uways@okaxis');
    assert.equal(pot.members.length, 3);
    assert.equal(pot.perPersonAmount, 8000);
    assert.equal(pot.targetAmount, 24000);
    assert.equal(pot.status, 'active');

    const totalDraft = createPotFromDraft(
      makeDraft({ amountMode: 'total', amount: '10000' }),
      'Uways',
      'uways@okaxis'
    );
    assert.equal(totalDraft.perPersonAmount, 3334);
    assert.equal(totalDraft.targetAmount, 10002);
  });

  it('locks UPI payments, transitions to goal_met, requires approvals, then releases', () => {
    let pot = createPotFromDraft(makeDraft(), 'Uways', 'uways@okaxis');
    pot = recordMemberPayment(pot, CURRENT_USER_ID, 'gpay');
    assert.equal(pot.status, 'active');
    assert.equal(getPotSummary(pot).lockedAmount, 8000);

    // Paying twice should be a no-op
    const unchanged = recordMemberPayment(pot, CURRENT_USER_ID, 'phonepe');
    assert.equal(getPotSummary(unchanged).lockedAmount, 8000);

    // Everyone else pays -> goal_met
    pot = simulateEveryonePays(pot);
    assert.equal(pot.status, 'goal_met');
    assert.equal(getPotSummary(pot).progressPercent, 100);

    // First approval stays in goal_met
    pot = recordApproval(pot, CURRENT_USER_ID);
    assert.equal(pot.status, 'goal_met');
    assert.equal(getPotSummary(pot).approvalCount, 1);

    // Second approval reaches threshold -> released
    pot = recordApproval(pot);
    assert.equal(pot.status, 'released');
    assert.ok(pot.releaseRef);
    assert.ok(pot.releasedAt);
    assert.equal(pot.ledger[0].type, 'release');
  });

  it('auto-refunds paid members when the deadline passes before goal is met', () => {
    let pot = createPotFromDraft(makeDraft(), 'Uways', 'uways@okaxis');
    pot = recordMemberPayment(pot, CURRENT_USER_ID, 'phonepe');
    pot = triggerDeadlineRefund(pot);

    assert.equal(pot.status, 'refunded');
    assert.ok(pot.refundedAt);
    assert.equal(pot.ledger[0].type, 'refund');
    assert.equal(pot.ledger[0].amount, 8000);
  });

  it('records reminders for unpaid members only', () => {
    let pot = createPotFromDraft(makeDraft(), 'Uways', 'uways@okaxis');
    const friend = pot.members.find((m) => !m.isCurrentUser)!;
    pot = recordReminder(pot, friend.id);
    assert.equal(pot.ledger[0].type, 'reminder');
    assert.ok(pot.members.find((m) => m.id === friend.id)?.lastRemindedAt);

    pot = recordMemberPayment(pot, friend.id, 'paytm');
    const countBefore = pot.ledger.length;
    pot = recordReminder(pot, friend.id);
    assert.equal(pot.ledger.length, countBefore);
  });

  it('builds UPI deep-link URLs and extracts invite codes from links', () => {
    const url = buildUpiPaymentUrl({
      payeeUpiId: 'anjunastays@icici',
      payeeName: 'Anjuna Stay',
      amount: 8000,
      note: 'Milke Goa Trip',
      provider: 'gpay',
    });
    assert.ok(url.startsWith('tez://upi/pay?'));
    assert.ok(url.includes('pa=anjunastays%40icici'));
    assert.ok(url.includes('am=8000.00'));
    assert.ok(url.includes('cu=INR'));

    assert.equal(parseInviteCode('milke://join/milke-goa26'), 'MILKE-GOA26');
    assert.equal(parseInviteCode('  milke-wedd5 '), 'MILKE-WEDD5');
  });
});
