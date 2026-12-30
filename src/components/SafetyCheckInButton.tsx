import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { addCheckIn } from '../lib/storage';
import type { CheckIn } from '../lib/types';
import { haptic, palette, SuccessBurst } from './Premium';

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nextCheckInISO(from = new Date()): string {
  return new Date(from.getTime() + 12 * 60 * 60 * 1000).toISOString();
}

export function formatClock(iso?: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function findTodaySafe(checkIns: CheckIn[]): CheckIn | undefined {
  const today = todayISO();
  return checkIns.find((c) => c.date === today && c.status === 'safe');
}

/** Pulsing "I'm safe" control with a saved-timestamp success animation. */
export function SafetyCheckInButton({
  checkIns,
  onCheckedIn,
  reduced = false,
  compact = false,
}: {
  checkIns: CheckIn[];
  onCheckedIn: (next: CheckIn[]) => void;
  reduced?: boolean;
  compact?: boolean;
}) {
  const [justSaved, setJustSaved] = useState(false);
  const pulse = useSharedValue(0.35);
  const circleScale = useSharedValue(1);
  const todaySafe = findTodaySafe(checkIns);

  useEffect(() => {
    if (reduced || todaySafe) return;
     
    pulse.value = withRepeat(
      withSequence(withTiming(0.85, { duration: 1600 }), withTiming(0.3, { duration: 1600 })),
      -1,
      true
    );
  }, [pulse, reduced, todaySafe]);

  useEffect(() => {
    if (!justSaved || reduced) return;
     
    circleScale.value = withSequence(
      withSpring(0.88, { damping: 12, stiffness: 320 }),
      withSpring(1, { damping: 10, stiffness: 260 })
    );
    const timer = setTimeout(() => setJustSaved(false), 2200);
    return () => clearTimeout(timer);
  }, [justSaved, reduced, circleScale]);

  const halo = useAnimatedStyle(
    () => ({ opacity: pulse.value, transform: [{ scale: 1 + pulse.value * 0.12 }] }),
    []
  );
  const circle = useAnimatedStyle(() => ({ transform: [{ scale: circleScale.value }] }), []);

  const size = compact ? 72 : 88;

  const handlePress = async () => {
    const now = new Date();
    const next = await addCheckIn({
      date: todayISO(),
      time: now.toTimeString().slice(0, 5),
      status: 'safe',
      checkedInAt: now.toISOString(),
      nextCheckInAt: nextCheckInISO(now),
    });
    haptic('success');
    setJustSaved(true);
    onCheckedIn(next);
  };

  return (
    <View style={styles.wrap}>
      <View style={[styles.buttonWrap, { width: size + 30, height: size + 30 }]}>
        {!todaySafe && !reduced ? <Animated.View pointerEvents="none" style={[styles.halo, halo]} /> : null}
        <SuccessBurst visible={Boolean(todaySafe || justSaved)} reduced={reduced} />
        <Animated.View style={circle}>
          <Pressable
            disabled={Boolean(todaySafe)}
            onPress={handlePress}
            accessibilityLabel={todaySafe ? 'Checked in safe' : "I'm safe check-in"}
            style={[
              styles.circle,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: todaySafe ? '#34D399' : '#059669',
                borderColor: todaySafe ? '#A7F3D0' : '#34D399',
              },
            ]}
          >
            <Ionicons
              name={todaySafe ? 'checkmark' : 'shield-checkmark-outline'}
              size={compact ? 26 : 32}
              color={todaySafe ? '#052E21' : '#FFFFFF'}
            />
          </Pressable>
        </Animated.View>
      </View>

      {todaySafe ? (
        <View style={styles.successPill}>
          <Ionicons name="checkmark-circle" size={15} color={palette.good} />
          <Text style={styles.successPillText}>
            Confirmed safe at {formatClock(todaySafe.checkedInAt ?? `${todaySafe.date}T${todaySafe.time}:00`)}
          </Text>
        </View>
      ) : (
        <Text style={styles.caption}>Tap when you have water, cooling, and a way to reach someone.</Text>
      )}

      {todaySafe?.nextCheckInAt ? (
        <Text style={styles.nextText}>
          Next suggested check-in: {formatClock(todaySafe.nextCheckInAt)} · saved on this device only
        </Text>
      ) : (
        <Text style={styles.nextText}>A check-in is stored locally — no contact is notified automatically.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 8 },
  buttonWrap: { alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: 'rgba(16,185,129,0.3)',
  },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  caption: { fontSize: 12.5, color: palette.muted, textAlign: 'center', lineHeight: 18 },
  successPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(52,211,153,0.14)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  successPillText: { color: palette.good, fontSize: 12.5, fontWeight: '800' },
  nextText: { fontSize: 11, color: palette.muted, textAlign: 'center', lineHeight: 16 },
});
