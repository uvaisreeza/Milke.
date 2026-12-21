import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Platform, Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NewPotDraft, Pot, UpiProviderId, UserProfile } from '../types/pot';
import { createSeedPots, DEFAULT_PROFILE, lookupSampleInvitePot } from '../data/seedData';
import {
  CURRENT_USER_ID,
  createPotFromDraft,
  parseInviteCode,
  recordApproval,
  recordMemberPayment,
  recordReminder,
  simulateEveryonePays,
  triggerDeadlineRefund,
} from '../utils/potEngine';
import { Colors, Radii, Shadows } from '../theme/colors';

const STORAGE_KEY_POTS = '@milke/pots_v1';
const STORAGE_KEY_PROFILE = '@milke/profile_v1';

interface ToastState {
  message: string;
  tone: 'success' | 'info' | 'warning';
}

interface MilkeContextValue {
  pots: Pot[];
  profile: UserProfile;
  isHydrated: boolean;
  payMyShare: (potId: string, provider: UpiProviderId) => void;
  simulateAllPaid: (potId: string) => void;
  approvePotRelease: (potId: string, memberId?: string) => void;
  simulateDeadlinePass: (potId: string) => void;
  remindMember: (potId: string, memberId: string) => void;
  createPot: (draft: NewPotDraft) => Pot;
  deletePot: (potId: string) => void;
  joinByCode: (rawCode: string) => { ok: boolean; pot?: Pot; error?: string };
  updateProfile: (patch: Partial<UserProfile>) => void;
  resetDemoData: () => Promise<void>;
  showToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

const MilkeContext = createContext<MilkeContextValue | undefined>(undefined);

function safeHaptic(kind: 'success' | 'light' | 'warning') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'warning') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Ignore devices without haptic engine
  }
}

export function MilkeProvider({ children }: { children: React.ReactNode }) {
  const [pots, setPots] = useState<Pot[]>(() => createSeedPots());
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastAnim = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'warning' = 'success') => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      setToast({ message, tone });
      Animated.spring(toastAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 90,
        friction: 10,
      }).start();
      toastTimer.current = setTimeout(() => {
        Animated.timing(toastAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start(() => setToast(null));
      }, 2800);
    },
    [toastAnim]
  );

  // Hydrate persisted state from AsyncStorage on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [storedPots, storedProfile] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEY_POTS),
          AsyncStorage.getItem(STORAGE_KEY_PROFILE),
        ]);
        if (!active) return;
        if (storedProfile) {
          const parsedProfile = JSON.parse(storedProfile) as Partial<UserProfile>;
          setProfile({ ...DEFAULT_PROFILE, ...parsedProfile });
        }
        if (storedPots) {
          const parsedPots = JSON.parse(storedPots) as Pot[];
          if (Array.isArray(parsedPots) && parsedPots.length > 0) {
            setPots(parsedPots);
          }
        }
      } catch {
        // Fallback to seed data if storage is unavailable or corrupted
      } finally {
        if (active) setIsHydrated(true);
      }
    })();
    return () => {
      active = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  // Persist changes whenever state mutates after hydration
  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY_POTS, JSON.stringify(pots)).catch(() => {});
  }, [pots, isHydrated]);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile)).catch(() => {});
  }, [profile, isHydrated]);

  const payMyShare = useCallback(
    (potId: string, provider: UpiProviderId) => {
      setPots((prev) =>
        prev.map((p) =>
          p.id === potId ? recordMemberPayment(p, CURRENT_USER_ID, provider) : p
        )
      );
      safeHaptic('success');
      showToast('Share locked in pot via UPI!', 'success');
    },
    [showToast]
  );

  const simulateAllPaid = useCallback(
    (potId: string) => {
      setPots((prev) => prev.map((p) => (p.id === potId ? simulateEveryonePays(p) : p)));
      safeHaptic('success');
      showToast('Goal met! Approvals needed to release funds.', 'info');
    },
    [showToast]
  );

  const approvePotRelease = useCallback(
    (potId: string, memberId?: string) => {
      let released = false;
      setPots((prev) =>
        prev.map((p) => {
          if (p.id !== potId) return p;
          const next = recordApproval(p, memberId);
          if (next.status === 'released' && p.status !== 'released') {
            released = true;
          }
          return next;
        })
      );
      safeHaptic('success');
      showToast(
        released ? 'Threshold met — Funds released to vendor!' : 'Approval recorded!',
        'success'
      );
    },
    [showToast]
  );

  const simulateDeadlinePass = useCallback(
    (potId: string) => {
      setPots((prev) => prev.map((p) => (p.id === potId ? triggerDeadlineRefund(p) : p)));
      safeHaptic('warning');
      showToast('Deadline passed — Paid shares auto-refunded.', 'warning');
    },
    [showToast]
  );

  const remindMember = useCallback(
    (potId: string, memberId: string) => {
      setPots((prev) => prev.map((p) => (p.id === potId ? recordReminder(p, memberId) : p)));
      safeHaptic('light');
      showToast('Gentle reminder sent!', 'info');
    },
    [showToast]
  );

  const createPot = useCallback(
    (draft: NewPotDraft) => {
      const pot = createPotFromDraft(draft, profile.name, profile.upiId);
      setPots((prev) => [pot, ...prev]);
      safeHaptic('success');
      showToast(`Created "${pot.title}" pot!`, 'success');
      return pot;
    },
    [profile.name, profile.upiId, showToast]
  );

  const deletePot = useCallback(
    (potId: string) => {
      setPots((prev) => prev.filter((p) => p.id !== potId));
      safeHaptic('light');
      showToast('Pot removed.', 'info');
    },
    [showToast]
  );

  const joinByCode = useCallback(
    (rawCode: string): { ok: boolean; pot?: Pot; error?: string } => {
      const code = parseInviteCode(rawCode);
      if (!code || code.length < 4) {
        return { ok: false, error: 'Enter a valid invite code like MILKE-WEDD5.' };
      }
      const existing = pots.find((p) => p.inviteCode.toUpperCase() === code);
      if (existing) {
        showToast(`Opened "${existing.title}"`, 'info');
        return { ok: true, pot: existing };
      }
      const invited = lookupSampleInvitePot(code, profile.name, profile.upiId);
      if (!invited) {
        return {
          ok: false,
          error: `No active pot found for "${code}". Try MILKE-WEDD5 to preview joining.`,
        };
      }
      setPots((prev) => [invited, ...prev]);
      safeHaptic('success');
      showToast(`Joined "${invited.title}"!`, 'success');
      return { ok: true, pot: invited };
    },
    [pots, profile.name, profile.upiId, showToast]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setProfile((prev) => {
        const next = { ...prev, ...patch };
        if (patch.name !== undefined || patch.upiId !== undefined) {
          setPots((currentPots) =>
            currentPots.map((pot) => ({
              ...pot,
              members: pot.members.map((m) =>
                m.isCurrentUser
                  ? {
                      ...m,
                      name: next.name.trim() || m.name,
                      upiId: next.upiId.trim() || m.upiId,
                    }
                  : m
              ),
            }))
          );
        }
        return next;
      });
      safeHaptic('light');
    },
    []
  );

  const resetDemoData = useCallback(async () => {
    const fresh = createSeedPots(profile.name, profile.upiId);
    setPots(fresh);
    try {
      await AsyncStorage.setItem(STORAGE_KEY_POTS, JSON.stringify(fresh));
    } catch {
      // Ignore storage error
    }
    safeHaptic('light');
    showToast('Demo pots reset to defaults.', 'info');
  }, [profile.name, profile.upiId, showToast]);

  const value = useMemo<MilkeContextValue>(
    () => ({
      pots,
      profile,
      isHydrated,
      payMyShare,
      simulateAllPaid,
      approvePotRelease,
      simulateDeadlinePass,
      remindMember,
      createPot,
      deletePot,
      joinByCode,
      updateProfile,
      resetDemoData,
      showToast,
    }),
    [
      pots,
      profile,
      isHydrated,
      payMyShare,
      simulateAllPaid,
      approvePotRelease,
      simulateDeadlinePass,
      remindMember,
      createPot,
      deletePot,
      joinByCode,
      updateProfile,
      resetDemoData,
      showToast,
    ]
  );

  const toastBg =
    toast?.tone === 'warning'
      ? Colors.orange600
      : toast?.tone === 'info'
        ? Colors.purple800
        : Colors.success;
  const toastIcon =
    toast?.tone === 'warning'
      ? 'alert-circle'
      : toast?.tone === 'info'
        ? 'sparkles'
        : 'checkmark-circle';

  return (
    <MilkeContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            {
              opacity: toastAnim,
              transform: [
                {
                  translateY: toastAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-20, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={[styles.toast, { backgroundColor: toastBg }]}>
            <Ionicons name={toastIcon} size={18} color="#FFFFFF" />
            <Text style={styles.toastText}>{toast.message}</Text>
          </View>
        </Animated.View>
      ) : null}
    </MilkeContext.Provider>
  );
}

export function useMilke() {
  const ctx = useContext(MilkeContext);
  if (!ctx) throw new Error('useMilke must be used inside MilkeProvider');
  return ctx;
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 42,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 9999,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: Radii.pill,
    ...Shadows.card,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});
