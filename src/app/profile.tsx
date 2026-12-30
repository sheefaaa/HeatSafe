import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import {
  GlassCard,
  PremiumButton,
  SectionHeading,
  SegmentedControl,
  ToggleRow,
  haptic,
  palette,
} from '../components/Premium';
import { CITIES, getCity } from '../data/cities';
import { useReducedMotionPreference } from '../lib/motion';
import { useResponsiveLayout } from '../lib/responsive';
import { loadProfile, saveProfile } from '../lib/storage';
import type { AgeGroup, Profile } from '../lib/types';

const AGE_OPTIONS: { value: AgeGroup; label: string }[] = [
  { value: 'child', label: 'Child' },
  { value: 'adult', label: 'Adult' },
  { value: 'senior', label: 'Senior' },
  { value: 'pregnant', label: 'Pregnant' },
];

export default function ProfileScreen() {
  const reduced = useReducedMotionPreference();
  const layout = useResponsiveLayout();
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    loadProfile().then(setProfile);
  }, []);

  if (!profile) return null;

  const patch = (updates: Partial<Profile>) => setProfile({ ...profile, ...updates });

  const save = async () => {
    await saveProfile(profile);
    Alert.alert('Saved', 'Your personal risk profile has been updated.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { padding: layout.padding, maxWidth: layout.contentMaxWidth, alignSelf: 'center', width: '100%' },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.intro}>
        A few details turn generic weather warnings into advice that fits your body, your
        city and your day. Stored only on your device.
      </Text>

      <GlassCard delay={40} reduced={reduced}>
        <SectionHeading icon="person-outline" title="About you" />
        <Text style={styles.label}>First name (optional)</Text>
        <TextInput
          style={styles.input}
          value={profile.name}
          onChangeText={(name) => patch({ name })}
          placeholder="e.g. Sam"
          placeholderTextColor="#64748B"
        />
        <Text style={styles.label}>Who is this profile for?</Text>
        <SegmentedControl<AgeGroup>
          value={profile.ageGroup}
          onChange={(ageGroup) => patch({ ageGroup })}
          options={AGE_OPTIONS}
          reduced={reduced}
        />
      </GlassCard>

      <GlassCard delay={90} reduced={reduced}>
        <SectionHeading icon="globe-outline" title="Your city & emergency number" />
        <Text style={styles.helper}>
          Choose a city for offline/demo mode and the local emergency number. Live mode
          uses your device GPS anywhere in the world.
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cityRow}>
          {CITIES.map((city) => {
            const active = city.id === profile.cityId;
            return (
              <Pressable
                key={city.id}
                onPress={() => {
                  haptic();
                  patch({ cityId: city.id, emergencyNumber: city.emergencyNumber });
                }}
                style={[styles.cityChip, active && styles.cityChipActive]}
              >
                <Ionicons
                  name={active ? 'location' : 'location-outline'}
                  size={13}
                  color={active ? '#FFFFFF' : palette.muted}
                />
                <Text style={[styles.cityChipName, active && styles.cityChipTextActive]}>
                  {city.name}
                </Text>
                <Text style={[styles.cityChipCountry, active && styles.cityChipTextActive]}>
                  {city.country}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <Text style={styles.label}>Local emergency number</Text>
        <TextInput
          style={styles.input}
          value={profile.emergencyNumber}
          onChangeText={(emergencyNumber) => patch({ emergencyNumber })}
          placeholder="911 / 112 / 999 / 000…"
          placeholderTextColor="#64748B"
          keyboardType="phone-pad"
        />
        <Text style={styles.helper}>
          Selected: {getCity(profile.cityId).name}, {getCity(profile.cityId).country}
        </Text>
      </GlassCard>

      <GlassCard delay={140} reduced={reduced}>
        <SectionHeading icon="fitness-outline" title="Health & sensitivity" />
        <ToggleRow
          icon="leaf-outline"
          label="Asthma or breathing condition"
          description="More sensitive to ozone, smoke and poor air quality"
          value={profile.conditions.asthma}
          onValueChange={(asthma) => patch({ conditions: { ...profile.conditions, asthma } })}
        />
        <ToggleRow
          icon="heart-outline"
          label="Heart condition"
          description="Heat puts extra strain on the cardiovascular system"
          value={profile.conditions.heart}
          onValueChange={(heart) => patch({ conditions: { ...profile.conditions, heart } })}
        />
        <ToggleRow
          icon="medkit-outline"
          label="Diabetes"
          description="Hydration and blood sugar can shift faster in heat"
          value={profile.conditions.diabetes}
          onValueChange={(diabetes) => patch({ conditions: { ...profile.conditions, diabetes } })}
        />
      </GlassCard>

      <GlassCard delay={190} reduced={reduced}>
        <SectionHeading icon="home-outline" title="Daily situation" />
        <ToggleRow
          icon="person-outline"
          label="I live alone"
          description="Enables safety check-in reminders"
          value={profile.livesAlone}
          onValueChange={(livesAlone) => patch({ livesAlone })}
        />
        <ToggleRow
          icon="sunny-outline"
          label="I work or spend time outdoors"
          description="Raises exposure during peak heat"
          value={profile.outdoorWorker}
          onValueChange={(outdoorWorker) => patch({ outdoorWorker })}
        />
        <ToggleRow
          icon="snow-outline"
          label="I have reliable cooling at home"
          description="Air conditioning or a cool indoor space"
          value={profile.hasCooling}
          onValueChange={(hasCooling) => patch({ hasCooling })}
        />
      </GlassCard>

      <GlassCard delay={240} reduced={reduced}>
        <SectionHeading icon="call-outline" title="Trusted contact" />
        <Text style={styles.label}>Contact name</Text>
        <TextInput
          style={styles.input}
          value={profile.trustedContactName}
          onChangeText={(trustedContactName) => patch({ trustedContactName })}
          placeholder="e.g. Alex"
          placeholderTextColor="#64748B"
        />
        <Text style={styles.label}>Phone number (for SMS check-in)</Text>
        <TextInput
          style={styles.input}
          value={profile.trustedContactPhone}
          onChangeText={(trustedContactPhone) => patch({ trustedContactPhone })}
          placeholder="e.g. +1 416 555 0123"
          placeholderTextColor="#64748B"
          keyboardType="phone-pad"
        />
        <Text style={styles.helper}>
          Used only when you tap “Open SMS”. HeatSafe never sends messages automatically;
          delivery is confirmed only in your Messages app.
        </Text>
      </GlassCard>

      <PremiumButton label="Save profile" icon="checkmark" onPress={save} reduced={reduced} />
      <Text style={styles.disclaimer}>
        HeatSafe gives general public-health guidance, not medical advice.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingBottom: 44, gap: 16 },
  intro: { fontSize: 13.5, color: palette.muted, lineHeight: 20 },
  label: { fontSize: 12.5, fontWeight: '700', color: palette.ink, marginBottom: 7, marginTop: 10 },
  input: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: palette.ink,
  },
  helper: { fontSize: 11.5, color: palette.muted, lineHeight: 17, marginTop: 6 },
  cityRow: { gap: 8, paddingBottom: 4 },
  cityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  cityChipActive: { backgroundColor: '#0EA5E9', borderColor: '#38BDF8' },
  cityChipName: { fontSize: 12.5, fontWeight: '800', color: palette.ink },
  cityChipCountry: { fontSize: 10, color: palette.muted },
  cityChipTextActive: { color: '#FFFFFF' },
  disclaimer: { fontSize: 11, color: palette.muted, textAlign: 'center' },
});
