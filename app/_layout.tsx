import 'react-native-gesture-handler';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { useLocationPermission } from '@/hooks/useLocationPermission';
import { AuthProvider } from './providers/AuthProvider';
import { RevenueCatProvider } from './providers/RevenueCatProvider';
import Toast from 'react-native-toast-message';
import { toastConfig } from '@/utils/toastConfig';

export default function RootLayout() {
  useFrameworkReady();
  useLocationPermission();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <RevenueCatProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="+not-found" />
            <Stack.Screen
              name="subscription/paywall"
              options={{
                presentation: 'modal',
                animation: 'slide_from_bottom',
              }}
            />
          </Stack>
          <StatusBar style="auto" />
          <Toast config={toastConfig} />
        </RevenueCatProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
