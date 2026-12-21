import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Gradients, Radii } from '../theme/colors';

interface JoinPotModalProps {
  visible: boolean;
  onClose: () => void;
  onJoin: (code: string) => { ok: boolean; error?: string };
}

export function JoinPotModal({ visible, onClose, onJoin }: JoinPotModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    const res = onJoin(code);
    if (!res.ok) {
      setError(res.error ?? 'Could not join pot.');
      return;
    }
    setCode('');
    setError(null);
    onClose();
  };

  const handleQuickFill = () => {
    setCode('MILKE-WEDD5');
    setError(null);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="link" size={20} color={Colors.purple700} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Join a Pot</Text>
              <Text style={styles.subtitle}>Paste an invite link or Milke code</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={22} color={Colors.textMuted} />
            </Pressable>
          </View>

          <TextInput
            value={code}
            onChangeText={(t) => {
              setCode(t);
              if (error) setError(null);
            }}
            placeholder="e.g. MILKE-WEDD5 or milke://join/..."
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            style={[styles.input, error ? styles.inputError : null]}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable onPress={handleQuickFill} style={styles.samplePill}>
            <Ionicons name="sparkles" size={14} color={Colors.orange600} />
            <Text style={styles.sampleText}>Try sample invite: MILKE-WEDD5</Text>
          </Pressable>

          <Pressable onPress={handleSubmit} style={styles.joinBtnWrap}>
            <LinearGradient
              colors={[...Gradients.heroAlt]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.joinBtn}
            >
              <Text style={styles.joinBtnText}>Join Shared Pot</Text>
              <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 14, 48, 0.56)',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: 20,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Colors.purple100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  input: {
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
  },
  inputError: {
    borderColor: Colors.danger,
    backgroundColor: Colors.dangerBg,
  },
  errorText: {
    fontSize: 12.5,
    color: Colors.danger,
    fontWeight: '600',
  },
  samplePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.orange50,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Colors.orange300,
  },
  sampleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.orange700,
  },
  joinBtnWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
  },
  joinBtn: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '800',
  },
});
