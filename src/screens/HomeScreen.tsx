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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useMilke } from '../context/MilkeContext';
import { formatINR, getPotSummary } from '../utils/potEngine';
import { MilkeLogo } from '../components/MilkeLogo';
import { PotCard } from '../components/PotCard';
import { JoinPotModal } from '../components/JoinPotModal';
import { Colors, Gradients, Radii, Shadows } from '../theme/colors';

type FilterKey = 'all' | 'active' | 'goal_met' | 'released' | 'refunded' | 'recurring';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'goal_met', label: 'Needs Approval' },
  { key: 'recurring', label: 'Recurring' },
  { key: 'released', label: 'Released' },
  { key: 'refunded', label: 'Refunded' },
];

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Pots'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export function HomeScreen() {
  const navigation = useNavigation<HomeNavProp>();
  const { pots, profile, joinByCode } = useMilke();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [joinVisible, setJoinVisible] = useState(false);

  const stats = useMemo(() => {
    let totalLocked = 0;
    let activeCount = 0;
    let awaitingApproval = 0;
    let pendingFromYou = 0;
    pots.forEach((pot) => {
      const s = getPotSummary(pot);
      if (pot.status === 'active' || pot.status === 'goal_met') {
        totalLocked += s.lockedAmount;
      }
      if (pot.status === 'active') activeCount += 1;
      if (pot.status === 'goal_met') awaitingApproval += 1;
      if (pot.status === 'active' && !s.userHasPaid && s.currentUser) {
        pendingFromYou += s.currentUser.shareAmount;
      }
    });
    return { totalLocked, activeCount, awaitingApproval, pendingFromYou };
  }, [pots]);

  const filteredPots = useMemo(() => {
    return pots.filter((pot) => {
      if (filter === 'all') return true;
      if (filter === 'recurring') return pot.recurring !== 'none';
      return pot.status === filter;
    });
  }, [pots, filter]);

  const handleJoin = (code: string) => {
    const res = joinByCode(code);
    if (res.ok && res.pot) {
      navigation.navigate('PotDetail', { potId: res.pot.id });
    }
    return { ok: res.ok, error: res.error };
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <MilkeLogo size="md" showTagline />
        <View style={styles.headerActions}>
          <Pressable
            onPress={() => setJoinVisible(true)}
            style={({ pressed }) => [styles.joinChip, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Ionicons name="link" size={15} color={Colors.purple700} />
            <Text style={styles.joinChipText}>Join</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('NewPot')}
            style={({ pressed }) => [styles.addIconBtn, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
            accessibilityLabel="Create new pot"
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredPots}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlocks}>
            <LinearGradient
              colors={[...Gradients.hero]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View style={styles.heroOrbOne} />
              <View style={styles.heroOrbTwo} />

              <View style={styles.heroTopRow}>
                <View>
                  <Text style={styles.heroGreeting}>Namaste, {profile.name} 🙏</Text>
                  <Text style={styles.heroLabel}>Currently locked in shared pots</Text>
                </View>
                <View style={styles.demoTag}>
                  <View style={styles.demoDot} />
                  <Text style={styles.demoTagText}>
                    {profile.liveUpiLinks ? 'LIVE UPI' : 'DEMO'}
                  </Text>
                </View>
              </View>

              <Text style={styles.heroValue}>{formatINR(stats.totalLocked)}</Text>

              <View style={styles.heroMetrics}>
                <View style={styles.metricPill}>
                  <Text style={styles.metricValue}>{stats.activeCount}</Text>
                  <Text style={styles.metricLabel}>Active pots</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricPill}>
                  <Text style={[styles.metricValue, stats.awaitingApproval > 0 && { color: Colors.gold }]}>
                    {stats.awaitingApproval}
                  </Text>
                  <Text style={styles.metricLabel}>Need approval</Text>
                </View>
                <View style={styles.metricDivider} />
                <View style={styles.metricPill}>
                  <Text style={styles.metricValue}>{formatINR(stats.pendingFromYou)}</Text>
                  <Text style={styles.metricLabel}>Your due</Text>
                </View>
              </View>

              <View style={styles.heroButtons}>
                <Pressable
                  onPress={() => navigation.navigate('NewPot')}
                  style={({ pressed }) => [styles.heroPrimaryBtn, pressed && { opacity: 0.9 }]}
                >
                  <LinearGradient
                    colors={[...Gradients.orange]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.heroPrimaryInner}
                  >
                    <Ionicons name="add-circle" size={18} color="#FFFFFF" />
                    <Text style={styles.heroPrimaryText}>New Shared Pot</Text>
                  </LinearGradient>
                </Pressable>
                <Pressable
                  onPress={() => setJoinVisible(true)}
                  style={({ pressed }) => [styles.heroSecondaryBtn, pressed && { opacity: 0.85 }]}
                >
                  <Ionicons name="qr-code-outline" size={17} color="#FFFFFF" />
                  <Text style={styles.heroSecondaryText}>Invite Code</Text>
                </Pressable>
              </View>
            </LinearGradient>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your Pots</Text>
              <Text style={styles.sectionCount}>
                {filteredPots.length} {filteredPots.length === 1 ? 'pot' : 'pots'}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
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
          </View>
        }
        renderItem={({ item }) => (
          <PotCard
            pot={item}
            onPress={() => navigation.navigate('PotDetail', { potId: item.id })}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>🫙</Text>
            <Text style={styles.emptyTitle}>No pots in this view</Text>
            <Text style={styles.emptySub}>
              Start a shared pot for a trip, flat rent, or college event — everyone locks in together.
            </Text>
            <Pressable
              onPress={() => {
                if (filter !== 'all') setFilter('all');
                else navigation.navigate('NewPot');
              }}
              style={styles.emptyBtn}
            >
              <Text style={styles.emptyBtnText}>
                {filter !== 'all' ? 'Show all pots' : 'Create your first pot'}
              </Text>
            </Pressable>
          </View>
        }
      />

      <JoinPotModal
        visible={joinVisible}
        onClose={() => setJoinVisible(false)}
        onJoin={handleJoin}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  joinChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.purple100,
    borderWidth: 1,
    borderColor: Colors.purple200,
  },
  joinChipText: {
    color: Colors.purple700,
    fontSize: 13,
    fontWeight: '800',
  },
  addIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.orange500,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.orangeButton,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 30,
  },
  headerBlocks: {
    gap: 16,
    marginBottom: 14,
  },
  heroCard: {
    borderRadius: Radii.xl,
    padding: 20,
    overflow: 'hidden',
    ...Shadows.hero,
  },
  heroOrbOne: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255, 107, 43, 0.25)',
    top: -65,
    right: -55,
  },
  heroOrbTwo: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    bottom: -45,
    left: -30,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  heroGreeting: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  heroLabel: {
    color: Colors.purple200,
    fontSize: 12.5,
    marginTop: 2,
    fontWeight: '500',
  },
  demoTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  demoDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.gold,
  },
  demoTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  heroValue: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1,
    marginTop: 12,
  },
  heroMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: Radii.md,
    paddingVertical: 11,
    paddingHorizontal: 10,
    marginTop: 14,
  },
  metricPill: {
    flex: 1,
    alignItems: 'center',
  },
  metricValue: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
  },
  metricLabel: {
    color: Colors.purple200,
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  metricDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  heroButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  heroPrimaryBtn: {
    flex: 1.3,
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  heroPrimaryInner: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  heroPrimaryText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  heroSecondaryBtn: {
    flex: 1,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  heroSecondaryText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  sectionCount: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 2,
  },
  filterPill: {
    paddingHorizontal: 14,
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
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
    marginTop: 10,
  },
  emptyEmoji: {
    fontSize: 38,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyBtn: {
    marginTop: 8,
    backgroundColor: Colors.purple700,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: Radii.pill,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
});
