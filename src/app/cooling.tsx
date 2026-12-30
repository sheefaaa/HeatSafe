import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CoolRadarMap,
  GlassCard,
  PremiumButton,
  SectionHeading,
  haptic,
  palette,
} from '../components/Premium';
import {
  fetchNearbyCoolingSpots,
  openInMapsUrl,
  type CoolingSpot,
  type SpotResult,
} from '../data/coolingSpots';
import { safeOpenUrl } from '../lib/linking';
import { useReducedMotionPreference } from '../lib/motion';
import { useResponsiveLayout } from '../lib/responsive';
import { loadProfile } from '../lib/storage';
import { resolveCoordinates, reverseGeocodeCity } from '../lib/weather';

export default function CoolingScreen() {
  const reduced = useReducedMotionPreference();
  const layout = useResponsiveLayout();
  const [result, setResult] = useState<SpotResult | null>(null);
  const [selected, setSelected] = useState<CoolingSpot | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorHint, setErrorHint] = useState('');

  const loadSpots = useCallback(async () => {
    setErrorHint('');
    const profile = await loadProfile();
    const coords = await resolveCoordinates(profile.cityId);
    const label =
      (coords.isLive ? await reverseGeocodeCity(coords.latitude, coords.longitude) : null) ??
      coords.label;
    const spots = await fetchNearbyCoolingSpots(coords.latitude, coords.longitude, label);
    setResult(spots);
    setSelected(spots.spots[0] ?? null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadSpots();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSpots]);

  const openSpot = (spot: CoolingSpot, isLinkOnly: boolean) => {
    haptic();
    const query = isLinkOnly ? spot.address : `${spot.name}, ${spot.address}`;
    safeOpenUrl(openInMapsUrl(query));
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        {
          padding: layout.padding,
          maxWidth: layout.contentMaxWidth,
          alignSelf: 'center',
          width: '100%',
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.intro}>
        Real cooling-friendly public places near you — libraries, community centres,
        cooling centres and shaded parks, worldwide.
      </Text>

      <GlassCard delay={40}>
        <SectionHeading
          icon="locate-outline"
          title="Nearby cooling radar"
          accessory={
            <Pressable
              onPress={() => {
                setLoading(true);
                loadSpots();
              }}
              style={styles.refreshPill}
            >
              <Ionicons name="refresh" size={13} color={palette.accent} />
              <Text style={styles.refreshText}>Refresh</Text>
            </Pressable>
          }
        />
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator color={palette.accent} />
            <Text style={styles.loadingText}>Finding open public spaces near you…</Text>
          </View>
        ) : (
          <>
            <Text style={styles.locationLabel}>
              <Ionicons name="location" size={12} color={palette.accent} /> {result?.centerLabel}
            </Text>
            <CoolRadarMap
              spots={result?.spots ?? []}
              selectedId={selected?.id}
              size={Math.min(300, Math.max(220, layout.width - layout.padding * 2 - 60))}
              reduced={reduced}
              onSelect={(spot) => {
                haptic();
                setSelected(spot);
              }}
            />
            <View style={styles.sourceRow}>
              <Ionicons name="cloud-outline" size={13} color={palette.muted} />
              <Text style={styles.sourceText}>
                {result?.source === 'OpenStreetMap'
                  ? 'Live OpenStreetMap places'
                  : 'Offline: global nearby search links'}
              </Text>
            </View>
            {errorHint ? <Text style={styles.sourceText}>{errorHint}</Text> : null}
          </>
        )}
      </GlassCard>

      {selected ? (
        <GlassCard delay={90}>
          <View style={styles.selectedHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.selectedType}>{selected.type.toUpperCase()}</Text>
              <Text style={styles.selectedName}>{selected.name}</Text>
            </View>
            {selected.distanceKm > 0 ? (
              <View style={styles.distanceBadge}>
                <Text style={styles.distanceText}>{selected.distanceKm.toFixed(1)} km</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.selectedMeta}>
            <Ionicons name="time-outline" size={13} color={palette.muted} /> {selected.hours}
          </Text>
          <Text style={styles.selectedNotes}>{selected.notes}</Text>
          <PremiumButton
            label="Open directions"
            icon="navigate"
            reduced={reduced}
            onPress={() => openSpot(selected, result?.source === 'Nearby search links')}
          />
        </GlassCard>
      ) : null}

      {result && result.spots.length > 0 ? (
        <GlassCard delay={140}>
          <SectionHeading icon="list-outline" title="All nearby options" />
          {result.spots.map((spot) => {
            const active = spot.id === selected?.id;
            return (
              <Pressable
                key={spot.id}
                onPress={() => {
                  haptic();
                  setSelected(spot);
                }}
                style={[styles.spotRow, active && styles.spotRowActive]}
              >
                <View style={styles.spotIcon}>
                  <Ionicons
                    name={
                      spot.type === 'Shaded park'
                        ? 'leaf-outline'
                        : spot.type === 'Library'
                          ? 'library-outline'
                          : 'business-outline'
                    }
                    size={16}
                    color={active ? palette.accent : palette.muted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.spotName} numberOfLines={1}>{spot.name}</Text>
                  <Text style={styles.spotSub} numberOfLines={1}>
                    {spot.distanceKm > 0 ? `${spot.distanceKm.toFixed(1)} km · ` : ''}
                    {spot.type}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={palette.muted} />
              </Pressable>
            );
          })}
        </GlassCard>
      ) : null}

      <GlassCard delay={190}>
        <SectionHeading icon="bulb-outline" title="Quick cooling tips" />
        <Text style={styles.tip}>• Move to air conditioning for at least 2 hours a day during heat alerts.</Text>
        <Text style={styles.tip}>• Cool showers and damp cloths help — fans alone do not prevent heat stroke above 35°C.</Text>
        <Text style={styles.tip}>• Check on older neighbours, family and anyone living alone.</Text>
      </GlassCard>

      <Text style={styles.disclaimer}>
        General safety information only. Confirm opening hours with the venue or your
        municipality. Map data © OpenStreetMap contributors.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 44, gap: 16 },
  intro: { fontSize: 13.5, color: palette.muted, lineHeight: 20 },
  refreshPill: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(56,189,248,0.12)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  refreshText: { color: palette.accent, fontSize: 11, fontWeight: '800' },
  loadingBox: { alignItems: 'center', gap: 10, paddingVertical: 40 },
  loadingText: { fontSize: 12.5, color: palette.muted },
  locationLabel: { fontSize: 12, color: palette.ink, fontWeight: '700', textAlign: 'center' },
  sourceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  sourceText: { fontSize: 11, color: palette.muted, textAlign: 'center' },
  selectedHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  selectedType: { fontSize: 10, fontWeight: '800', letterSpacing: 1.2, color: palette.accent },
  selectedName: { fontSize: 18, fontWeight: '900', color: palette.ink, marginTop: 3 },
  distanceBadge: {
    backgroundColor: 'rgba(56,189,248,0.14)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  distanceText: { fontSize: 12, fontWeight: '800', color: palette.accent },
  selectedMeta: { fontSize: 12.5, color: palette.muted },
  selectedNotes: { fontSize: 13, color: palette.ink, lineHeight: 19 },
  spotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  spotRowActive: { backgroundColor: 'rgba(56,189,248,0.08)', borderRadius: 10, paddingHorizontal: 8 },
  spotIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotName: { fontSize: 13.5, fontWeight: '700', color: palette.ink },
  spotSub: { fontSize: 11.5, color: palette.muted, marginTop: 2 },
  tip: { fontSize: 13, color: palette.ink, lineHeight: 20 },
  disclaimer: { fontSize: 10.5, color: palette.muted, lineHeight: 16, textAlign: 'center' },
});
