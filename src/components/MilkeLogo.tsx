import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../theme/colors';

interface MilkeLogoProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  showTagline?: boolean;
}

const SIZES = {
  sm: { icon: 32, hindi: 17, eng: 11 },
  md: { icon: 40, hindi: 22, eng: 12 },
  lg: { icon: 52, hindi: 28, eng: 13 },
} as const;

/**
 * Uses the pre-rendered vector-exported PNG badge containing the Devanagari "म"
 * monogram so the brand mark renders crisply and identically on iOS, Android, and Web,
 * paired with live Devanagari "मिलके" + Latin "MILKE" wordmark.
 */
export function MilkeLogo({ size = 'md', inverted = false, showTagline = false }: MilkeLogoProps) {
  const s = SIZES[size];
  return (
    <View style={styles.row}>
      <Image
        source={require('../../assets/brand-mark.png')}
        style={{ width: s.icon, height: s.icon, borderRadius: s.icon * 0.24 }}
        resizeMode="contain"
        accessibilityLabel="Milke Hindi logo mark"
      />
      <View style={styles.wordWrap}>
        <View style={styles.topWord}>
          <Text
            style={[
              styles.hindi,
              { fontSize: s.hindi, color: inverted ? '#FFFFFF' : Colors.textPrimary },
            ]}
          >
            मिलके
          </Text>
          <View style={styles.dot} />
          <Text
            style={[
              styles.latin,
              { fontSize: s.eng, color: inverted ? Colors.gold : Colors.purple700 },
            ]}
          >
            MILKE
          </Text>
        </View>
        {showTagline ? (
          <Text style={[styles.tagline, { color: inverted ? Colors.purple200 : Colors.textMuted }]}>
            Pool together. Pay safely.
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordWrap: {
    justifyContent: 'center',
  },
  topWord: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  hindi: {
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.orange500,
    marginBottom: 2,
  },
  latin: {
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  tagline: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
});
