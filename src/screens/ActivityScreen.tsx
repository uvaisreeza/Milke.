import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useMilke } from '../context/MilkeContext';
import { LedgerEntry, LedgerEntryType } from '../types/pot';
import { formatINR, formatRelativeTime } from '../utils/potEngine';
import { Colors, Radii, Shadows } from '../theme/colors';

type FilterType = 'all' | 'payment' | 'approval' | 'release' | 'refund' | 'reminder';

const FILTERS: { key: FilterType; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'payment', label: 'Payments' },
  { key: 'approval', label: 'Approvals' },
  { key: 'release', label: 'Releases' },
  { key: 'refund', label: 'Refunds' },
  { key: 'reminder', label: 'Reminders' },
];

const ENTRY_STYLE: Record<
  LedgerEntryType,
  { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string }
> = {
  created: { icon: 'sparkles', color: Colors.purple700, bg: Colors.purple100 },
  payment: { icon: 'lock-closed', color: Colors.purple700, bg: Colors.purple100 },
  reminder: { icon: 'notifications', color: Colors.orange600, bg: Colors.orange100 },
  goal_met: { icon: 'trophy', color: Colors.warning, bg: Colors.warningBg },
  approval: { icon: 'shield-checkmark', color: Colors.success, bg: Colors.successBg },
  release: { icon: 'send', color: Colors.success, bg: Colors.successBg },
  refund: { icon: 'refresh-circle', color: Colors.danger, bg: Colors.dangerBg },
  joined: { icon: 'person-add', color: Colors.purple700, bg: Colors.purple100 },
};

type ActivityNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Ledger'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function ActivityScreen() {
  const navigation = useNavigation<ActivityNavProp>();
  const { pots } = useMilke();
  const [filter, setFilter] = useState<FilterType>('all');

  const allEntries = useMemo<LedgerEntry[]>(() => {
    return pots
      .flatMap((pot) => pot.ledger)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [pots]);

  const filtered = useMemo(() => {
    if (filter === 'all') return allEntries;
    return allEntries.filter((e) => e.type === filter);
  }, [allEntries, filter]);

  const stats = useMemo(() => {
    let payments = 0;
    let released = 0;
    let refunded = 0;
    allEntries.forEach((e) => {
      if (e.type === 'payment') payments += e.amount ?? 0;
      if (e.type === 'release') released += e.amount ?? 0;
      if (e.type === 'refund' && e.title.startsWith('Deadline passed')) refunded += e.amount ?? 0;
    });
    return { payments, released, refunded };
  }, [allEntries]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Transparent Ledger</Text>
        <Text style={styles.subtitle}>Every rupee locked, approved, released or refunded</Text>
      </View>

      <View style={styles.statsStrip}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{formatINR(stats.payments)}</Text>
          <Text style={styles.statLabel}>Locked in</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: Colors.success }]}>
            {formatINR(stats.released)}
          </Text>
          <Text style={styles.statLabel}>Released</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: Colors.danger }]}>
            {formatINR(stats.refunded)}
          </Text>
          <Text style={styles.statLabel}>Refunded</Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => {
          const active = f.key === filter;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.filterPill, active && styles.filterPillActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const meta = ENTRY_STYLE[item.type];
          return (
            <Pressable
              onPress={() => navigation.navigate('PotDetail', { potId: item.potId })}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.88 }]}
            >
              <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
                <Ionicons name={meta.icon} size={18} color={meta.color} />
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{item.title}</Text>
                <Text style={styles.rowDetail} numberOfLines={2}>
                  {item.detail}
                </Text>
                <View style={styles.potTag}>
                  <Text style={styles.potTagText}>{item.potTitle}</Text>
                </View>
              </View>
              <View style={styles.rowRight}>
                {item.amount !== undefined ? (
                  <Text
                    style={[
                      styles.amount,
                      item.type === 'release' && { color: Colors.success },
                      item.type === 'refund' && { color: Colors.danger },
                    ]}
                  >
                    {formatINR(item.amount)}
                  </Text>
                ) : null}
                <Text style={styles.time}>{formatRelativeTime(item.timestamp)}</Text>
              </View>
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={38} color={Colors.purple400} />
            <Text style={styles.emptyTitle}>No events yet</Text>
            <Text style={styles.emptySub}>Try another filter or lock a share in a pot.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statsStrip: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    ...Shadows.card,
  },
  statValue: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.purple700,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
    marginTop: 2,
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: 10,
  },
  filterRow: {
    paddingHorizontal: 18,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.purple700,
    borderColor: Colors.purple700,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 30,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radii.md,
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  rowBody: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  rowDetail: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 16,
  },
  potTag: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.purple50,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
    marginTop: 2,
  },
  potTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.purple700,
  },
  rowRight: {
    alignItems: 'flex-end',
    gap: 3,
  },
  amount: {
    fontSize: 13.5,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  time: {
    fontSize: 10.5,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
});
