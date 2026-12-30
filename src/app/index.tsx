import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import {
  ActionCard,
  AnimatedNumber,
  AnimatedWeatherIcon,
  Entrance,
  GlassCard,
  GlowOrb,
  HeatWave,
  PremiumButton,
  RiskHero,
  RiskIndicatorCard,
  SectionHeading,
  SegmentedControl,
  WarningBanner,
  haptic,
  palette,
  riskAccent,
} from '../components/Premium';
import { findTodaySafe, formatClock, SafetyCheckInButton } from '../components/SafetyCheckInButton';
import { getCity } from '../data/cities';
import { fetchNearbyCoolingSpots, type SpotResult } from '../data/coolingSpots';
import { useReducedMotionPreference } from '../lib/motion';
import { assessEnvironment } from '../lib/risk';
import { useResponsiveLayout } from '../lib/responsive';
import { loadCheckIns, loadProfile } from '../lib/storage';
import type { CheckIn, Profile, WeatherSnapshot } from '../lib/types';
import {
  demoScenario,
  describeAqi,
  fetchLiveWeather,
  formatTemp,
  formatTimestamp,
  resolveCoordinates,
  type ScenarioKind,
} from '../lib/weather';

type Scenario = 'live' | ScenarioKind;

export default function HomeScreen() {
  const reduced = useReducedMotionPreference();
  const layout = useResponsiveLayout();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [liveWeather, setLiveWeather] = useState<WeatherSnapshot | null>(null);
  const [scenario, setScenario] = useState<Scenario>('live');
  const [loading, setLoading] = useState(true);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [doneActions, setDoneActions] = useState<number[]>([]);
  const [coolingPreview, setCoolingPreview] = useState<SpotResult | null>(null);

  const loadCoolingPreview = useCallback(async (cityId: string) => {
    try {
      const coords = await resolveCoordinates(cityId);
      const result = await fetchNearbyCoolingSpots(
        coords.latitude,
        coords.longitude,
        coords.label
      );
      setCoolingPreview(result);
    } catch {
      setCoolingPreview(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    const savedProfile = await loadProfile();
    setProfile(savedProfile);
    setCheckIns(await loadCheckIns());
    setLiveWeather(await fetchLiveWeather(savedProfile.cityId));
    await loadCoolingPreview(savedProfile.cityId);
    setScenario('live');
    setDoneActions([]);
    setLoading(false);
  }, [loadCoolingPreview]);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const progress = useSharedValue(0);
  useEffect(() => {
    const activeWeather =
      profile && liveWeather
        ? scenario === 'live'
          ? liveWeather
          : demoScenario(scenario, profile.cityId)
        : null;
    const total =
      profile && activeWeather ? assessEnvironment(profile, activeWeather).actions.length : 0;
     
    progress.value = withTiming(total ? doneActions.length / total : 0, {
      duration: reduced ? 0 : 400,
    });
  }, [doneActions.length, progress, profile, liveWeather, scenario, reduced]);
  const progressStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }), []);

  if (loading || !profile || !liveWeather) {
    return (
      <View style={styles.center}>
        <GlowOrb color="rgba(56,189,248,0.35)" size={220} x={-40} y={120} reduced={reduced} />
        <ActivityIndicator size="large" color={palette.accent} />
        <Text style={styles.loadingText}>Checking heat and air conditions…</Text>
      </View>
    );
  }

  const city = getCity(profile.cityId);
  const weather = scenario === 'live' ? liveWeather : demoScenario(scenario, profile.cityId);
  const assessment = assessEnvironment(profile, weather);
  const { heat, air, overall } = assessment;
  const accent = riskAccent(heat.level);
  const todaySafe = findTodaySafe(checkIns);
  const topSpots = (coolingPreview?.spots ?? []).slice(0, 2);

  const locationBadge = weather.isDemo
    ? 'DEMO DATA'
    : weather.locationSource === 'gps'
      ? 'LIVE · GPS'
      : `LIVE · ${city.name.toUpperCase()}`;

  return (
    <ScrollView contentContainerStyle={[styles.container, { padding: layout.padding, maxWidth: layout.contentMaxWidth }]} showsVerticalScrollIndicator={false}>
      <Entrance reduced={reduced}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>PERSONAL HEAT & AIR SAFETY</Text>
            <Text style={styles.title}>Stay safe{profile.name ? `, ${profile.name}` : ''}.</Text>
          </View>
          <View style={styles.cityPill}>
            <Ionicons name="location" size={12} color={palette.accent} />
            <Text style={styles.cityText} numberOfLines={1}>{city.name}</Text>
          </View>
        </View>
        <View style={styles.metaHeaderRow}>
          <Text style={styles.subtitle} numberOfLines={2}>
            Heat and air quality are scored separately — so unsafe air never hides behind a mild day.
          </Text>
        </View>
        <View style={styles.sourceRow}>
          <View style={[styles.sourceBadge, weather.isDemo && styles.sourceBadgeDemo]}>
            <Ionicons name={weather.isDemo ? 'flask-outline' : 'radio'} size={11} color={weather.isDemo ? palette.warm : palette.accent} />
            <Text style={[styles.sourceBadgeText, weather.isDemo && { color: palette.warm }]}>
              {locationBadge}
            </Text>
          </View>
          <Text style={styles.updatedText}>
            {weather.isDemo
              ? 'Simulation'
              : `Updated ${formatTimestamp(weather.observedAt ?? weather.fetchedAt)}`}
          </Text>
        </View>
      </Entrance>

      {assessment.alert ? (
        <WarningBanner
          title={scenario !== 'live' ? `SIMULATION · ${air.available && air.level !== 'Low' ? 'AIR QUALITY WARNING' : 'SAFETY ALERT'}` : air.available && air.level !== 'Low' ? 'AIR QUALITY WARNING' : 'SAFETY ALERT'}
          message={assessment.alert}
          level={overall.level}
          reduced={reduced}
        />
      ) : null}

      <Entrance key={scenario} delay={40} reduced={reduced}>
        <RiskHero
          level={heat.level}
          score={heat.score}
          eyebrow="PERSONAL HEAT RISK"
          caption={
            heat.available
              ? heat.level === 'Low'
                ? 'Your heat risk is low, but check the air-quality result below.'
                : 'Personal heat risk uses feels-like temperature, humidity, UV and your profile.'
              : 'Temperature data is unavailable — heat risk is not estimated.'
          }
          reduced={reduced}
          accessory={
            <View style={[styles.overallPill, { borderColor: `${riskAccent(overall.level)}66` }]}>
              <Ionicons name="shield-checkmark-outline" size={13} color={riskAccent(overall.level)} />
              <Text style={styles.overallPillLabel}>OVERALL SAFETY:</Text>
              <Text style={[styles.overallPillValue, { color: riskAccent(overall.level) }]}>
                {overall.level.toUpperCase()}
              </Text>
            </View>
          }
        />
      </Entrance>

      <Entrance delay={70} reduced={reduced}>
        <SegmentedControl<Scenario>
          value={scenario}
          onChange={(next) => {
            haptic();
            setScenario(next);
            setDoneActions([]);
          }}
          options={[
            { value: 'live', label: 'Live', icon: 'radio-outline' },
            { value: 'hot', label: 'Hot', icon: 'flame-outline' },
            { value: 'polluted', label: 'Poor air', icon: 'cloudy-outline' },
            { value: 'mild', label: 'Mild', icon: 'sunny-outline' },
          ]}
          reduced={reduced}
        />
      </Entrance>

      <GlassCard delay={100} reduced={reduced}>
        <SectionHeading
          icon="cloud-outline"
          title="Local conditions"
          accessory={
            <Pressable
              onPress={() => {
                haptic();
                setTempUnit((u) => (u === 'C' ? 'F' : 'C'));
              }}
              style={styles.unitPill}
            >
              <Text style={styles.unitText}>°{tempUnit}</Text>
            </Pressable>
          }
        />

        <View style={styles.tempHero}>
          <View style={{ flex: 1 }}>
            <View style={styles.tempRow}>
              <AnimatedNumber
                value={weather.temperatureC == null ? null : tempUnit === 'F' ? (weather.temperatureC * 9) / 5 + 32 : weather.temperatureC}
                suffix={`°${tempUnit}`}
                reduced={reduced}
                style={styles.bigTemp}
              />
              <HeatWave active={(weather.feelsLikeC ?? 0) >= 27} reduced={reduced} />
            </View>
            <Text style={styles.tempCaption}>
              Feels like{' '}
              <AnimatedNumber
                value={weather.feelsLikeC == null ? null : tempUnit === 'F' ? (weather.feelsLikeC * 9) / 5 + 32 : weather.feelsLikeC}
                suffix={`°${tempUnit}`}
                reduced={reduced}
                style={styles.feelsText}
              />
              {'  ·  '}
              {weather.condition}
            </Text>
          </View>
          <AnimatedWeatherIcon condition={weather.condition} size={46} reduced={reduced} />
        </View>

        <View style={styles.metricsRow}>
          <Metric icon="thermometer-outline" label="Feels like" value={formatTemp(weather.feelsLikeC, tempUnit)} accent={accent} />
          <Metric icon="water-outline" label="Humidity" value={weather.humidity == null ? '—' : `${Math.round(weather.humidity)}%`} accent={palette.accent} />
          <Metric icon="speedometer-outline" label="US AQI" value={weather.aqi == null ? '—' : `${Math.round(weather.aqi)}`} accent={weather.aqi == null ? palette.muted : air.available ? riskAccent(air.level) : palette.muted} />
          <Metric icon="sunny-outline" label="UV" value={weather.uvIndex == null ? '—' : `${Math.round(weather.uvIndex)}`} accent="#FBBF24" />
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.metaText}>
            Air: {describeAqi(weather.aqi)} · {weather.locationLabel}
          </Text>
          <Pressable onPress={refresh} style={styles.refreshLink}>
            <Ionicons name="refresh" size={13} color={palette.accent} />
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>
        <Text style={styles.sourceText}>
          {weather.isDemo
            ? 'Demo simulation — not a live measurement.'
            : `Live Open-Meteo weather & US AQI · observed ${formatTimestamp(weather.observedAt)} · fetched ${formatTimestamp(weather.fetchedAt)}`}
        </Text>
      </GlassCard>

      <GlassCard delay={140} reduced={reduced}>
        <SectionHeading icon="analytics-outline" title="Three separate safety signals" />
        <View style={styles.riskGrid}>
          <View style={[styles.riskGridItem, layout.isWide && styles.riskGridItemWide]}>
            <RiskIndicatorCard
              title="Personal heat risk"
              icon="thermometer-outline"
              assessment={heat}
              scoreSuffix="/100"
              delay={150}
              reduced={reduced}
            />
          </View>
          <View style={[styles.riskGridItem, layout.isWide && styles.riskGridItemWide]}>
            <RiskIndicatorCard
              title="Air-quality risk"
              icon="cloudy-outline"
              assessment={air}
              scoreSuffix="/100"
              delay={190}
              reduced={reduced}
            />
          </View>
          <View style={styles.riskGridItem}>
            <RiskIndicatorCard
              title="Overall environmental safety"
              icon="shield-checkmark-outline"
              assessment={overall}
              scoreSuffix="/100"
              delay={230}
              reduced={reduced}
            />
          </View>
        </View>
      </GlassCard>

      <GlassCard delay={180} reduced={reduced}>
        <SectionHeading icon="sparkles-outline" title="Why these levels" />
        <View style={styles.chipWrap}>
          {heat.factors.slice(0, 3).map((factor) => (
            <View key={`h-${factor}`} style={styles.reasonChip}>
              <View style={[styles.chipDot, { backgroundColor: riskAccent(heat.level) }]} />
              <Text style={styles.reasonText}>{factor}</Text>
            </View>
          ))}
          {air.factors.slice(0, 3).map((factor) => (
            <View key={`a-${factor}`} style={styles.reasonChip}>
              <View style={[styles.chipDot, { backgroundColor: riskAccent(air.level) }]} />
              <Text style={styles.reasonText}>{factor}</Text>
            </View>
          ))}
        </View>
        <Link href="/profile" asChild>
          <Pressable style={styles.inlineLink}>
            <Text style={styles.inlineLinkText}>Edit your risk profile →</Text>
          </Pressable>
        </Link>
      </GlassCard>

      <GlassCard delay={220} reduced={reduced}>
        <SectionHeading
          icon="checkmark-circle-outline"
          title="Your action plan"
          accessory={<Text style={styles.actionCount}>{doneActions.length}/{assessment.actions.length}</Text>}
        />
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, progressStyle]} />
        </View>
        <View style={styles.actionList}>
          {assessment.actions.map((action, index) => (
            <ActionCard
              key={action}
              text={action}
              done={doneActions.includes(index)}
              reduced={reduced}
              onToggle={() =>
                setDoneActions((prev) =>
                  prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
                )
              }
            />
          ))}
        </View>
      </GlassCard>

      <GlassCard delay={260} reduced={reduced}>
        <SectionHeading
          icon="people-outline"
          title="Safety check-in"
          accessory={
            <View style={[styles.statusPill, todaySafe && styles.statusPillSafe]}>
              <Text style={[styles.statusPillText, todaySafe && styles.statusPillTextSafe]}>
                {todaySafe ? 'SAFE ✓' : 'PENDING'}
              </Text>
            </View>
          }
        />
        {todaySafe ? (
          <Text style={styles.bodyText}>
            Last successful check-in: {formatClock(todaySafe.checkedInAt ?? `${todaySafe.date}T${todaySafe.time}:00`)} on {todaySafe.date}.
          </Text>
        ) : (
          <Text style={styles.bodyText}>
            No successful check-in recorded today. Confirm you have water, cooling, and a way to reach someone.
          </Text>
        )}
        <SafetyCheckInButton
          checkIns={checkIns}
          onCheckedIn={setCheckIns}
          reduced={reduced}
          compact
        />
        <View style={styles.buttonRow}>
          <View style={{ flex: 1 }}>
            <PremiumButton
              label={todaySafe ? "I'm safe ✓" : "I'm safe"}
              icon="shield-checkmark-outline"
              variant="success"
              disabled={Boolean(todaySafe)}
              reduced={reduced}
              onPress={async () => {
                const now = new Date();
                setCheckIns(
                  await (await import('../lib/storage')).addCheckIn({
                    date: now.toISOString().slice(0, 10),
                    time: now.toTimeString().slice(0, 5),
                    status: 'safe',
                    checkedInAt: now.toISOString(),
                    nextCheckInAt: new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString(),
                  })
                );
              }}
            />
          </View>
          <Link href="/checkin" asChild>
            <Pressable style={styles.linkButton}>
              <Ionicons name="chatbox-ellipses-outline" size={16} color={palette.warm} />
              <Text style={styles.linkButtonText}>Contact</Text>
            </Pressable>
          </Link>
        </View>
      </GlassCard>

      <GlassCard delay={300} reduced={reduced}>
        <SectionHeading
          icon="locate-outline"
          title="Cooling near you"
          accessory={
            <Link href="/cooling" asChild>
              <Pressable style={styles.refreshLink}>
                <Text style={styles.refreshText}>See all →</Text>
              </Pressable>
            </Link>
          }
        />
        {topSpots.length > 0 ? (
          <View style={styles.previewList}>
            {topSpots.map((spot) => (
              <View key={spot.id} style={styles.previewRow}>
                <View style={styles.spotIcon}>
                  <Ionicons
                    name={spot.type === 'Shaded park' ? 'leaf-outline' : spot.type === 'Library' ? 'library-outline' : 'business-outline'}
                    size={16}
                    color={palette.accent}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.previewName} numberOfLines={1}>{spot.name}</Text>
                  <Text style={styles.previewSub} numberOfLines={1}>
                    {spot.type} · {spot.hours}
                  </Text>
                </View>
                {spot.distanceKm > 0 ? (
                  <Text style={styles.previewDistance}>{spot.distanceKm.toFixed(1)} km</Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.bodyText}>Nearby cooling places are loading or unavailable.</Text>
        )}
        <Text style={styles.sourceText}>
          {coolingPreview?.source === 'OpenStreetMap'
            ? 'Live places from OpenStreetMap · map data © OSM contributors'
            : 'Offline fallback: opens nearby Maps searches'}
        </Text>
      </GlassCard>

      <Link href="/cooling" asChild>
        <Pressable style={styles.coolingBanner}>
          <LinearGradient colors={['#0C4A6E', '#0F766E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.coolingBannerInner}>
            <GlowOrb color="rgba(56,189,248,0.35)" size={140} x={210} y={-60} reduced={reduced} />
            <View style={{ flex: 1 }}>
              <Text style={styles.coolingTitle}>Open cooling radar</Text>
              <Text style={styles.coolingSub}>Interactive map of real public spaces · worldwide</Text>
            </View>
            <View style={styles.coolingArrow}>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </View>
          </LinearGradient>
        </Pressable>
      </Link>

      <Text style={styles.disclaimer}>
        General safety information only — not medical advice. Heat thresholds follow public heat-health
        guidance; air quality uses US EPA AQI bands. In an emergency, call your local emergency number.
        Sources: Open-Meteo, OpenStreetMap, Health Canada / WHO.
      </Text>
    </ScrollView>
  );
}

function Metric({
  icon,
  label,
  value,
  accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <View style={styles.metric}>
      <Ionicons name={icon} size={16} color={accent} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 44, gap: 15, alignSelf: 'center', width: '100%' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: palette.bg },
  loadingText: { color: palette.muted, fontSize: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, color: palette.accent },
  title: { fontSize: 27, fontWeight: '900', color: palette.ink, marginTop: 4, letterSpacing: -0.6 },
  metaHeaderRow: { marginTop: 4 },
  subtitle: { fontSize: 12.5, color: palette.muted, lineHeight: 18 },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 9 },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.25)',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  sourceBadgeDemo: { backgroundColor: 'rgba(251,146,60,0.12)', borderColor: 'rgba(251,146,60,0.3)' },
  sourceBadgeText: { fontSize: 9.5, fontWeight: '900', letterSpacing: 0.6, color: palette.accent },
  updatedText: { fontSize: 11, color: palette.muted, fontWeight: '600' },
  cityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.25)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    maxWidth: 130,
  },
  cityText: { fontSize: 11, fontWeight: '700', color: palette.accent },
  overallPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(9,15,29,0.45)',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  overallPillLabel: { fontSize: 9.5, fontWeight: '800', letterSpacing: 0.6, color: 'rgba(255,255,255,0.85)' },
  overallPillValue: { fontSize: 10.5, fontWeight: '900', letterSpacing: 0.5 },
  unitPill: { backgroundColor: 'rgba(56,189,248,0.12)', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 5 },
  unitText: { fontSize: 12, fontWeight: '800', color: palette.accent },
  tempHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(56,189,248,0.06)',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.14)',
    overflow: 'hidden',
  },
  tempRow: { position: 'relative', flexDirection: 'row', alignItems: 'center' },
  bigTemp: { fontSize: 46, fontWeight: '900', color: palette.ink, letterSpacing: -1.5 },
  feelsText: { color: palette.ink, fontWeight: '900' },
  tempCaption: { fontSize: 12.5, color: palette.muted, marginTop: 2 },
  metricsRow: { flexDirection: 'row', gap: 8 },
  metric: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: palette.border,
  },
  metricValue: { fontSize: 14, fontWeight: '900', color: palette.ink },
  metricLabel: { fontSize: 9.5, color: palette.muted, fontWeight: '600' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  metaText: { fontSize: 11.5, color: palette.ink, fontWeight: '600', flex: 1 },
  refreshLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  refreshText: { fontSize: 12, fontWeight: '700', color: palette.accent },
  sourceText: { fontSize: 10.5, color: palette.muted, lineHeight: 15 },
  riskGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  riskGridItem: { width: '100%' },
  riskGridItemWide: { width: '48.5%', flexGrow: 1 },
  chipWrap: { gap: 8 },
  reasonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 11,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  chipDot: { width: 6, height: 6, borderRadius: 3 },
  reasonText: { fontSize: 12.5, color: palette.ink, flex: 1, lineHeight: 18 },
  inlineLink: { alignSelf: 'flex-start', marginTop: 2 },
  inlineLinkText: { fontSize: 13, fontWeight: '700', color: palette.accent },
  actionCount: { marginLeft: 'auto', color: palette.muted, fontSize: 12, fontWeight: '700' },
  progressTrack: { height: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  progressFill: { height: 5, borderRadius: 999, backgroundColor: palette.good },
  actionList: { gap: 8 },
  statusPill: { backgroundColor: 'rgba(251,146,60,0.14)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  statusPillSafe: { backgroundColor: 'rgba(52,211,153,0.16)' },
  statusPillText: { fontSize: 10, fontWeight: '900', letterSpacing: 0.8, color: palette.warm },
  statusPillTextSafe: { color: palette.good },
  bodyText: { fontSize: 13, color: palette.muted, lineHeight: 19 },
  buttonRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(251,146,60,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251,146,60,0.3)',
  },
  linkButtonText: { color: palette.warm, fontWeight: '800', fontSize: 13 },
  previewList: { gap: 8 },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: palette.border,
  },
  spotIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(56,189,248,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: { fontSize: 13, fontWeight: '700', color: palette.ink },
  previewSub: { fontSize: 11, color: palette.muted, marginTop: 2 },
  previewDistance: { fontSize: 11.5, fontWeight: '800', color: palette.accent },
  coolingBanner: { borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: palette.border },
  coolingBannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    gap: 12,
    overflow: 'hidden',
  },
  coolingTitle: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  coolingSub: { fontSize: 11.5, color: 'rgba(255,255,255,0.82)', marginTop: 3 },
  coolingArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimer: { fontSize: 10.5, color: palette.muted, lineHeight: 16, textAlign: 'center' },
});
