import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Circle, G, Svg } from 'react-native-svg';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { CoolingSpot } from '../data/coolingSpots';
import { motionMs, useReducedMotionPreference } from '../lib/motion';
import type { RiskAssessment, RiskLevel } from '../lib/types';

export const palette = {
  bg: '#090F1D',
  surface: '#121B2E',
  surfaceLight: '#18243B',
  border: 'rgba(255,255,255,0.09)',
  ink: '#F4F7FC',
  muted: '#9AA9C0',
  accent: '#38BDF8',
  warm: '#FB923C',
  danger: '#F43F5E',
  good: '#34D399',
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function haptic(style: 'light' | 'medium' | 'success' = 'light') {
  try {
    if (style === 'success') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.impactAsync(
        style === 'medium'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
      );
    }
  } catch {
    // Haptics are optional.
  }
}

/** Staggered spring/fade entrance for cards and sections. */
export function Entrance({
  children,
  delay = 0,
  style,
  reduced = false,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  reduced?: boolean;
}) {
  const opacity = useSharedValue(reduced ? 1 : 0);
  const translateY = useSharedValue(reduced ? 0 : 18);

  useEffect(() => {
    if (reduced) {
       
      opacity.value = 1;
       
      translateY.value = 0;
      return;
    }
    const t = setTimeout(() => {
       
      opacity.value = withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) });
       
      translateY.value = withSpring(0, { damping: 18, stiffness: 140 });
    }, delay);
    return () => clearTimeout(t);
  }, [delay, opacity, translateY, reduced]);

  const animated = useAnimatedStyle(
    () => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }],
    }),
    []
  );

  return <Animated.View style={[animated, style]}>{children}</Animated.View>;
}

/** Breathing ambient glow used behind the hero card. */
export function GlowOrb({
  color,
  size = 180,
  x = 0,
  y = 0,
  reduced = false,
}: {
  color: string;
  size?: number;
  x?: number;
  y?: number;
  reduced?: boolean;
}) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    if (reduced) return;
     
    scale.value = withRepeat(
      withSequence(
        withTiming(1.18, { duration: 3800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.9, { duration: 3800, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
     
    opacity.value = withRepeat(
      withSequence(withTiming(0.5, { duration: 3800 }), withTiming(0.22, { duration: 3800 })),
      -1,
      true
    );
  }, [opacity, scale, reduced]);

  const animated = useAnimatedStyle(
    () => ({
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    }),
    []
  );

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          backgroundColor: color,
          left: x,
          top: y,
          borderRadius: size / 2,
        },
        animated,
      ]}
    />
  );
}

function riskGradient(level: RiskLevel): [string, string, string] {
  switch (level) {
    case 'Dangerous':
      return ['#7F1D1D', '#B91C1C', '#F43F5E'];
    case 'High':
      return ['#7C2D12', '#C2410C', '#FB923C'];
    case 'Moderate':
      return ['#78350F', '#B45309', '#FBBF24'];
    default:
      return ['#064E3B', '#047857', '#34D399'];
  }
}

/** Fall back to the OS / web reduced-motion preference when no prop is given. */
function useMotion(reduced?: boolean): boolean {
  const preferred = useReducedMotionPreference();
  return reduced ?? preferred;
}

export function riskAccent(level: RiskLevel): string {
  return level === 'Dangerous'
    ? palette.danger
    : level === 'High'
      ? palette.warm
      : level === 'Moderate'
        ? '#FBBF24'
        : palette.good;
}

/** Animated numerical counter that interpolates smoothly when conditions change. */
export function AnimatedNumber({
  value,
  decimals = 0,
  suffix = '',
  prefix = '',
  reduced = false,
  style,
}: {
  value: number | null;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  reduced?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const [display, setDisplay] = useState(value == null ? '—' : value.toFixed(decimals));
  const counter = useSharedValue(value ?? 0);

  useEffect(() => {
    if (value == null || reduced) {
       
      counter.value = value ?? 0;
      return;
    }
     
    counter.value = withTiming(value, { duration: 650, easing: Easing.out(Easing.cubic) });
  }, [value, decimals, reduced, counter]);

  useAnimatedReaction(
    () => Math.round(counter.value * 10 ** decimals) / 10 ** decimals,
    (current, previous) => {
      if (current !== previous) runOnJS(setDisplay)(current.toFixed(decimals));
    },
    []
  );

  const shown = value == null ? '—' : reduced ? value.toFixed(decimals) : display;

  return (
    <Text style={style} accessibilityLabel={`${prefix}${shown}${suffix}`}>
      {prefix}
      {shown}
      {suffix}
    </Text>
  );
}

/** Gently animated weather symbol; static when reduced motion is enabled. */
export function AnimatedWeatherIcon({
  condition,
  size = 44,
  color = palette.accent,
  reduced = false,
}: {
  condition: string;
  size?: number;
  color?: string;
  reduced?: boolean;
}) {
  const lower = condition.toLowerCase();
  const icon: keyof typeof Ionicons.glyphMap = lower.includes('thunder')
    ? 'flash-outline'
    : lower.includes('rain') || lower.includes('shower')
      ? 'rainy-outline'
      : lower.includes('snow')
        ? 'snow-outline'
        : lower.includes('hazy') || lower.includes('fog')
          ? 'cloudy-outline'
          : lower.includes('cloud')
            ? 'cloudy-outline'
            : lower.includes('hot')
              ? 'flame-outline'
              : 'sunny';

  const float = useSharedValue(0);
  const spin = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
     
    float.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 2100, easing: Easing.inOut(Easing.sin) }),
        withTiming(5, { duration: 2100, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    if (icon === 'sunny') {
       
      spin.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1, false);
    }
  }, [float, spin, icon, reduced]);

  const animated = useAnimatedStyle(
    () => ({
      transform: [{ translateY: float.value }, { rotate: `${spin.value}deg` }],
    }),
    []
  );

  return (
    <Animated.View style={[styles.weatherIcon, animated]}>
      <Ionicons name={icon} size={size} color={color} />
    </Animated.View>
  );
}

/** Subtle heat-wave animation shown only during warm/hot conditions. */
export function HeatWave({
  active,
  reduced = false,
  color = 'rgba(251,146,60,0.55)',
}: {
  active: boolean;
  reduced?: boolean;
  color?: string;
}) {
  const shift = useSharedValue(0);

  useEffect(() => {
    if (!active || reduced) return;
     
    shift.value = withRepeat(withTiming(24, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [active, reduced, shift]);

  const waveA = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }), []);
  const waveB = useAnimatedStyle(() => ({ transform: [{ translateX: -shift.value }] }), []);

  if (!active) return null;

  return (
    <View pointerEvents="none" style={styles.heatWaveWrap}>
      <Animated.View style={[styles.heatWaveLine, { backgroundColor: color }, waveA]} />
      <Animated.View
        style={[
          styles.heatWaveLine,
          styles.heatWaveLine2,
          { backgroundColor: color, opacity: 0.55 },
          waveB,
        ]}
      />
    </View>
  );
}

/** Pulsing warning banner for air-quality / high-priority environmental alerts. */
export function WarningBanner({
  title,
  message,
  reduced = false,
  level = 'High',
}: {
  title: string;
  message: string;
  reduced?: boolean;
  level?: RiskLevel;
}) {
  const pulse = useSharedValue(0.5);

  useEffect(() => {
    if (reduced) return;
     
    pulse.value = withRepeat(
      withSequence(withTiming(1, { duration: 1300 }), withTiming(0.45, { duration: 1300 })),
      -1,
      true
    );
  }, [pulse, reduced]);

  const iconStyle = useAnimatedStyle(() => ({ opacity: pulse.value }), []);
  const tint = level === 'Dangerous' ? palette.danger : palette.warm;

  return (
    <Entrance delay={20} reduced={reduced}>
      <View
        style={[
          styles.warningBanner,
          { borderColor: `${tint}66`, backgroundColor: `${tint}1A` },
        ]}
        accessibilityRole="alert"
      >
        <Animated.View style={iconStyle}>
          <Ionicons name="alert-circle" size={20} color={tint} />
        </Animated.View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.warningTitle, { color: tint }]}>{title}</Text>
          <Text style={styles.warningMessage}>{message}</Text>
        </View>
      </View>
    </Entrance>
  );
}

/** Animated circular risk gauge with glowing arc and spring score reveal. */
export function RiskGauge({
  score,
  level,
  reduced = false,
}: {
  score: number;
  level: RiskLevel;
  reduced?: boolean;
}) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const progress = useSharedValue(reduced ? score : 0);
  const scale = useSharedValue(reduced ? 1 : 0.86);

  useEffect(() => {
     
    progress.value = withTiming(Math.max(0, Math.min(score, 100)), {
      duration: motionMs(1000, reduced),
      easing: Easing.out(Easing.cubic),
    });
     
    scale.value = reduced ? 1 : withSpring(1, { damping: 14, stiffness: 140 });
  }, [progress, scale, score, reduced]);

  const arcProps = useAnimatedProps(
    () => ({
      strokeDashoffset: circumference * (1 - progress.value / 100),
    }),
    []
  );
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }), []);
  const accent = riskAccent(level);

  return (
    <Animated.View style={[styles.gaugeWrap, pop]}>
      <View style={styles.gaugeSvg}>
        <Svg width={140} height={140} viewBox="0 0 140 140">
          <Circle cx="70" cy="70" r={radius} stroke="rgba(255,255,255,0.15)" strokeWidth="11" fill="none" />
          <AnimatedCircle
            cx="70"
            cy="70"
            r={radius}
            stroke={accent}
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            animatedProps={arcProps}
          />
        </Svg>
      </View>
      <View style={styles.gaugeCenter}>
        <AnimatedNumber
          value={score}
          reduced={reduced}
          style={[styles.gaugeScore, { color: '#FFFFFF' }]}
        />
        <Text style={styles.gaugeSub}>/ 100</Text>
      </View>
    </Animated.View>
  );
}

export function RiskHero({
  level,
  score,
  caption,
  eyebrow = 'PERSONAL HEAT RISK',
  reduced = false,
  accessory,
}: {
  level: RiskLevel;
  score: number;
  caption: string;
  eyebrow?: string;
  reduced?: boolean;
  accessory?: React.ReactNode;
}) {
  const colors = riskGradient(level);

  return (
    <Entrance delay={40} reduced={reduced}>
      <View style={styles.heroShell}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <GlowOrb color="rgba(255,255,255,0.35)" size={200} x={-70} y={-80} reduced={reduced} />
          <GlowOrb color="rgba(255,255,255,0.18)" size={150} x={200} y={90} reduced={reduced} />
          <View style={styles.heroContent}>
            <View style={{ flex: 1 }}>
              <View style={styles.heroEyebrow}>
                <Ionicons name="pulse" size={14} color="rgba(255,255,255,0.9)" />
                <Text style={styles.heroEyebrowText}>{eyebrow}</Text>
              </View>
              <Text style={styles.heroLevel}>{level}</Text>
              <Text style={styles.heroCaption}>{caption}</Text>
              {accessory ? <View style={{ marginTop: 10 }}>{accessory}</View> : null}
            </View>
            <RiskGauge score={score} level={level} reduced={reduced} />
          </View>
          <View style={styles.heroFooter}>
            <Ionicons name="shield-checkmark" size={14} color="rgba(255,255,255,0.9)" />
            <Text style={styles.heroFooterText}>Personalized heat model · independent of AQI</Text>
          </View>
        </LinearGradient>
      </View>
    </Entrance>
  );
}

/** Independent risk indicator card (Heat / Air quality / Overall). */
export function RiskIndicatorCard({
  title,
  icon,
  assessment,
  scoreSuffix = '',
  reduced = false,
  delay = 0,
}: {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  assessment: RiskAssessment;
  scoreSuffix?: string;
  reduced?: boolean;
  delay?: number;
}) {
  const accent = assessment.available ? riskAccent(assessment.level) : palette.muted;
  const bar = useSharedValue(0);

  useEffect(() => {
     
    bar.value = withTiming(Math.max(0, Math.min(assessment.score, 100)), {
      duration: motionMs(800, reduced),
      easing: Easing.out(Easing.cubic),
    });
  }, [assessment.score, bar, reduced]);

  const barStyle = useAnimatedStyle(() => ({ width: `${bar.value}%` }), []);

  return (
    <Entrance delay={delay} reduced={reduced}>
      <View style={styles.riskCard}>
        <View style={styles.riskCardTop}>
          <View style={styles.riskCardTitleWrap}>
            <View style={[styles.riskCardIcon, { backgroundColor: `${accent}22` }]}>
              <Ionicons name={icon} size={16} color={accent} />
            </View>
            <Text style={styles.riskCardTitle}>{title}</Text>
          </View>
          <View style={[styles.levelPill, { backgroundColor: `${accent}26`, borderColor: `${accent}55` }]}>
            <Text style={[styles.levelPillText, { color: accent }]}>
              {assessment.available ? assessment.level : 'No data'}
            </Text>
          </View>
        </View>

        <View style={styles.riskCardMeterRow}>
          <AnimatedNumber
            value={assessment.available ? assessment.score : null}
            suffix={scoreSuffix}
            reduced={reduced}
            style={[styles.riskCardScore, { color: accent }]}
          />
          <View style={styles.riskBarTrack}>
            <Animated.View style={[styles.riskBarFill, { backgroundColor: accent }, barStyle]} />
          </View>
        </View>

        <Text style={styles.riskCardSummary}>{assessment.summary}</Text>
        <Text style={styles.riskCardExplanation}>{assessment.explanation}</Text>
      </View>
    </Entrance>
  );
}

/** Glassy card with smooth entrance. */
export function GlassCard({
  children,
  delay = 0,
  style,
  reduced,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  reduced?: boolean;
}) {
  const r = useMotion(reduced);
  return (
    <Entrance delay={delay} reduced={r}>
      <View style={[styles.card, style]}>{children}</View>
    </Entrance>
  );
}

export function SectionHeading({
  icon,
  title,
  accessory,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  accessory?: React.ReactNode;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionIcon}>
        <Ionicons name={icon} size={16} color={palette.accent} />
      </View>
      <Text style={styles.sectionTitle}>{title}</Text>
      {accessory ? <View style={{ marginLeft: 'auto' }}>{accessory}</View> : null}
    </View>
  );
}

/** Spring-press button with haptics and gradient fill for primary variant. */
export function PremiumButton({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled,
  reduced,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success';
  disabled?: boolean;
  reduced?: boolean;
}) {
  const r = useMotion(reduced);
  const [pressed, setPressed] = useState(false);
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }), []);

  useEffect(() => {
    // Reanimated shared values are intentionally mutable animation handles.
    // eslint-disable-next-line react-hooks/immutability
    scale.value = r
      ? 1
      : withSpring(pressed ? 0.96 : 1, { damping: 14, stiffness: 280 });
  }, [pressed, scale, r]);

  const bg: [string, string] =
    variant === 'primary'
      ? ['#0EA5E9', '#2563EB']
      : variant === 'danger'
        ? ['#F97316', '#E11D48']
        : variant === 'success'
          ? ['#10B981', '#059669']
          : ['#1E2B44', '#1A253C'];

  return (
    <Animated.View style={animated}>
      <Pressable
        disabled={disabled}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onPress={() => {
          haptic('medium');
          onPress();
        }}
        style={({ pressed }) => [pressed && { opacity: 0.9 }, disabled && { opacity: 0.45 }]}
      >
        <LinearGradient colors={bg} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.button}>
          {icon ? <Ionicons name={icon} size={17} color="#FFFFFF" style={{ marginRight: 8 }} /> : null}
          <Text style={styles.buttonText}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

export function AnimatedToggle({
  value,
  onValueChange,
  reduced,
}: {
  value: boolean;
  onValueChange: (next: boolean) => void;
  reduced?: boolean;
}) {
  const r = useMotion(reduced);
  const translate = useSharedValue(value ? 22 : 0);
  useEffect(() => {
     
    translate.value = r
      ? value
        ? 22
        : 0
      : withSpring(value ? 22 : 0, { damping: 15, stiffness: 260 });
  }, [translate, value, r]);
  const animated = useAnimatedStyle(
    () => ({
      transform: [{ translateX: translate.value }],
    }),
    []
  );

  return (
    <Pressable
      onPress={() => {
        haptic();
        onValueChange(!value);
      }}
      style={[styles.switch, { backgroundColor: value ? '#0EA5E9' : '#26344D' }]}
    >
      <Animated.View style={[styles.knob, animated]} />
    </Pressable>
  );
}

export function ToggleRow({
  icon,
  label,
  description,
  value,
  onValueChange,
  reduced,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (next: boolean) => void;
  reduced?: boolean;
}) {
  const r = useMotion(reduced);
  return (
    <Pressable
      onPress={() => {
        haptic();
        onValueChange(!value);
      }}
      style={styles.toggleRow}
    >
      <View style={styles.toggleIcon}>
        <Ionicons name={icon} size={16} color={value ? palette.accent : palette.muted} />
      </View>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {description ? <Text style={styles.toggleDesc}>{description}</Text> : null}
      </View>
      <AnimatedToggle value={value} onValueChange={onValueChange} reduced={r} />
    </Pressable>
  );
}

/** Animated sliding segmented control. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  reduced,
}: {
  options: { value: T; label: string; icon?: keyof typeof Ionicons.glyphMap }[];
  value: T;
  onChange: (next: T) => void;
  reduced?: boolean;
}) {
  const r = useMotion(reduced);
  const [width, setWidth] = useState(320);
  const activeIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const slide = useSharedValue(0);
  const segWidth = width / options.length;

  useEffect(() => {
     
    slide.value = r
      ? activeIndex * segWidth
      : withSpring(activeIndex * segWidth, { damping: 18, stiffness: 180 });
  }, [activeIndex, segWidth, slide, r]);

  const animated = useAnimatedStyle(
    () => ({
      transform: [{ translateX: slide.value }],
    }),
    []
  );

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View style={styles.segmentWrap} onLayout={onLayout}>
      <Animated.View
        style={[
          styles.segmentHighlight,
          { width: segWidth - 6 },
          animated,
        ]}
      />
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              haptic();
              onChange(option.value);
            }}
            style={[styles.segmentItem, { width: segWidth }]}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={14}
                color={active ? '#FFFFFF' : palette.muted}
                style={{ marginRight: 4 }}
              />
            ) : null}
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Interactive animated action card with spring checkbox pop. */
export function ActionCard({
  text,
  done,
  onToggle,
  reduced,
}: {
  text: string;
  done: boolean;
  onToggle: () => void;
  reduced?: boolean;
}) {
  const r = useMotion(reduced);
  const [pressed, setPressed] = useState(false);
  const scale = useSharedValue(1);
  const checkScale = useSharedValue(done ? 1 : 0.3);

  useEffect(() => {
     
    scale.value = r ? 1 : withSpring(pressed ? 0.985 : 1, { damping: 16, stiffness: 320 });
  }, [pressed, scale, r]);

  useEffect(() => {
     
    checkScale.value = r
      ? done
        ? 1
        : 0.3
      : withSpring(done ? 1 : 0.3, { damping: 11, stiffness: 340 });
  }, [done, checkScale, r]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }), []);
  const checkStyle = useAnimatedStyle(
    () => ({ transform: [{ scale: checkScale.value }], opacity: checkScale.value }),
    []
  );

  return (
    <Animated.View style={cardStyle}>
      <Pressable
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onPress={() => {
          haptic(done ? 'light' : 'medium');
          onToggle();
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        style={[styles.actionCard, done && styles.actionCardDone]}
      >
        <Animated.View
          style={[
            styles.checkBox,
            done && { backgroundColor: palette.good, borderColor: palette.good },
            checkStyle,
          ]}
        >
          {done ? <Ionicons name="checkmark" size={14} color="#062018" /> : null}
        </Animated.View>
        <Text style={[styles.actionCardText, done && styles.actionCardTextDone]}>{text}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** Expanding green success ring + checkmark pop after a check-in is saved. */
export function SuccessBurst({ visible, reduced = false }: { visible: boolean; reduced?: boolean }) {
  const ring = useSharedValue(0);
  const pop = useSharedValue(0.6);

  useEffect(() => {
    if (!visible) return;
    if (reduced) {
       
      ring.value = 1;
       
      pop.value = 1;
      return;
    }
     
    ring.value = 0;
     
    ring.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
     
    pop.value = withSpring(1, { damping: 10, stiffness: 260 });
  }, [visible, reduced, ring, pop]);

  const ringStyle = useAnimatedStyle(
    () => ({
      opacity: 1 - ring.value,
      transform: [{ scale: 1 + ring.value * 0.7 }],
    }),
    []
  );
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }), []);

  if (!visible) return null;

  return (
    <View pointerEvents="none" style={styles.successWrap}>
      <Animated.View style={[styles.successRing, ringStyle]} />
      <Animated.View style={popStyle}>
        <Ionicons name="checkmark-circle" size={28} color={palette.good} />
      </Animated.View>
    </View>
  );
}

/** Animated mini radar map plotting real OSM spots relative to the user — works worldwide. */
export function CoolRadarMap({
  spots,
  selectedId,
  onSelect,
  size = 300,
  reduced,
}: {
  spots: CoolingSpot[];
  selectedId?: string;
  onSelect: (spot: CoolingSpot) => void;
  size?: number;
  reduced?: boolean;
}) {
  const r = useMotion(reduced);
  const pulse = useSharedValue(0.4);
  useEffect(() => {
    if (r) return;
     
    pulse.value = withRepeat(
      withSequence(withTiming(0.9, { duration: 1500 }), withTiming(0.25, { duration: 1500 })),
      -1,
      true
    );
  }, [pulse, r]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: pulse.value }), []);

  const center = 150;
  const maxRadius = 132;
  const maxKm = 6;
  const plotted = spots.map((spot) => {
    const dist = spot.distanceKm > 0 ? spot.distanceKm : 1.2;
    const r = Math.min(maxRadius, (dist / maxKm) * maxRadius);
    const angle = ((spot.bearing - 90) * Math.PI) / 180;
    return {
      spot,
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
      active: spot.id === selectedId,
    };
  });
  const scaleFactor = size / 300;

  return (
    <View style={[styles.radarShell, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 300 300">
        {[44, 88, 132].map((r) => (
          <Circle key={r} cx={center} cy={center} r={r} stroke="rgba(56,189,248,0.16)" strokeWidth="1" fill="none" />
        ))}
        <Circle cx={center} cy={center} r={maxRadius} stroke="rgba(56,189,248,0.3)" strokeWidth="1" strokeDasharray="4 6" fill="none" />
        {plotted.map(({ spot, x, y, active }) => (
          <G key={spot.id}>
            <Circle cx={x} cy={y} r={active ? 11 : 8} fill={active ? '#38BDF8' : '#1E3A5F'} stroke="#38BDF8" strokeWidth="1.5" />
            <Circle cx={x} cy={y} r={3} fill="#FFFFFF" />
          </G>
        ))}
      </Svg>
      {plotted.map(({ spot, x, y }) => (
        <Pressable
          key={`tap-${spot.id}`}
          onPress={() => onSelect(spot)}
          accessibilityLabel={`Select ${spot.name}`}
          style={[
            styles.radarHit,
            {
              left: x * scaleFactor - 14,
              top: y * scaleFactor - 14,
            },
          ]}
        />
      ))}
      <Animated.View pointerEvents="none" style={[styles.userHalo, pulseStyle]} />
      <View style={styles.userDot} pointerEvents="none">
        <Ionicons name="locate" size={13} color="#FFFFFF" />
      </View>
      <View style={styles.radarLegend}>
        <Ionicons name="information-circle-outline" size={12} color={palette.muted} />
        <Text style={styles.radarLegendText}>Tap a blue dot to select a spot · 6 km radius</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  orb: { position: 'absolute' },
  heroShell: { borderRadius: 26, overflow: 'hidden' },
  hero: {
    borderRadius: 26,
    padding: 20,
    minHeight: 210,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  heroContent: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroEyebrowText: { fontSize: 10, fontWeight: '800', letterSpacing: 1.4, color: 'rgba(255,255,255,0.88)' },
  heroLevel: { fontSize: 34, fontWeight: '900', color: '#FFFFFF', marginTop: 8, letterSpacing: -0.5 },
  heroCaption: { fontSize: 13, color: 'rgba(255,255,255,0.9)', lineHeight: 19, marginTop: 6, maxWidth: 200 },
  heroFooter: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  heroFooterText: { fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  gaugeWrap: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center' },
  gaugeSvg: { transform: [{ rotate: '-90deg' }] },
  gaugeCenter: { position: 'absolute', alignItems: 'center' },
  gaugeScore: { fontSize: 34, fontWeight: '900' },
  gaugeSub: { fontSize: 10, color: 'rgba(255,255,255,0.8)', fontWeight: '700' },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
  },
  warningTitle: { fontSize: 13.5, fontWeight: '900', letterSpacing: 0.2 },
  warningMessage: { fontSize: 12.5, color: palette.ink, lineHeight: 18, marginTop: 3 },
  weatherIcon: { alignItems: 'center', justifyContent: 'center' },
  heatWaveWrap: {
    position: 'absolute',
    right: 12,
    top: 16,
    width: 90,
    height: 26,
    overflow: 'hidden',
    opacity: 0.65,
  },
  heatWaveLine: { height: 2.5, width: 74, borderRadius: 2, marginTop: 6 },
  heatWaveLine2: { width: 62, marginLeft: 18 },
  riskCard: {
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 8,
  },
  riskCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  riskCardTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  riskCardIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  riskCardTitle: { fontSize: 13.5, fontWeight: '800', color: palette.ink, flexShrink: 1 },
  levelPill: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
  },
  levelPillText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  riskCardMeterRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  riskCardScore: { fontSize: 18, fontWeight: '900', minWidth: 34 },
  riskBarTrack: { flex: 1, height: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  riskBarFill: { height: 5, borderRadius: 999 },
  riskCardSummary: { fontSize: 12.5, fontWeight: '800', color: palette.ink },
  riskCardExplanation: { fontSize: 11.5, color: palette.muted, lineHeight: 17 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border,
    gap: 14,
  },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(56,189,248,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: palette.ink, letterSpacing: -0.2 },
  button: {
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
  },
  buttonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  switch: { width: 48, height: 28, borderRadius: 999, justifyContent: 'center', paddingHorizontal: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: palette.border },
  toggleIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  toggleLabel: { fontSize: 14, fontWeight: '700', color: palette.ink },
  toggleDesc: { fontSize: 11, color: palette.muted, marginTop: 2, lineHeight: 16 },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: '#0E1627',
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: palette.border,
    overflow: 'hidden',
  },
  segmentHighlight: {
    position: 'absolute',
    top: 3,
    left: 3,
    bottom: 3,
    borderRadius: 11,
    backgroundColor: '#1E3A5F',
  },
  segmentItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 9, zIndex: 1 },
  segmentText: { fontSize: 11.5, fontWeight: '700', color: palette.muted },
  segmentTextActive: { color: '#FFFFFF' },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderRadius: 13,
    paddingVertical: 11,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: palette.border,
  },
  actionCardDone: { opacity: 0.7, borderColor: 'rgba(52,211,153,0.25)' },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  actionCardText: { fontSize: 13, color: palette.ink, lineHeight: 19, flex: 1 },
  actionCardTextDone: { textDecorationLine: 'line-through', color: palette.muted },
  successWrap: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  successRing: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: palette.good,
  },
  radarShell: { alignItems: 'center', justifyContent: 'center', position: 'relative', alignSelf: 'center' },
  radarHit: { position: 'absolute', width: 28, height: 28, borderRadius: 14 },
  userHalo: { position: 'absolute', width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(56,189,248,0.35)' },
  userDot: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#0EA5E9',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarLegend: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  radarLegendText: { fontSize: 11, color: palette.muted },
});
