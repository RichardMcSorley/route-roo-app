import { Stack } from 'expo-router';
import { Theme } from '@/constants/Theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: Theme.colors.background.primary,
        },
        headerTintColor: Theme.colors.text.primary,
        headerTitleStyle: {
          fontWeight: Theme.typography.fontWeight.semibold,
        },
        headerShadowVisible: false,
        contentStyle: {
          backgroundColor: Theme.colors.background.primary,
        },
      }}
    >
      <Stack.Screen
        name="sign-in"
        options={{
          title: "Sign In",
          headerBackTitle: "Back"
        }}
      />
      <Stack.Screen
        name="sign-up"
        options={{
          title: "Sign Up",
          headerBackTitle: "Back"
        }}
      />
    </Stack>
  );
}