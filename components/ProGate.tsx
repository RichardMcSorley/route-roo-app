import React, { ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Lock, Sparkles } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Theme } from '@/constants/Theme';
import { useSubscriptionStatus } from '@/app/providers/RevenueCatProvider';
import { useSubscription } from '@/hooks/useSubscription';

interface ProGateProps {
  children: ReactNode;
  fallback?: ReactNode;
  feature?: string;
  showUpgradePrompt?: boolean;
}

/**
 * ProGate - Conditionally renders content based on Pro subscription status
 *
 * Usage:
 * ```tsx
 * <ProGate feature="Unlimited Routes">
 *   <PremiumFeatureComponent />
 * </ProGate>
 * ```
 */
export function ProGate({
  children,
  fallback,
  feature = 'this feature',
  showUpgradePrompt = true,
}: ProGateProps) {
  const { isPro, isLoading } = useSubscriptionStatus();

  if (isLoading) {
    return null;
  }

  if (isPro) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showUpgradePrompt) {
    return null;
  }

  return <ProUpgradePrompt feature={feature} />;
}

interface ProUpgradePromptProps {
  feature?: string;
  compact?: boolean;
  onUpgrade?: () => void;
}

/**
 * ProUpgradePrompt - Shows an upgrade prompt for Pro features
 */
export function ProUpgradePrompt({
  feature = 'this feature',
  compact = false,
  onUpgrade,
}: ProUpgradePromptProps) {
  const { showPaywall } = useSubscription();

  const handleUpgrade = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    if (onUpgrade) {
      onUpgrade();
    } else {
      await showPaywall();
    }
  };

  if (compact) {
    return (
      <TouchableOpacity
        style={styles.compactPrompt}
        onPress={handleUpgrade}
        activeOpacity={0.8}
      >
        <Lock size={14} color={Theme.colors.accent.cyan} />
        <Text style={styles.compactText}>Pro Feature</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Theme.colors.background.tertiary, Theme.colors.background.elevated]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.iconContainer}>
          <Lock size={32} color={Theme.colors.accent.cyan} />
        </View>

        <Text style={styles.title}>Pro Feature</Text>
        <Text style={styles.description}>
          Upgrade to Route Roo Pro to unlock {feature}
        </Text>

        <TouchableOpacity
          style={styles.upgradeButton}
          onPress={handleUpgrade}
          activeOpacity={0.8}
        >
          <Sparkles size={16} color={Theme.colors.text.inverse} />
          <Text style={styles.upgradeButtonText}>Upgrade to Pro</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
}

/**
 * useProFeature - Hook to check if a feature is available
 * Returns functions to check and gate pro features
 */
export function useProFeature() {
  const { isPro } = useSubscriptionStatus();
  const { showPaywall, showPaywallIfNeeded } = useSubscription();

  /**
   * Check if the user has pro access
   */
  const checkPro = (): boolean => {
    return isPro;
  };

  /**
   * Execute a function if user has pro, otherwise show paywall
   */
  const withPro = async <T,>(
    proAction: () => T | Promise<T>,
    freeAction?: () => T | Promise<T>
  ): Promise<T | undefined> => {
    if (isPro) {
      return proAction();
    }

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    const result = await showPaywallIfNeeded();

    if (result === 'purchased' || result === 'restored') {
      return proAction();
    }

    if (freeAction) {
      return freeAction();
    }

    return undefined;
  };

  /**
   * Show paywall if user doesn't have pro
   * Returns true if user has pro (either already or after purchase)
   */
  const requirePro = async (): Promise<boolean> => {
    if (isPro) {
      return true;
    }

    const result = await showPaywallIfNeeded();
    return result === 'purchased' || result === 'restored' || result === 'not_presented';
  };

  return {
    isPro,
    checkPro,
    withPro,
    requirePro,
    showPaywall,
  };
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
  },
  gradient: {
    padding: Theme.spacing['2xl'],
    alignItems: 'center',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: Theme.borderRadius.full,
    backgroundColor: Theme.colors.background.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  title: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.sm,
  },
  description: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.tertiary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
    lineHeight: 22,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    backgroundColor: Theme.colors.accent.cyan,
    paddingHorizontal: Theme.spacing['2xl'],
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.borderRadius.full,
  },
  upgradeButtonText: {
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
  },
  compactPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
    backgroundColor: Theme.colors.background.tertiary,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.full,
  },
  compactText: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.accent.cyan,
    fontWeight: Theme.typography.fontWeight.medium,
  },
});

export default ProGate;
