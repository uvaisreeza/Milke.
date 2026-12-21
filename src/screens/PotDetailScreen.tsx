import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useMilke } from '../context/MilkeContext';
import {
  CATEGORY_META,
  CURRENT_USER_ID,
  formatINR,
  formatRelativeTime,
  getDeadlineInfo,
  getInitials,
  getPotSummary,
} from '../utils/potEngine';
import { UpiPaymentSheet } from '../components/UpiPaymentSheet';
import { Colors, Gradients, Radii, Shadows } from '../theme/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'PotDetail'>;

const LEDGER_ICONS = {
  created: { icon: 'sparkles' as const, color: Colors.purple700, bg: Colors.purple100 },
  payment: { icon: 'lock-closed' as const, color: Colors.purple700, bg: Colors.purple100 },
  reminder: { icon: 'notifications' as const, color: Colors.orange600, bg: Colors.orange100 },
  goal_met: { icon: 'trophy' as const, color: Colors.warning, bg: Colors.warningBg },
  approval: { icon: 'shield-checkmark' as const, color: Colors.success, bg: Colors.successBg },
  release: { icon: 'send' as const, color: Colors.success, bg: Colors.successBg },
  refund: { icon: 'refresh-circle' as const, color: Colors.danger, bg: Colors.dangerBg },
  joined: { icon: 'person-add' as const, color: Colors.purple700, bg: Colors.purple100 },
};

export function PotDetailScreen({ route, navigation }: Props) {
  const { potId } = route.params;
  const {
    pots,
    profile,
    payMyShare,
    simulateAllPaid,
    approvePotRelease,
    simulateDeadlinePass,
    remindMember,
    deletePot,
    showToast,
  } = useMilke();

  const [paySheetVisible, setPaySheetVisible] = useState(false);
  const [simExpanded, setSimExpanded] = useState(true);

  const pot = pots.find((p) => p.id === potId);

  if (!pot) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.missingWrap}>
          <Text style={styles.missingTitle}>Pot not found</Text>
          <Pressable onPress={() => navigation.goBack()} style={styles.backFallbackBtn}>
            <Text style={styles.backFallbackText}>Back to Pots</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const summary = getPotSummary(pot);
  const category = CATEGORY_META[pot.category];
  const deadline = getDeadlineInfo(pot.deadline);
  const heroGradient =
    pot.status === 'released'
      ? Gradients.success
      : pot.status === 'refunded'
        ? Gradients.danger
        : Gradients.hero;

  const handleShareInvite = async () => {
    try {
      await Share.share({
        message: `Join our "${pot.title}" pot on Milke (मिलके)!\nShare: ${formatINR(pot.perPersonAmount)} each\nVendor: ${pot.vendorName}\nInvite Code: ${pot.inviteCode}\nLink: milke://join/${pot.inviteCode}`,
      });
    } catch {
      showToast(`Invite code: ${pot.inviteCode}`, 'info');
    }
  };

  const handleRemind = async (memberId: string, memberName: string) => {
    remindMember(pot.id, memberId);
    if (Platform.OS !== 'web') {
      try {
        await Share.share({
          message: `Hey ${memberName}! Friendly nudge from Milke (मिलके) — please lock your ${formatINR(pot.perPersonAmount)} share for "${pot.title}". Invite code: ${pot.inviteCode}`,
        });
      } catch {
        // User dismissed native share sheet — nudge is still logged in ledger
      }
    }
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      deletePot(pot.id);
      navigation.goBack();
      return;
    }
    Alert.alert('Delete pot?', `Remove "${pot.title}" from this device?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deletePot(pot.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const nextUnapprovedOther = pot.members.find((m) => !m.isCurrentUser && !m.approved);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.navBar}>
        <Pressable onPress={() => navigation.goBack()} style={styles.navBtn} hitSlop={8}>
          <Ionicons name="arrow-back" size={21} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.navTitle} numberOfLines={1}>
          {pot.title}
        </Text>
        <Pressable onPress={handleShareInvite} style={styles.navBtn} hitSlop={8}>
          <Ionicons name="share-outline" size={20} color={Colors.purple700} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[...heroGradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTop}>
            <View style={styles.catChip}>
              <Text style={styles.catEmoji}>{category.emoji}</Text>
              <Text style={styles.catText}>{category.label}</Text>
            </View>
            <Pressable onPress={handleShareInvite} style={styles.codePill}>
              <Text style={styles.codeText}>{pot.inviteCode}</Text>
              <Ionicons name="copy-outline" size={12} color="#FFFFFF" />
            </Pressable>
          </View>

          <Text style={styles.heroAmount}>{formatINR(summary.lockedAmount)}</Text>
          <Text style={styles.heroTarget}>
            locked of {formatINR(pot.targetAmount)} goal ({formatINR(pot.perPersonAmount)} ×{' '}
            {summary.totalMembers})
          </Text>

          <View style={styles.progressTrack}>
            <LinearGradient
              colors={[...Gradients.orange]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.progressFill,
                { width: `${Math.max(summary.progressPercent, summary.lockedAmount > 0 ? 5 : 0)}%` },
              ]}
            />
          </View>

          <View style={styles.heroMetaRow}>
            <View style={styles.heroMetaItem}>
              <Ionicons name="people" size={14} color={Colors.gold} />
              <Text style={styles.heroMetaText}>
                {summary.paidCount}/{summary.totalMembers} paid
              </Text>
            </View>
            <View style={styles.heroMetaItem}>
              <Ionicons name="shield-checkmark" size={14} color={Colors.gold} />
              <Text style={styles.heroMetaText}>
                {summary.approvalCount}/{pot.requiredApprovals} approvals
              </Text>
            </View>
            <View style={styles.heroMetaItem}>
              <Ionicons name="time" size={14} color={Colors.gold} />
              <Text style={styles.heroMetaText}>
                {pot.status === 'released'
                  ? 'Released'
                  : pot.status === 'refunded'
                    ? 'Refunded'
                    : deadline.label}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Status-specific action card */}
        {pot.status === 'active' && !summary.userHasPaid ? (
          <Pressable
            onPress={() => setPaySheetVisible(true)}
            style={({ pressed }) => [styles.primaryCtaWrap, pressed && { opacity: 0.92 }]}
          >
            <LinearGradient
              colors={[...Gradients.orange]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryCta}
            >
              <Ionicons name="lock-closed" size={20} color="#FFFFFF" />
              <Text style={styles.primaryCtaText}>
                Pay {formatINR(pot.perPersonAmount)} with UPI
              </Text>
            </LinearGradient>
          </Pressable>
        ) : null}

        {pot.status === 'goal_met' ? (
          <View style={styles.approvalBanner}>
            <View style={styles.approvalHeader}>
              <Ionicons name="shield-checkmark" size={22} color={Colors.orange600} />
              <View style={{ flex: 1 }}>
                <Text style={styles.approvalTitle}>Goal met! Approval required</Text>
                <Text style={styles.approvalSub}>
                  {summary.approvalCount} of {pot.requiredApprovals} members approved releasing{' '}
                  {formatINR(pot.targetAmount)} to {pot.vendorName}.
                </Text>
              </View>
            </View>
            {!summary.userHasApproved ? (
              <Pressable
                onPress={() => approvePotRelease(pot.id, CURRENT_USER_ID)}
                style={styles.approveBtnWrap}
              >
                <LinearGradient
                  colors={[...Gradients.orange]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.approveBtn}
                >
                  <Ionicons name="checkmark-done" size={18} color="#FFFFFF" />
                  <Text style={styles.approveBtnText}>
                    Approve Release ({summary.approvalCount}/{pot.requiredApprovals})
                  </Text>
                </LinearGradient>
              </Pressable>
            ) : (
              <View style={styles.approvedNote}>
                <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                <Text style={styles.approvedNoteText}>
                  You approved! Waiting for {pot.requiredApprovals - summary.approvalCount} more.
                </Text>
              </View>
            )}
          </View>
        ) : null}

        {pot.status === 'released' ? (
          <View style={styles.receiptCard}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
            <View style={{ flex: 1 }}>
              <Text style={styles.receiptTitle}>Funds released to {pot.vendorName}</Text>
              <Text style={styles.receiptSub}>
                UPI ID: {pot.vendorUpiId}
                {pot.releaseRef ? ` · Ref ${pot.releaseRef}` : ''}
              </Text>
            </View>
          </View>
        ) : null}

        {pot.status === 'refunded' ? (
          <View style={styles.refundCard}>
            <Ionicons name="refresh-circle" size={24} color={Colors.danger} />
            <View style={{ flex: 1 }}>
              <Text style={styles.refundTitle}>Auto-refund completed</Text>
              <Text style={styles.refundSub}>
                The deadline passed before everyone locked in. Every paid member received their
                share back automatically.
              </Text>
            </View>
          </View>
        ) : null}

        {/* Description & Recipient */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Pot Details</Text>
          <Text style={styles.description}>{pot.description}</Text>
          <View style={styles.detailGrid}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Recipient</Text>
              <Text style={styles.detailValue}>{pot.vendorName}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Vendor UPI</Text>
              <Text style={styles.detailValue}>{pot.vendorUpiId}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Release Rule</Text>
              <Text style={styles.detailValue}>
                {pot.requiredApprovals} of {summary.totalMembers} member approvals
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Frequency</Text>
              <Text style={styles.detailValue}>
                {pot.recurring === 'none'
                  ? 'One-time pot'
                  : pot.recurring === 'weekly'
                    ? 'Recurring weekly'
                    : 'Recurring monthly'}
              </Text>
            </View>
          </View>
        </View>

        {/* Demo / Prototype Simulator */}
        {pot.status === 'active' || pot.status === 'goal_met' ? (
          <View style={styles.simCard}>
            <Pressable onPress={() => setSimExpanded((v) => !v)} style={styles.simHeader}>
              <View style={styles.simHeaderLeft}>
                <Ionicons name="flask" size={16} color={Colors.purple700} />
                <Text style={styles.simTitle}>Interactive Demo Controls</Text>
              </View>
              <Ionicons
                name={simExpanded ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={Colors.purple700}
              />
            </Pressable>
            {simExpanded ? (
              <View style={styles.simButtons}>
                {pot.status === 'active' ? (
                  <>
                    <Pressable
                      onPress={() => simulateAllPaid(pot.id)}
                      style={styles.simBtnPurple}
                    >
                      <Ionicons name="flash" size={15} color="#FFFFFF" />
                      <Text style={styles.simBtnPurpleText}>Everyone else pays</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => simulateDeadlinePass(pot.id)}
                      style={styles.simBtnOutline}
                    >
                      <Ionicons name="timer-outline" size={15} color={Colors.danger} />
                      <Text style={styles.simBtnOutlineText}>Deadline passes</Text>
                    </Pressable>
                  </>
                ) : (
                  <Pressable
                    onPress={() =>
                      approvePotRelease(pot.id, nextUnapprovedOther?.id)
                    }
                    style={styles.simBtnPurple}
                  >
                    <Ionicons name="person-add" size={15} color="#FFFFFF" />
                    <Text style={styles.simBtnPurpleText}>
                      Simulate {nextUnapprovedOther?.name ?? 'member'} approving
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Members */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Members ({summary.totalMembers})</Text>
            <Text style={styles.cardMeta}>
              {summary.paidCount} locked · {summary.pendingCount} pending
            </Text>
          </View>

          {pot.members.map((member) => (
            <View key={member.id} style={styles.memberRow}>
              <View
                style={[
                  styles.memberAvatar,
                  {
                    backgroundColor: member.paid ? Colors.purple700 : Colors.surfaceMuted,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.memberAvatarText,
                    !member.paid && { color: Colors.textSecondary },
                  ]}
                >
                  {getInitials(member.name)}
                </Text>
              </View>

              <View style={styles.memberInfo}>
                <View style={styles.memberNameRow}>
                  <Text style={styles.memberName}>
                    {member.name}
                    {member.isCurrentUser ? ' (You)' : ''}
                  </Text>
                  {member.isOrganizer ? (
                    <View style={styles.orgBadge}>
                      <Text style={styles.orgBadgeText}>Host</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.memberSub}>
                  {member.paid
                    ? `Locked ${formatINR(member.shareAmount)}${member.provider ? ` · ${member.provider.toUpperCase()}` : ''}`
                    : `Owes ${formatINR(member.shareAmount)}`}
                  {member.approved ? ' · Approved ✓' : ''}
                </Text>
              </View>

              {member.paid ? (
                <View style={styles.paidChip}>
                  <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
                  <Text style={styles.paidChipText}>Paid</Text>
                </View>
              ) : member.isCurrentUser && pot.status === 'active' ? (
                <Pressable
                  onPress={() => setPaySheetVisible(true)}
                  style={styles.inlinePayBtn}
                >
                  <Text style={styles.inlinePayText}>Pay</Text>
                </Pressable>
              ) : pot.status === 'active' ? (
                <Pressable
                  onPress={() => handleRemind(member.id, member.name)}
                  style={styles.remindBtn}
                >
                  <Ionicons name="notifications-outline" size={13} color={Colors.orange700} />
                  <Text style={styles.remindText}>
                    {member.lastRemindedAt ? 'Nudged' : 'Remind'}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.mutedStatus}>—</Text>
              )}
            </View>
          ))}
        </View>

        {/* Transparent Ledger */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Transparent Ledger</Text>
            <Text style={styles.cardMeta}>{pot.ledger.length} entries</Text>
          </View>
          {pot.ledger.map((entry, idx) => {
            const meta = LEDGER_ICONS[entry.type];
            return (
              <View
                key={entry.id}
                style={[styles.ledgerRow, idx === pot.ledger.length - 1 && { borderBottomWidth: 0 }]}
              >
                <View style={[styles.ledgerIcon, { backgroundColor: meta.bg }]}>
                  <Ionicons name={meta.icon} size={15} color={meta.color} />
                </View>
                <View style={styles.ledgerText}>
                  <Text style={styles.ledgerTitle}>{entry.title}</Text>
                  <Text style={styles.ledgerDetail}>{entry.detail}</Text>
                </View>
                <View style={styles.ledgerRight}>
                  {entry.amount !== undefined ? (
                    <Text style={styles.ledgerAmount}>{formatINR(entry.amount)}</Text>
                  ) : null}
                  <Text style={styles.ledgerTime}>{formatRelativeTime(entry.timestamp)}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {pot.isCustom ? (
          <Pressable onPress={handleDelete} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={16} color={Colors.danger} />
            <Text style={styles.deleteText}>Delete this custom pot</Text>
          </Pressable>
        ) : null}
      </ScrollView>

      <UpiPaymentSheet
        visible={paySheetVisible}
        pot={pot}
        amount={pot.perPersonAmount}
        liveUpiLinks={profile.liveUpiLinks}
        onClose={() => setPaySheetVisible(false)}
        onConfirmPayment={(provider) => payMyShare(pot.id, provider)}
        onInfo={(msg) => showToast(msg, 'info')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  navTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16.5,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 38,
    gap: 14,
  },
  hero: {
    borderRadius: Radii.xl,
    padding: 20,
    gap: 10,
    ...Shadows.hero,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  catEmoji: {
    fontSize: 13,
  },
  catText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  codeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroAmount: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: -0.8,
    marginTop: 4,
  },
  heroTarget: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    fontWeight: '500',
    marginTop: -4,
  },
  progressTrack: {
    height: 10,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  heroMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  heroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroMetaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  primaryCtaWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    ...Shadows.orangeButton,
  },
  primaryCta: {
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  approvalBanner: {
    backgroundColor: Colors.orange50,
    borderRadius: Radii.lg,
    padding: 15,
    borderWidth: 1.5,
    borderColor: Colors.orange300,
    gap: 12,
  },
  approvalHeader: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  approvalTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.orange700,
  },
  approvalSub: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginTop: 2,
  },
  approveBtnWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  approveBtn: {
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  approveBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  approvedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successBg,
    padding: 10,
    borderRadius: Radii.sm,
  },
  approvedNoteText: {
    color: Colors.success,
    fontSize: 12.5,
    fontWeight: '700',
  },
  receiptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.successBg,
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.successBorder,
  },
  receiptTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.success,
  },
  receiptSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  refundCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.dangerBg,
    borderRadius: Radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  refundTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.danger,
  },
  refundSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
    ...Shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  cardMeta: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  description: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  detailGrid: {
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailLabel: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 12.5,
    color: Colors.textPrimary,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  simCard: {
    backgroundColor: Colors.purple50,
    borderRadius: Radii.lg,
    padding: 14,
    borderWidth: 1.5,
    borderColor: Colors.purple200,
    borderStyle: 'dashed',
    gap: 10,
  },
  simHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  simTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Colors.purple800,
  },
  simButtons: {
    flexDirection: 'row',
    gap: 9,
    flexWrap: 'wrap',
  },
  simBtnPurple: {
    flex: 1,
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.purple700,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: Radii.sm,
  },
  simBtnPurpleText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  simBtnOutline: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: Radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.dangerBorder,
  },
  simBtnOutlineText: {
    color: Colors.danger,
    fontSize: 12.5,
    fontWeight: '800',
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 5,
  },
  memberAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  memberInfo: {
    flex: 1,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  orgBadge: {
    backgroundColor: Colors.purple100,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  orgBadgeText: {
    color: Colors.purple700,
    fontSize: 9.5,
    fontWeight: '800',
  },
  memberSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  paidChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.successBg,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  paidChipText: {
    color: Colors.success,
    fontSize: 11.5,
    fontWeight: '800',
  },
  inlinePayBtn: {
    backgroundColor: Colors.orange500,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  inlinePayText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  remindBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.orange50,
    borderWidth: 1,
    borderColor: Colors.orange300,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  remindText: {
    color: Colors.orange700,
    fontSize: 11.5,
    fontWeight: '800',
  },
  mutedStatus: {
    color: Colors.textMuted,
    fontWeight: '700',
    paddingHorizontal: 8,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Colors.surfaceMuted,
  },
  ledgerIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ledgerText: {
    flex: 1,
  },
  ledgerTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  ledgerDetail: {
    fontSize: 11.5,
    color: Colors.textMuted,
    marginTop: 1,
  },
  ledgerRight: {
    alignItems: 'flex-end',
  },
  ledgerAmount: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  ledgerTime: {
    fontSize: 10.5,
    color: Colors.textMuted,
    marginTop: 2,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  deleteText: {
    color: Colors.danger,
    fontSize: 13,
    fontWeight: '700',
  },
  missingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  missingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  backFallbackBtn: {
    backgroundColor: Colors.purple700,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radii.pill,
  },
  backFallbackText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
