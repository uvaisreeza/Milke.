import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Pot, UpiProviderId } from '../types/pot';
import { buildUpiPaymentUrl, formatINR, UPI_PROVIDERS } from '../utils/potEngine';
import { Colors, Gradients, Radii, Shadows } from '../theme/colors';

interface UpiPaymentSheetProps {
  visible: boolean;
  pot: Pot;
  amount: number;
  liveUpiLinks: boolean;
  onClose: () => void;
  onConfirmPayment: (provider: UpiProviderId) => void;
  onInfo: (msg: string) => void;
}

export function UpiPaymentSheet({
  visible,
  pot,
  amount,
  liveUpiLinks,
  onClose,
  onConfirmPayment,
  onInfo,
}: UpiPaymentSheetProps) {
  const [selected, setSelected] = useState<UpiProviderId>('gpay');
  const [submitting, setSubmitting] = useState(false);

  const selectedMeta = UPI_PROVIDERS.find((p) => p.id === selected)!;

  const handlePay = async () => {
    setSubmitting(true);
    try {
      if (liveUpiLinks) {
        const upiUrl = buildUpiPaymentUrl({
          payeeUpiId: pot.vendorUpiId,
          payeeName: `Milke - ${pot.title}`,
          amount,
          note: `Milke pot share (${pot.inviteCode})`,
          provider: selected,
        });
        const supported = await Linking.canOpenURL(upiUrl);
        if (supported) {
          await Linking.openURL(upiUrl);
        } else {
          onInfo(`${selectedMeta.shortName} not installed — simulating lock-in.`);
        }
      }
      setTimeout(() => {
        setSubmitting(false);
        onConfirmPayment(selected);
        onClose();
      }, 320);
    } catch {
      setSubmitting(false);
      onConfirmPayment(selected);
      onClose();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View>
              <Text style={styles.sheetTitle}>Pay with UPI</Text>
              <Text style={styles.sheetSub}>Lock your share inside {pot.title}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <LinearGradient
            colors={[...Gradients.hero]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.amountBanner}
          >
            <View>
              <Text style={styles.amountBannerLabel}>Your locked share</Text>
              <Text style={styles.amountBannerValue}>{formatINR(amount)}</Text>
            </View>
            <View style={styles.lockPill}>
              <Ionicons name="lock-closed" size={13} color={Colors.gold} />
              <Text style={styles.lockPillText}>Conditional Escrow</Text>
            </View>
          </LinearGradient>

          <Text style={styles.sectionLabel}>Choose UPI app</Text>
          <View style={styles.providerGrid}>
            {UPI_PROVIDERS.map((provider) => {
              const isSelected = provider.id === selected;
              return (
                <Pressable
                  key={provider.id}
                  onPress={() => setSelected(provider.id)}
                  style={[styles.providerCard, isSelected && styles.providerCardSelected]}
                >
                  <View style={[styles.providerBadge, { backgroundColor: provider.badgeBg }]}>
                    <Text style={[styles.providerInitial, { color: provider.color }]}>
                      {provider.shortName.slice(0, 1)}
                    </Text>
                  </View>
                  <View style={styles.providerText}>
                    <Text style={styles.providerName}>{provider.name}</Text>
                    <Text style={styles.providerHint}>{provider.handleHint}</Text>
                  </View>
                  <View
                    style={[
                      styles.radio,
                      isSelected && { borderColor: Colors.purple600, backgroundColor: Colors.purple600 },
                    ]}
                  >
                    {isSelected ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.noteBox}>
            <Ionicons name="shield-checkmark-outline" size={16} color={Colors.purple700} />
            <Text style={styles.noteText}>
              {liveUpiLinks
                ? 'Live UPI deep-link mode is ON. Launches the chosen UPI app if installed on your device.'
                : 'Demo Mode: No real money leaves your bank. Your share locks immediately with a simulated UPI reference ID.'}
            </Text>
          </View>

          <Pressable
            disabled={submitting}
            onPress={handlePay}
            style={({ pressed }) => [styles.ctaWrap, pressed && { opacity: 0.92 }]}
          >
            <LinearGradient
              colors={[...Gradients.orange]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.ctaButton}
            >
              <Ionicons name="lock-closed" size={18} color="#FFFFFF" />
              <Text style={styles.ctaText}>
                {submitting
                  ? 'Locking share...'
                  : `Lock ${formatINR(amount)} via ${selectedMeta.shortName}`}
              </Text>
            </LinearGradient>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 14, 48, 0.56)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    padding: 20,
    paddingBottom: 32,
    gap: 14,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.borderStrong,
    alignSelf: 'center',
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  sheetSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountBanner: {
    borderRadius: Radii.md,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountBannerLabel: {
    color: Colors.purple200,
    fontSize: 12,
    fontWeight: '600',
  },
  amountBannerValue: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 2,
  },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  lockPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  providerGrid: {
    gap: 9,
  },
  providerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  providerCardSelected: {
    borderColor: Colors.purple600,
    backgroundColor: Colors.purple50,
  },
  providerBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  providerInitial: {
    fontSize: 18,
    fontWeight: '900',
  },
  providerText: {
    flex: 1,
  },
  providerName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  providerHint: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 1,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Colors.purple50,
    borderRadius: Radii.sm,
    padding: 11,
    borderWidth: 1,
    borderColor: Colors.purple200,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: Colors.purple900,
    fontWeight: '500',
  },
  ctaWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    ...Shadows.orangeButton,
  },
  ctaButton: {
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
