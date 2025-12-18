import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { X, ArrowLeft, AlertCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Theme } from '@/constants/Theme';

// Conditionally import RevenueCat UI
let RevenueCatUI: typeof import('react-native-purchases-ui').default | null = null;

if (Platform.OS !== 'web') {
  try {
    RevenueCatUI = require('react-native-purchases-ui').default;
  } catch (e) {
    console.warn('RevenueCat UI not available');
  }
}

// Type import
import type { CustomerInfo } from 'react-native-purchases';

export default function PaywallScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Short delay to ensure the screen is mounted
    const timer = setTimeout(() => setIsLoading(false), 100);
    return () => clearTimeout(timer);
  }, []);

  const handleDismiss = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    router.back();
  };

  const handlePurchaseCompleted = ({ customerInfo }: { customerInfo: CustomerInfo }) => {
    console.log('Purchase completed:', customerInfo.entitlements.active);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    // Navigate back after successful purchase
    setTimeout(() => router.back(), 500);
  };

  const handleRestoreCompleted = ({ customerInfo }: { customerInfo: CustomerInfo }) => {
    console.log('Restore completed:', customerInfo.entitlements.active);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  if (Platform.OS === 'web') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleDismiss} style={styles.backButton}>
            <ArrowLeft size={24} color={Theme.colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Upgrade to Pro</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.webMessage}>
          <Text style={styles.webMessageText}>
            In-app purchases are not available on web.
          </Text>
          <Text style={styles.webMessageSubtext}>
            Please use the iOS or Android app to subscribe.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show message if native module not available (Expo Go)
  if (!RevenueCatUI) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleDismiss} style={styles.backButton}>
            <ArrowLeft size={24} color={Theme.colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Upgrade to Pro</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.webMessage}>
          <View style={styles.devBuildIcon}>
            <AlertCircle size={48} color={Theme.colors.accent.cyan} />
          </View>
          <Text style={styles.webMessageText}>
            Development Build Required
          </Text>
          <Text style={styles.webMessageSubtext}>
            In-app purchases require a development build with native modules.{'\n\n'}
            Run the following command to create a development build:{'\n\n'}
            <Text style={styles.codeText}>eas build --profile development</Text>
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.accent.cyan} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.paywallContainer}>
      <RevenueCatUI.Paywall
        onDismiss={handleDismiss}
        onPurchaseStarted={() => {
          console.log('Purchase started');
        }}
        onPurchaseCompleted={handlePurchaseCompleted}
        onPurchaseError={({ error }) => {
          console.error('Purchase error:', error);
        }}
        onPurchaseCancelled={() => {
          console.log('Purchase cancelled');
        }}
        onRestoreStarted={() => {
          console.log('Restore started');
        }}
        onRestoreCompleted={handleRestoreCompleted}
        onRestoreError={({ error }) => {
          console.error('Restore error:', error);
        }}
      />
      {/* Custom close button overlay */}
      <TouchableOpacity
        style={styles.closeButton}
        onPress={handleDismiss}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <X size={24} color={Theme.colors.text.primary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  paywallContainer: {
    flex: 1,
    position: 'relative',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
  },
  backButton: {
    padding: Theme.spacing.sm,
  },
  headerTitle: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
  placeholder: {
    width: 40,
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 20,
    right: 16,
    zIndex: 100,
    backgroundColor: Theme.colors.background.tertiary,
    borderRadius: Theme.borderRadius.full,
    padding: Theme.spacing.sm,
    ...Theme.shadows.medium,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  webMessage: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing['2xl'],
  },
  webMessageText: {
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: Theme.spacing.md,
  },
  webMessageSubtext: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 22,
  },
  devBuildIcon: {
    marginBottom: Theme.spacing.lg,
  },
  codeText: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    backgroundColor: Theme.colors.background.tertiary,
    color: Theme.colors.accent.cyan,
    fontSize: Theme.typography.fontSize.sm,
  },
});
