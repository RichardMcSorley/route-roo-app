import { useEffect, useRef } from 'react';
import { Tabs, Redirect, useRouter } from 'expo-router';
import { MapPin, Navigation, Settings } from 'lucide-react-native';
import { Platform } from 'react-native';
import { useAuth } from '@clerk/clerk-expo';
import { Theme } from '@/constants/Theme';
import { useRevenueCat } from '@/app/providers/RevenueCatProvider';

export default function TabLayout() {
  const { isSignedIn, isLoaded } = useAuth();
  const { isPro, isLoading: isRevenueCatLoading, isInitialized } = useRevenueCat();
  const router = useRouter();
  const hasShownPaywall = useRef(false);

  // Show paywall for non-pro users after login
  useEffect(() => {
    // Wait for both auth and RevenueCat to be ready
    if (!isLoaded || !isSignedIn || isRevenueCatLoading) {
      return;
    }

    // Skip on web where RevenueCat isn't available
    if (Platform.OS === 'web') {
      return;
    }

    // Only show paywall once per session
    if (hasShownPaywall.current) {
      return;
    }

    // If user is not pro and RevenueCat is initialized, show paywall
    if (isInitialized && !isPro) {
      hasShownPaywall.current = true;
      // Small delay to ensure navigation is ready
      setTimeout(() => {
        router.push('/subscription/paywall');
      }, 300);
    }
  }, [isLoaded, isSignedIn, isPro, isRevenueCatLoading, isInitialized, router]);

  if (!isLoaded) {
    return null;
  }

  if (!isSignedIn) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Theme.colors.background.secondary,
          borderTopWidth: 1,
          borderTopColor: Theme.colors.border.subtle,
          elevation: 0,
          shadowOpacity: 0,
          height: Platform.OS === 'ios' ? 90 : 70,
          paddingBottom: Platform.OS === 'ios' ? 30 : 12,
          paddingTop: 12,
        },
        tabBarActiveTintColor: Theme.colors.accent.cyan,
        tabBarInactiveTintColor: Theme.colors.text.muted,
        tabBarLabelStyle: {
          fontSize: Theme.typography.fontSize.xs,
          fontWeight: Theme.typography.fontWeight.semibold,
          marginTop: 4,
          marginBottom: Platform.OS === 'ios' ? 0 : 2,
          letterSpacing: Theme.typography.letterSpacing.wide,
        },
        tabBarIconStyle: {
          marginBottom: Platform.OS === 'ios' ? 2 : 0,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Routes',
          tabBarIcon: ({ size, color }) => (
            <MapPin size={size} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="active-route"
        options={{
          title: 'Active Route',
          tabBarIcon: ({ size, color }) => (
            <Navigation size={size} color={color} strokeWidth={2} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ size, color }) => (
            <Settings size={size} color={color} strokeWidth={2} />
          ),
        }}
      />
    </Tabs>
  );
}