import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { Platform } from 'react-native';
import { palette } from '../components/Premium';
import { useResponsiveLayout } from '../lib/responsive';

const tint = (color: unknown): string => (typeof color === 'string' ? color : palette.accent);

export default function RootLayout() {
  const { isWide } = useResponsiveLayout();
  const isDesktop = Platform.OS === 'web' && isWide;

  return (
    <>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: palette.bg },
          headerTintColor: palette.ink,
          headerTitleStyle: { fontWeight: '800', fontSize: 16 },
          sceneStyle: { backgroundColor: palette.bg },
          headerShadowVisible: false,
          tabBarActiveTintColor: palette.accent,
          tabBarInactiveTintColor: palette.muted,
          tabBarPosition: isDesktop ? 'left' : 'bottom',
          tabBarStyle: {
            backgroundColor: '#0C1526',
            borderTopWidth: isDesktop ? 0 : 1,
            borderRightWidth: isDesktop ? 1 : 0,
            borderTopColor: 'rgba(255,255,255,0.08)',
            borderRightColor: 'rgba(255,255,255,0.08)',
            ...(isDesktop ? { width: 200, paddingTop: 16 } : {}),
          },
          tabBarLabelStyle: { fontSize: 10.5, fontWeight: '800', marginBottom: 4 },
          tabBarIconStyle: { marginTop: 4 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'HeatSafe',
            tabBarLabel: 'Dashboard',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'speedometer' : 'speedometer-outline'}
                size={22}
                color={tint(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="cooling"
          options={{
            title: 'Cooling spots',
            tabBarLabel: 'Cooling',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'locate' : 'locate-outline'}
                size={22}
                color={tint(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="checkin"
          options={{
            title: 'Safety check-in',
            tabBarLabel: 'Check-in',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'shield-checkmark' : 'shield-checkmark-outline'}
                size={22}
                color={tint(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Your risk profile',
            tabBarLabel: 'Profile',
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? 'person' : 'person-outline'}
                size={22}
                color={tint(color)}
              />
            ),
          }}
        />
      </Tabs>
    </>
  );
}
