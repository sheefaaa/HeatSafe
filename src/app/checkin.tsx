import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  GlassCard,
  GlowOrb,
  PremiumButton,
  SectionHeading,
  palette,
} from '../components/Premium';
import {
  findTodaySafe,
  formatClock,
  SafetyCheckInButton,
  todayISO,
} from '../components/SafetyCheckInButton';
import { safeOpenUrl } from '../lib/linking';
import { useReducedMotionPreference } from '../lib/motion';
import { useResponsiveLayout } from '../lib/responsive';
import { addCheckIn, loadCheckIns, loadProfile } from '../lib/storage';
import type { CheckIn, Profile } from '../lib/types';

export default function CheckInScreen() {
  const reduced = useReducedMotionPreference();
  const layout = useResponsiveLayout();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);

  useEffect(() => {
    Promise.all([loadProfile(), loadCheckIns()]).then(([p, c]) => {
      setProfile(p);
      setCheckIns(c);
    });
  }, []);

  if (!profile) return null;

  const today = todayISO();
  const todaySafe = findTodaySafe(checkIns);
  const phone = profile.trustedContactPhone.trim();
  const contactName = profile.trustedContactName.trim() || 'your trusted contact';
  const emergency = profile.emergencyNumber.trim() || '911';

  const message =
    `HeatSafe check-in: ${profile.name || 'I'}'s daily heat-safety check-in for ${today}. ` +
    'Reply to confirm you are okay. If no reply, please check in on me.';

  const sendSms = async () => {
    if (!phone) {
      Alert.alert('Add a contact', 'Add a trusted contact phone number in your profile first.');
      return;
    }
    const separator = phone.includes('?') ? '&' : '?';
    const url = `sms:${phone}${separator}body=${encodeURIComponent(message)}`;
    const opened = await safeOpenUrl(
      url,
      'SMS is unavailable here. Copy and send this message manually:\n' + message
    );
    if (opened) {
      // Opening the SMS composer is not proof of delivery — label it honestly.
      const now = new Date();
      setCheckIns(
        await addCheckIn({
          date: today,
          time: now.toTimeString().slice(0, 5),
          status: 'sms_opened',
          checkedInAt: now.toISOString(),
          note: 'SMS composer opened; delivery not confirmed by this app.',
        })
      );
    }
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
        Extreme heat is most dangerous when someone is alone and unnoticed. A simple
        check-in creates a human safety net — no account, no tracking, no server.
      </Text>

      <GlassCard delay={40} reduced={reduced}>
        <SectionHeading
          icon="shield-checkmark-outline"
          title="Today’s check-in"
          accessory={
            <View style={[styles.statusPill, todaySafe && styles.statusPillSafe]}>
              <Text style={[styles.statusText, todaySafe && styles.statusTextSafe]}>
                {todaySafe ? 'SAFE ✓' : 'PENDING'}
              </Text>
            </View>
          }
        />
        <SafetyCheckInButton checkIns={checkIns} onCheckedIn={setCheckIns} reduced={reduced} />
      </GlassCard>

      <GlassCard delay={90} reduced={reduced}>
        <SectionHeading icon="chatbox-outline" title="Reach a trusted contact" />
        <Text style={styles.body}>
          {phone
            ? `Opens a pre-written SMS to ${contactName} (${phone}). HeatSafe cannot verify whether the message was sent or delivered — confirm in your Messages app.`
            : 'Add a trusted contact in your profile to enable a one-tap check-in SMS.'}
        </Text>
        <PremiumButton
          label={phone ? `Open SMS to ${contactName}` : 'Add trusted contact'}
          icon={phone ? 'chatbox-ellipses' : 'person-add'}
          variant="danger"
          reduced={reduced}
          onPress={phone ? sendSms : () => router.push('/profile')}
        />
        <Text style={styles.note}>
          No automatic alert is sent. A check-in is saved on this device only.
        </Text>
      </GlassCard>

      <GlassCard delay={140} reduced={reduced}>
        <GlowOrb color="rgba(244,63,94,0.22)" size={140} x={220} y={-50} reduced={reduced} />
        <SectionHeading icon="alert-circle-outline" title="If you feel unwell" />
        <Text style={styles.body}>
          Dizziness, confusion, nausea or stopping sweating in the heat can be emergency
          signs. Move to a cool place and get help right away.
        </Text>
        <PremiumButton
          label={`Call emergency services (${emergency})`}
          icon="call"
          variant="secondary"
          reduced={reduced}
          onPress={() => safeOpenUrl(`tel:${emergency}`)}
        />
        <Text style={styles.note}>
          Emergency number comes from your profile and can be edited for any country.
        </Text>
      </GlassCard>

      <GlassCard delay={190} reduced={reduced}>
        <SectionHeading icon="time-outline" title="Recent check-ins" />
        {checkIns.length === 0 ? (
          <Text style={styles.note}>No check-ins yet. Tap the shield above to start.</Text>
        ) : (
          checkIns.slice(0, 7).map((item, i) => {
            const isSafe = item.status === 'safe';
            return (
              <View key={`${item.date}-${item.time}-${i}`} style={styles.historyRow}>
                <View
                  style={[
                    styles.timelineDot,
                    !isSafe && { backgroundColor: palette.warm },
                  ]}
                />
                <Text style={styles.historyDate}>{item.date}</Text>
                <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>
                  <Text style={[styles.historyStatus, !isSafe && styles.historyAlert]}>
                    {isSafe
                      ? `Safe · ${formatClock(item.checkedInAt ?? `${item.date}T${item.time}:00`)}`
                      : `SMS opened · ${item.time}`}
                  </Text>
                  {item.nextCheckInAt && isSafe ? (
                    <Text style={styles.historySub}>
                      Next suggested: {formatClock(item.nextCheckInAt)}
                    </Text>
                  ) : !isSafe ? (
                    <Text style={styles.historySub}>Delivery not confirmed</Text>
                  ) : null}
                </View>
              </View>
            );
          })
        )}
      </GlassCard>

      <Text style={styles.disclaimer}>
        General safety information only — not medical advice. In an emergency, call your
        local emergency number.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 44, gap: 16 },
  intro: { fontSize: 13.5, color: palette.muted, lineHeight: 20 },
  statusPill: {
    marginLeft: 'auto',
    backgroundColor: 'rgba(251,146,60,0.14)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusPillSafe: { backgroundColor: 'rgba(52,211,153,0.16)' },
  statusText: { fontSize: 10, fontWeight: '900', letterSpacing: 1, color: palette.warm },
  statusTextSafe: { color: palette.good },
  body: { fontSize: 13.5, color: palette.ink, lineHeight: 20 },
  note: { fontSize: 11.5, color: palette.muted, lineHeight: 17 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  timelineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.good },
  historyDate: { fontSize: 12.5, color: palette.muted, fontWeight: '700' },
  historyStatus: { fontSize: 12.5, fontWeight: '700', color: palette.good },
  historyAlert: { color: palette.warm },
  historySub: { fontSize: 10.5, color: palette.muted, marginTop: 2 },
  disclaimer: { fontSize: 10.5, color: palette.muted, lineHeight: 16, textAlign: 'center' },
});
