import React, { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useMilke } from '../context/MilkeContext';
import { getInitials } from '../utils/potEngine';
import { MilkeLogo } from '../components/MilkeLogo';
import { Colors, Gradients, Radii, Shadows } from '../theme/colors';

export function ProfileScreen() {
  const { profile, pots, updateProfile, resetDemoData, showToast } = useMilke();
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [upiInput, setUpiInput] = useState(profile.upiId);
  const [phoneInput, setPhoneInput] = useState(profile.phone);

  const saveProfile = () => {
    if (nameInput.trim().length < 2) {
      showToast('Name must be at least 2 characters.', 'warning');
      return;
    }
    if (!upiInput.includes('@')) {
      showToast('Enter a valid UPI ID (e.g. name@okaxis).', 'warning');
      return;
    }
    updateProfile({
      name: nameInput.trim(),
      upiId: upiInput.trim(),
      phone: phoneInput.trim(),
    });
    setEditing(false);
    showToast('Profile saved!', 'success');
  };

  const handleReset = () => {
    if (Platform.OS === 'web') {
      resetDemoData();
      return;
    }
    Alert.alert(
      'Reset demo data?',
      'This restores the sample Goa, Rent, TechFest, and Biryani pots.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: () => resetDemoData() },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Profile & Settings</Text>

        <LinearGradient
          colors={[...Gradients.hero]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileCard}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(profile.name)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName}>{profile.name}</Text>
            <Text style={styles.profileSub}>{profile.upiId}</Text>
            <Text style={styles.profilePhone}>{profile.phone}</Text>
          </View>
          <Pressable
            onPress={() => {
              setNameInput(profile.name);
              setUpiInput(profile.upiId);
              setPhoneInput(profile.phone);
              setEditing((v) => !v);
            }}
            style={styles.editBtn}
          >
            <Ionicons name={editing ? 'close' : 'create-outline'} size={18} color="#FFFFFF" />
          </Pressable>
        </LinearGradient>

        {editing ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Edit Profile</Text>
            <Text style={styles.inputLabel}>Display name</Text>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              style={styles.input}
              placeholder="Your name"
              placeholderTextColor={Colors.textMuted}
            />
            <Text style={styles.inputLabel}>UPI ID</Text>
            <TextInput
              value={upiInput}
              onChangeText={setUpiInput}
              style={styles.input}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="name@okaxis"
              placeholderTextColor={Colors.textMuted}
            />
            <Text style={styles.inputLabel}>Phone</Text>
            <TextInput
              value={phoneInput}
              onChangeText={setPhoneInput}
              style={styles.input}
              keyboardType="phone-pad"
              placeholder="+91 ..."
              placeholderTextColor={Colors.textMuted}
            />
            <Pressable onPress={saveProfile} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Save changes</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Preferences */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Payment & Alerts</Text>

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Live UPI App Deep Links</Text>
              <Text style={styles.toggleSub}>
                Launch GPay / PhonePe / Paytm via `upi://pay` when paying shares on a real phone.
              </Text>
            </View>
            <Switch
              value={profile.liveUpiLinks}
              onValueChange={(v) => updateProfile({ liveUpiLinks: v })}
              trackColor={{ false: Colors.borderStrong, true: Colors.purple500 }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Auto-Reminders</Text>
              <Text style={styles.toggleSub}>
                Suggest polite nudges 24 hours before a pot deadline expires.
              </Text>
            </View>
            <Switch
              value={profile.autoReminders}
              onValueChange={(v) => updateProfile({ autoReminders: v })}
              trackColor={{ false: Colors.borderStrong, true: Colors.purple500 }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleTitle}>Approval Alerts</Text>
              <Text style={styles.toggleSub}>
                Notify when a pot hits 100% and needs your approval to release funds.
              </Text>
            </View>
            <Switch
              value={profile.approvalAlerts}
              onValueChange={(v) => updateProfile({ approvalAlerts: v })}
              trackColor={{ false: Colors.borderStrong, true: Colors.purple500 }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* RBI Regulatory Note */}
        <View style={styles.complianceCard}>
          <View style={styles.complianceHeader}>
            <Ionicons name="shield-checkmark" size={20} color={Colors.orange600} />
            <Text style={styles.complianceTitle}>RBI Compliance & Real-Money Launch</Text>
          </View>
          <Text style={styles.complianceText}>
            This app currently runs in safe local prototype mode — no third-party funds are held.
            In India, holding pooled user money is regulated by the RBI. Before launching real-money
            pots on the Play Store or App Store, integrate an RBI-licensed partner (such as
            Razorpay Route/Escrow or Cashfree Escrow/Nodal Accounts) for KYC, custody, automated
            payouts, and deadline refunds.
          </Text>
        </View>

        {/* Brand & Store Metadata */}
        <View style={styles.card}>
          <MilkeLogo size="md" showTagline />
          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Package / Bundle ID</Text>
              <Text style={styles.metaValue}>com.milke.app</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Version</Text>
              <Text style={styles.metaValue}>1.0.0 (Build 1)</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Stored pots</Text>
              <Text style={styles.metaValue}>{pots.length} locally saved</Text>
            </View>
          </View>

          <Pressable onPress={handleReset} style={styles.resetBtn}>
            <Ionicons name="refresh" size={16} color={Colors.danger} />
            <Text style={styles.resetText}>Reset Demo Pots</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 38,
    gap: 14,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  profileCard: {
    borderRadius: Radii.xl,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    ...Shadows.hero,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.orange500,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  profileName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  profileSub: {
    color: Colors.gold,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  profilePhone: {
    color: Colors.purple200,
    fontSize: 12,
    marginTop: 1,
  },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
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
  cardTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: -6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
    fontWeight: '600',
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },
  saveBtn: {
    backgroundColor: Colors.purple700,
    paddingVertical: 12,
    borderRadius: Radii.sm,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '800',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  toggleSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceMuted,
  },
  complianceCard: {
    backgroundColor: Colors.orange50,
    borderRadius: Radii.lg,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.orange300,
    gap: 8,
  },
  complianceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  complianceTitle: {
    fontSize: 14.5,
    fontWeight: '900',
    color: Colors.orange700,
  },
  complianceText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: Colors.textSecondary,
  },
  metaList: {
    gap: 7,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceMuted,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaLabel: {
    fontSize: 12.5,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 12.5,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: Radii.sm,
    backgroundColor: Colors.dangerBg,
    borderWidth: 1,
    borderColor: Colors.dangerBorder,
    marginTop: 4,
  },
  resetText: {
    color: Colors.danger,
    fontSize: 13.5,
    fontWeight: '800',
  },
});
