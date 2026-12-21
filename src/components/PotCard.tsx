import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Pot } from '../types/pot';
import {
  CATEGORY_META,
  formatINR,
  getDeadlineInfo,
  getInitials,
  getPotSummary,
} from '../utils/potEngine';
import { Colors, Gradients, Radii, Shadows } from '../theme/colors';

interface PotCardProps {
  pot: Pot;
  onPress: () => void;
}

const STATUS_CONFIG = {
  active: {
    label: 'Collecting',
    bg: Colors.purple100,
    fg: Colors.purple700,
    icon: 'lock-closed' as const,
  },
  goal_met: {
    label: 'Awaiting Approval',
    bg: Colors.warningBg,
    fg: Colors.warning,
    icon: 'shield-checkmark' as const,
  },
  released: {
    label: 'Released',
    bg: Colors.successBg,
    fg: Colors.success,
    icon: 'checkmark-circle' as const,
  },
  refunded: {
    label: 'Auto-Refunded',
    bg: Colors.dangerBg,
    fg: Colors.danger,
    icon: 'refresh-circle' as const,
  },
};

const AVATAR_COLORS = [
  Colors.purple700,
  Colors.orange500,
  '#4F46E5',
  '#DB2777',
  '#0891B2',
];

export function PotCard({ pot, onPress }: PotCardProps) {
  const summary = getPotSummary(pot);
  const category = CATEGORY_META[pot.category];
  const status = STATUS_CONFIG[pot.status];
  const deadline = getDeadlineInfo(pot.deadline);
  const progressColors =
    pot.status === 'released'
      ? Gradients.success
      : pot.status === 'refunded'
        ? Gradients.danger
        : pot.status === 'goal_met'
          ? Gradients.orange
          : Gradients.purpleOrange;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      accessibilityRole="button"
      accessibilityLabel={`Open ${pot.title} pot`}
    >
      <View style={styles.topRow}>
        <View style={[styles.emojiBadge, { backgroundColor: category.tint }]}>
          <Text style={styles.emoji}>{category.emoji}</Text>
        </View>
        <View style={styles.titleBlock}>
          <View style={styles.titleLine}>
            <Text style={styles.title} numberOfLines={1}>
              {pot.title}
            </Text>
            {pot.recurring !== 'none' ? (
              <View style={styles.recurringPill}>
                <Ionicons name="repeat" size={11} color={Colors.purple700} />
                <Text style={styles.recurringText}>
                  {pot.recurring === 'weekly' ? 'Wkly' : 'Mthly'}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.subtitle} numberOfLines={1}>
            to {pot.vendorName}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
          <Ionicons name={status.icon} size={12} color={status.fg} />
          <Text style={[styles.statusText, { color: status.fg }]}>{status.label}</Text>
        </View>
      </View>

      <View style={styles.amountRow}>
        <View>
          <Text style={styles.lockedValue}>{formatINR(summary.lockedAmount)}</Text>
          <Text style={styles.targetLabel}>of {formatINR(pot.targetAmount)} locked</Text>
        </View>
        <View style={styles.percentPill}>
          <Text style={styles.percentText}>{summary.progressPercent}%</Text>
        </View>
      </View>

      <View style={styles.progressTrack}>
        <LinearGradient
          colors={[...progressColors]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.progressFill,
            { width: `${Math.max(summary.progressPercent, summary.lockedAmount > 0 ? 6 : 0)}%` },
          ]}
        />
      </View>

      <View style={styles.footerRow}>
        <View style={styles.avatarRow}>
          {pot.members.slice(0, 4).map((m, idx) => (
            <View
              key={m.id}
              style={[
                styles.avatar,
                {
                  marginLeft: idx === 0 ? 0 : -10,
                  backgroundColor: m.paid ? AVATAR_COLORS[idx % AVATAR_COLORS.length] : '#E2DCF5',
                  borderColor: m.paid ? '#FFFFFF' : Colors.borderStrong,
                },
              ]}
            >
              <Text style={[styles.avatarText, !m.paid && { color: Colors.textSecondary }]}>
                {getInitials(m.name)}
              </Text>
            </View>
          ))}
          {pot.members.length > 4 ? (
            <View style={[styles.avatar, styles.extraAvatar]}>
              <Text style={styles.extraAvatarText}>+{pot.members.length - 4}</Text>
            </View>
          ) : null}
          <Text style={styles.memberCount}>
            {summary.paidCount}/{summary.totalMembers} paid
          </Text>
        </View>

        <View style={styles.metaRight}>
          {pot.status === 'active' ? (
            <View style={[styles.deadlineChip, deadline.isUrgent && styles.deadlineUrgent]}>
              <Ionicons
                name="time-outline"
                size={12}
                color={deadline.isUrgent ? Colors.orange600 : Colors.textSecondary}
              />
              <Text
                style={[
                  styles.deadlineText,
                  deadline.isUrgent && { color: Colors.orange600, fontWeight: '700' },
                ]}
              >
                {deadline.label}
              </Text>
            </View>
          ) : pot.status === 'goal_met' ? (
            <View style={styles.approvalChip}>
              <Ionicons name="hand-right-outline" size={12} color={Colors.orange700} />
              <Text style={styles.approvalChipText}>
                {summary.approvalCount}/{pot.requiredApprovals} approvals
              </Text>
            </View>
          ) : null}
          {!summary.userHasPaid && pot.status === 'active' ? (
            <View style={styles.payNowDot}>
              <Text style={styles.payNowText}>Pay {formatINR(pot.perPersonAmount)}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 13,
    ...Shadows.card,
  },
  cardPressed: {
    transform: [{ scale: 0.985 }],
    borderColor: Colors.purple400,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  emojiBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 22,
  },
  titleBlock: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  recurringPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    backgroundColor: Colors.purple50,
    borderWidth: 1,
    borderColor: Colors.purple200,
  },
  recurringText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.purple700,
  },
  subtitle: {
    fontSize: 12.5,
    color: Colors.textMuted,
    marginTop: 2,
    fontWeight: '500',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  lockedValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -0.4,
  },
  targetLabel: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginTop: 1,
  },
  percentPill: {
    backgroundColor: Colors.orange50,
    borderColor: Colors.orange300,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  percentText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.orange600,
  },
  progressTrack: {
    height: 9,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  extraAvatar: {
    marginLeft: -10,
    backgroundColor: Colors.purple900,
    borderColor: '#FFFFFF',
  },
  extraAvatarText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  memberCount: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginLeft: 8,
  },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  deadlineChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surfaceMuted,
  },
  deadlineUrgent: {
    backgroundColor: Colors.orange50,
  },
  deadlineText: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  approvalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.orange100,
  },
  approvalChipText: {
    fontSize: 11,
    color: Colors.orange700,
    fontWeight: '700',
  },
  payNowDot: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Colors.orange500,
  },
  payNowText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
});
