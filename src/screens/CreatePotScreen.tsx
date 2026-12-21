import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
import { PotCategory, RecurringFrequency } from '../types/pot';
import { CATEGORY_META, formatINR, validateNewPotDraft } from '../utils/potEngine';
import { Colors, Gradients, Radii, Shadows } from '../theme/colors';

type CreateNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'NewPot'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const CATEGORIES: PotCategory[] = ['trip', 'rent', 'mess', 'event', 'wedding', 'gift'];
const DEADLINE_OPTIONS = [
  { label: '2 days', days: 2 },
  { label: '5 days', days: 5 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
];
const RECURRING_OPTIONS: { key: RecurringFrequency; label: string }[] = [
  { key: 'none', label: 'One-time' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

export function CreatePotScreen() {
  const navigation = useNavigation<CreateNavProp>();
  const { createPot } = useMilke();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PotCategory>('trip');
  const [amountMode, setAmountMode] = useState<'per_person' | 'total'>('per_person');
  const [amount, setAmount] = useState('2000');
  const [vendorName, setVendorName] = useState('');
  const [vendorUpiId, setVendorUpiId] = useState('');
  const [deadlineDays, setDeadlineDays] = useState(5);
  const [recurring, setRecurring] = useState<RecurringFrequency>('none');
  const [friendInput, setFriendInput] = useState('');
  const [memberNames, setMemberNames] = useState<string[]>(['Aarav', 'Diya', 'Kabir']);
  const [requiredApprovals, setRequiredApprovals] = useState(2);
  const [error, setError] = useState<string | null>(null);

  const totalMembers = memberNames.length + 1;

  const preview = useMemo(() => {
    const numeric = Math.max(0, Number(amount.replace(/,/g, '').trim()) || 0);
    const perPerson =
      amountMode === 'per_person' ? Math.round(numeric) : Math.ceil(numeric / totalMembers);
    return { perPerson, totalGoal: perPerson * totalMembers };
  }, [amount, amountMode, totalMembers]);

  const addFriend = () => {
    const clean = friendInput.trim();
    if (!clean) return;
    if (memberNames.some((n) => n.toLowerCase() === clean.toLowerCase())) {
      setError(`${clean} is already added.`);
      return;
    }
    setMemberNames((prev) => [...prev, clean]);
    setFriendInput('');
    setError(null);
  };

  const removeFriend = (idx: number) => {
    setMemberNames((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      const maxApprovals = next.length + 1;
      if (requiredApprovals > maxApprovals) {
        setRequiredApprovals(Math.max(1, maxApprovals));
      }
      return next;
    });
  };

  const handleCreate = () => {
    const draft = {
      title,
      description,
      category,
      amountMode,
      amount,
      vendorName,
      vendorUpiId,
      deadlineDays,
      requiredApprovals: Math.min(requiredApprovals, totalMembers),
      recurring,
      memberNames,
    };
    const validationError = validateNewPotDraft(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    const pot = createPot(draft);
    // Reset form for next time
    setTitle('');
    setDescription('');
    setVendorName('');
    setVendorUpiId('');
    navigation.navigate('PotDetail', { potId: pot.id });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>New Shared Pot</Text>
          <Text style={styles.headerSub}>Set a goal, deadline & release rule</Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Category picker */}
          <Text style={styles.label}>Category</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  style={[styles.catChip, active && styles.catChipActive]}
                >
                  <Text style={styles.catEmoji}>{meta.emoji}</Text>
                  <Text style={[styles.catLabel, active && styles.catLabelActive]}>
                    {meta.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.card}>
            <Text style={styles.label}>Pot name *</Text>
            <TextInput
              value={title}
              onChangeText={(t) => {
                setTitle(t);
                if (error) setError(null);
              }}
              placeholder="e.g. Coorg Weekend Trip"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={[styles.label, { marginTop: 12 }]}>Short note (optional)</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="What are we pooling for?"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />
          </View>

          {/* Amount */}
          <View style={styles.card}>
            <View style={styles.modeToggle}>
              <Pressable
                onPress={() => setAmountMode('per_person')}
                style={[styles.modeBtn, amountMode === 'per_person' && styles.modeBtnActive]}
              >
                <Text
                  style={[
                    styles.modeText,
                    amountMode === 'per_person' && styles.modeTextActive,
                  ]}
                >
                  Per person
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setAmountMode('total')}
                style={[styles.modeBtn, amountMode === 'total' && styles.modeBtnActive]}
              >
                <Text style={[styles.modeText, amountMode === 'total' && styles.modeTextActive]}>
                  Total goal
                </Text>
              </Pressable>
            </View>

            <View style={styles.amountInputWrap}>
              <Text style={styles.rupeePrefix}>₹</Text>
              <TextInput
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                placeholder="2000"
                placeholderTextColor={Colors.textMuted}
                style={styles.amountInput}
              />
            </View>
            <Text style={styles.helperText}>
              {totalMembers} members × {formatINR(preview.perPerson)} ={' '}
              <Text style={{ fontWeight: '800', color: Colors.purple700 }}>
                {formatINR(preview.totalGoal)} total
              </Text>
            </Text>
          </View>

          {/* Members */}
          <View style={styles.card}>
            <Text style={styles.label}>Members ({totalMembers} including You)</Text>
            <View style={styles.memberChips}>
              <View style={styles.youChip}>
                <Text style={styles.youChipText}>You (Host)</Text>
              </View>
              {memberNames.map((name, idx) => (
                <View key={`${name}-${idx}`} style={styles.friendChip}>
                  <Text style={styles.friendChipText}>{name}</Text>
                  <Pressable onPress={() => removeFriend(idx)} hitSlop={6}>
                    <Ionicons name="close-circle" size={16} color={Colors.purple600} />
                  </Pressable>
                </View>
              ))}
            </View>

            <View style={styles.addFriendRow}>
              <TextInput
                value={friendInput}
                onChangeText={setFriendInput}
                onSubmitEditing={addFriend}
                placeholder="Add friend's name..."
                placeholderTextColor={Colors.textMuted}
                style={[styles.input, { flex: 1 }]}
              />
              <Pressable onPress={addFriend} style={styles.addFriendBtn}>
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          {/* Rules */}
          <View style={styles.card}>
            <Text style={styles.label}>Approvals required to release</Text>
            <View style={styles.approvalPicker}>
              {Array.from({ length: Math.min(totalMembers, 5) }, (_, i) => i + 1).map((n) => {
                const active = requiredApprovals === n;
                return (
                  <Pressable
                    key={n}
                    onPress={() => setRequiredApprovals(n)}
                    style={[styles.numPill, active && styles.numPillActive]}
                  >
                    <Text style={[styles.numText, active && styles.numTextActive]}>{n}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.helperText}>
              Money stays locked until goal is met AND {requiredApprovals} member
              {requiredApprovals === 1 ? '' : 's'} approve payout.
            </Text>

            <Text style={[styles.label, { marginTop: 14 }]}>Deadline</Text>
            <View style={styles.wrapRow}>
              {DEADLINE_OPTIONS.map((opt) => {
                const active = deadlineDays === opt.days;
                return (
                  <Pressable
                    key={opt.days}
                    onPress={() => setDeadlineDays(opt.days)}
                    style={[styles.optionPill, active && styles.optionPillActive]}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { marginTop: 14 }]}>Repeat schedule</Text>
            <View style={styles.wrapRow}>
              {RECURRING_OPTIONS.map((opt) => {
                const active = recurring === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setRecurring(opt.key)}
                    style={[styles.optionPill, active && styles.optionPillActive]}
                  >
                    <Text style={[styles.optionText, active && styles.optionTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Vendor / Organiser */}
          <View style={styles.card}>
            <Text style={styles.label}>Vendor / Organiser name *</Text>
            <TextInput
              value={vendorName}
              onChangeText={(t) => {
                setVendorName(t);
                if (error) setError(null);
              }}
              placeholder="e.g. Zostel Coorg or Landlord"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />
            <Text style={[styles.label, { marginTop: 12 }]}>Recipient UPI ID *</Text>
            <TextInput
              value={vendorUpiId}
              onChangeText={(t) => {
                setVendorUpiId(t);
                if (error) setError(null);
              }}
              placeholder="e.g. zostelcoorg@okaxis"
              placeholderTextColor={Colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </View>

          {/* Live Summary */}
          <LinearGradient
            colors={[...Gradients.hero]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.summaryCard}
          >
            <Text style={styles.summaryLabel}>Live Pot Preview</Text>
            <Text style={styles.summaryAmount}>{formatINR(preview.totalGoal)}</Text>
            <Text style={styles.summaryMeta}>
              {formatINR(preview.perPerson)} per person · {totalMembers} members ·{' '}
              {requiredApprovals} approval{requiredApprovals === 1 ? '' : 's'} · {deadlineDays}d
              deadline
            </Text>
          </LinearGradient>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleCreate}
            style={({ pressed }) => [styles.ctaWrap, pressed && { opacity: 0.92 }]}
          >
            <LinearGradient
              colors={[...Gradients.orange]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaBtn}
            >
              <Ionicons name="sparkles" size={19} color="#FFFFFF" />
              <Text style={styles.ctaText}>Launch Shared Pot</Text>
            </LinearGradient>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
  headerTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  headerSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 38,
    gap: 12,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  chipRow: {
    gap: 8,
    paddingBottom: 4,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  catChipActive: {
    backgroundColor: Colors.purple700,
    borderColor: Colors.purple700,
  },
  catEmoji: {
    fontSize: 15,
  },
  catLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  catLabelActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
    borderRadius: Radii.sm,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radii.sm,
    padding: 4,
    marginBottom: 12,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radii.xs,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: Colors.purple700,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.purple400,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    backgroundColor: Colors.purple50,
  },
  rupeePrefix: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.purple700,
    marginRight: 6,
  },
  amountInput: {
    flex: 1,
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
    paddingVertical: 10,
  },
  helperText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 8,
  },
  memberChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  youChip: {
    backgroundColor: Colors.purple700,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  youChipText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  friendChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.purple100,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  friendChipText: {
    color: Colors.purple800,
    fontSize: 12.5,
    fontWeight: '700',
  },
  addFriendRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addFriendBtn: {
    width: 44,
    borderRadius: Radii.sm,
    backgroundColor: Colors.purple700,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approvalPicker: {
    flexDirection: 'row',
    gap: 8,
  },
  numPill: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
  numPillActive: {
    backgroundColor: Colors.orange500,
    borderColor: Colors.orange500,
  },
  numText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  numTextActive: {
    color: '#FFFFFF',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionPill: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  optionPillActive: {
    backgroundColor: Colors.purple700,
    borderColor: Colors.purple700,
  },
  optionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  optionTextActive: {
    color: '#FFFFFF',
  },
  summaryCard: {
    borderRadius: Radii.lg,
    padding: 16,
    gap: 4,
  },
  summaryLabel: {
    color: Colors.gold,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  summaryAmount: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
  },
  summaryMeta: {
    color: Colors.purple200,
    fontSize: 12.5,
    fontWeight: '600',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.dangerBg,
    borderRadius: Radii.sm,
    padding: 11,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
  },
  errorText: {
    flex: 1,
    color: Colors.danger,
    fontSize: 12.5,
    fontWeight: '700',
  },
  ctaWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    ...Shadows.orangeButton,
  },
  ctaBtn: {
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
});
