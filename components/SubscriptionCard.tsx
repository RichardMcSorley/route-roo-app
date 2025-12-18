import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Crown, Check, ChevronRight, Sparkles, Settings } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Theme } from '@/constants/Theme';
import { useSubscriptionStatus } from '@/app/providers/RevenueCatProvider';
import { useSubscription } from '@/hooks/useSubscription';

interface SubscriptionCardProps {
  onUpgradePress?: () => void;
  onManagePress?: () => void;
  compact?: boolean;
}

export function SubscriptionCard({
  onUpgradePress,
  onManagePress,
  compact = false,
}: SubscriptionCardProps) {
  const { isPro, expirationDate, willRenew, isLoading } = useSubscriptionStatus();
  const { showPaywall, showCustomerCenter } = useSubscription();

  const handlePress = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    if (isPro) {
      if (onManagePress) {
        onManagePress();
      } else {
        await showCustomerCenter();
      }
    } else {
      if (onUpgradePress) {
        onUpgradePress();
      } else {
        await showPaywall();
      }
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.card, compact && styles.cardCompact]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={Theme.colors.accent.cyan} />
          <Text style={styles.loadingText}>Loading subscription...</Text>
        </View>
      </View>
    );
  }

  if (isPro) {
    // Pro user card
    return (
      <TouchableOpacity onPress={handlePress} activeOpacity={0.8}>
        <LinearGradient
          colors={['#10B981', '#059669']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, styles.proCard, compact && styles.cardCompact]}
        >
          <View style={styles.proContent}>
            <View style={styles.proHeader}>
              <View style={styles.proBadge}>
                <Crown size={16} color="#FFF" />
                <Text style={styles.proBadgeText}>PRO</Text>
              </View>
              <ChevronRight size={20} color="rgba(255,255,255,0.7)" />
            </View>

            {!compact && (
              <>
                <Text style={styles.proTitle}>Route Roo Pro Active</Text>
                <View style={styles.proFeatures}>
                  <View style={styles.proFeature}>
                    <Check size={14} color="#FFF" />
                    <Text style={styles.proFeatureText}>Unlimited routes</Text>
                  </View>
                  <View style={styles.proFeature}>
                    <Check size={14} color="#FFF" />
                    <Text style={styles.proFeatureText}>Advanced optimization</Text>
                  </View>
                </View>
              </>
            )}

            {expirationDate && (
              <Text style={styles.expirationText}>
                {willRenew ? 'Renews' : 'Expires'}{' '}
                {new Date(expirationDate).toLocaleDateString()}
              </Text>
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  // Free user card
  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.8}>
      <LinearGradient
        colors={[Theme.colors.background.tertiary, Theme.colors.background.elevated]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, compact && styles.cardCompact]}
      >
        <View style={styles.freeContent}>
          <View style={styles.freeHeader}>
            <View style={styles.upgradeIconContainer}>
              <Sparkles size={24} color={Theme.colors.accent.cyan} />
            </View>
            <View style={styles.freeHeaderText}>
              <Text style={styles.freeTitle}>Upgrade to Pro</Text>
              <Text style={styles.freeSubtitle}>Unlock all features</Text>
            </View>
            <View style={styles.upgradeButton}>
              <Text style={styles.upgradeButtonText}>Upgrade</Text>
            </View>
          </View>

          {!compact && (
            <View style={styles.freeFeatures}>
              <View style={styles.freeFeature}>
                <Check size={14} color={Theme.colors.accent.cyan} />
                <Text style={styles.freeFeatureText}>Unlimited routes per day</Text>
              </View>
              <View style={styles.freeFeature}>
                <Check size={14} color={Theme.colors.accent.cyan} />
                <Text style={styles.freeFeatureText}>Advanced route optimization</Text>
              </View>
              <View style={styles.freeFeature}>
                <Check size={14} color={Theme.colors.accent.cyan} />
                <Text style={styles.freeFeatureText}>Priority customer support</Text>
              </View>
            </View>
          )}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

// Subscription Settings Row for settings screen
interface SubscriptionSettingsRowProps {
  onPress?: () => void;
}

export function SubscriptionSettingsRow({ onPress }: SubscriptionSettingsRowProps) {
  const { isPro, isLoading } = useSubscriptionStatus();
  const { showPaywall, showCustomerCenter } = useSubscription();

  const handlePress = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    if (onPress) {
      onPress();
    } else if (isPro) {
      await showCustomerCenter();
    } else {
      await showPaywall();
    }
  };

  return (
    <TouchableOpacity style={styles.settingsRow} onPress={handlePress}>
      <View style={styles.settingsIcon}>
        {isPro ? (
          <Crown size={20} color={Theme.colors.status.success} />
        ) : (
          <Sparkles size={20} color={Theme.colors.accent.cyan} />
        )}
      </View>
      <View style={styles.settingsInfo}>
        <Text style={styles.settingsLabel}>
          {isPro ? 'Route Roo Pro' : 'Upgrade to Pro'}
        </Text>
        <Text style={styles.settingsDescription}>
          {isLoading
            ? 'Loading...'
            : isPro
            ? 'Manage your subscription'
            : 'Unlock unlimited routes'}
        </Text>
      </View>
      {isPro ? (
        <View style={styles.proBadgeSmall}>
          <Text style={styles.proBadgeSmallText}>Active</Text>
        </View>
      ) : (
        <ChevronRight size={20} color={Theme.colors.text.tertiary} />
      )}
    </TouchableOpacity>
  );
}

// Restore Purchases Button
interface RestorePurchasesButtonProps {
  onRestoreComplete?: (success: boolean) => void;
}

export function RestorePurchasesButton({ onRestoreComplete }: RestorePurchasesButtonProps) {
  const { restorePurchases, isLoading } = useSubscription();

  const handleRestore = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    const success = await restorePurchases();
    onRestoreComplete?.(success);
  };

  return (
    <TouchableOpacity
      style={styles.restoreButton}
      onPress={handleRestore}
      disabled={isLoading}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={Theme.colors.accent.cyan} />
      ) : (
        <Text style={styles.restoreButtonText}>Restore Purchases</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Theme.borderRadius.lg,
    marginHorizontal: Theme.spacing.lg,
    padding: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    ...Theme.shadows.medium,
  },
  cardCompact: {
    padding: Theme.spacing.md,
  },
  proCard: {
    borderWidth: 0,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Theme.spacing.sm,
  },
  loadingText: {
    color: Theme.colors.text.tertiary,
    fontSize: Theme.typography.fontSize.sm,
  },
  // Pro card styles
  proContent: {
    gap: Theme.spacing.sm,
  },
  proHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.full,
  },
  proBadgeText: {
    color: '#FFF',
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    letterSpacing: 1,
  },
  proTitle: {
    color: '#FFF',
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.bold,
    marginTop: Theme.spacing.xs,
  },
  proFeatures: {
    gap: Theme.spacing.xs,
    marginTop: Theme.spacing.sm,
  },
  proFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  proFeatureText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: Theme.typography.fontSize.sm,
  },
  expirationText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: Theme.typography.fontSize.xs,
    marginTop: Theme.spacing.sm,
  },
  // Free card styles
  freeContent: {
    gap: Theme.spacing.md,
  },
  freeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  upgradeIconContainer: {
    width: 44,
    height: 44,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Theme.colors.background.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  freeHeaderText: {
    flex: 1,
  },
  freeTitle: {
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.fontSize.lg,
    fontWeight: Theme.typography.fontWeight.bold,
  },
  freeSubtitle: {
    color: Theme.colors.text.tertiary,
    fontSize: Theme.typography.fontSize.sm,
  },
  upgradeButton: {
    backgroundColor: Theme.colors.accent.cyan,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.full,
  },
  upgradeButtonText: {
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.semibold,
  },
  freeFeatures: {
    gap: Theme.spacing.sm,
    paddingTop: Theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border.subtle,
  },
  freeFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  freeFeatureText: {
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.fontSize.sm,
  },
  // Settings row styles
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.background.tertiary,
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.lg,
    marginHorizontal: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
  },
  settingsIcon: {
    marginRight: Theme.spacing.md,
  },
  settingsInfo: {
    flex: 1,
  },
  settingsLabel: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  settingsDescription: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
  },
  proBadgeSmall: {
    backgroundColor: Theme.colors.status.success,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.full,
  },
  proBadgeSmallText: {
    color: '#FFF',
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.semibold,
  },
  // Restore button styles
  restoreButton: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    marginHorizontal: Theme.spacing.lg,
  },
  restoreButtonText: {
    color: Theme.colors.accent.cyan,
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.medium,
  },
});

export default SubscriptionCard;
