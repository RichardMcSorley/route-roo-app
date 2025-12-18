import { useCallback, useState } from 'react';
import { Platform, Alert } from 'react-native';
import { useRevenueCat, ENTITLEMENT_ID, PACKAGE_IDS } from '@/app/providers/RevenueCatProvider';

// Conditionally import RevenueCat UI - it requires native modules
let RevenueCatUI: typeof import('react-native-purchases-ui').default | null = null;
let PAYWALL_RESULT: typeof import('react-native-purchases-ui').PAYWALL_RESULT | null = null;

if (Platform.OS !== 'web') {
  try {
    const RCUIModule = require('react-native-purchases-ui');
    RevenueCatUI = RCUIModule.default;
    PAYWALL_RESULT = RCUIModule.PAYWALL_RESULT;
  } catch (e) {
    console.warn('RevenueCat UI native module not available. Make sure you are using a development build.');
  }
}

export type PaywallResultType =
  | 'purchased'
  | 'restored'
  | 'cancelled'
  | 'not_presented'
  | 'error';

interface UseSubscriptionReturn {
  // State
  isPro: boolean;
  isLoading: boolean;

  // Paywall methods
  showPaywall: () => Promise<PaywallResultType>;
  showPaywallIfNeeded: () => Promise<PaywallResultType>;
  showCustomerCenter: () => Promise<void>;

  // Purchase methods
  purchaseWeekly: () => Promise<boolean>;
  purchaseMonthly: () => Promise<boolean>;
  purchaseYearly: () => Promise<boolean>;

  // Restore
  restorePurchases: () => Promise<boolean>;
}

export function useSubscription(): UseSubscriptionReturn {
  const {
    isPro,
    isLoading: contextLoading,
    purchasePackage,
    restorePurchases: restoreFromContext,
    isInitialized,
  } = useRevenueCat();

  const [localLoading, setLocalLoading] = useState(false);
  const isLoading = contextLoading || localLoading;

  // Show the RevenueCat paywall
  const showPaywall = useCallback(async (): Promise<PaywallResultType> => {
    if (Platform.OS === 'web') {
      Alert.alert('Subscriptions', 'In-app purchases are not available on web.');
      return 'not_presented';
    }

    if (!RevenueCatUI || !PAYWALL_RESULT) {
      Alert.alert(
        'Development Build Required',
        'In-app purchases require a development build. Please rebuild the app with native modules.'
      );
      return 'not_presented';
    }

    if (!isInitialized) {
      console.warn('RevenueCat not initialized');
      return 'not_presented';
    }

    try {
      setLocalLoading(true);
      const result = await RevenueCatUI.presentPaywall({
        displayCloseButton: true,
      });

      switch (result) {
        case PAYWALL_RESULT.PURCHASED:
          return 'purchased';
        case PAYWALL_RESULT.RESTORED:
          return 'restored';
        case PAYWALL_RESULT.CANCELLED:
          return 'cancelled';
        case PAYWALL_RESULT.NOT_PRESENTED:
          return 'not_presented';
        case PAYWALL_RESULT.ERROR:
        default:
          return 'error';
      }
    } catch (err) {
      console.error('Error presenting paywall:', err);
      return 'error';
    } finally {
      setLocalLoading(false);
    }
  }, [isInitialized]);

  // Show paywall only if user doesn't have pro
  const showPaywallIfNeeded = useCallback(async (): Promise<PaywallResultType> => {
    if (Platform.OS === 'web') {
      return 'not_presented';
    }

    if (!RevenueCatUI || !PAYWALL_RESULT) {
      return 'not_presented';
    }

    if (!isInitialized) {
      console.warn('RevenueCat not initialized');
      return 'not_presented';
    }

    try {
      setLocalLoading(true);
      const result = await RevenueCatUI.presentPaywallIfNeeded({
        requiredEntitlementIdentifier: ENTITLEMENT_ID,
      });

      switch (result) {
        case PAYWALL_RESULT.PURCHASED:
          return 'purchased';
        case PAYWALL_RESULT.RESTORED:
          return 'restored';
        case PAYWALL_RESULT.CANCELLED:
          return 'cancelled';
        case PAYWALL_RESULT.NOT_PRESENTED:
          return 'not_presented';
        case PAYWALL_RESULT.ERROR:
        default:
          return 'error';
      }
    } catch (err) {
      console.error('Error presenting paywall:', err);
      return 'error';
    } finally {
      setLocalLoading(false);
    }
  }, [isInitialized]);

  // Show Customer Center (for managing subscriptions)
  const showCustomerCenter = useCallback(async (): Promise<void> => {
    if (Platform.OS === 'web') {
      Alert.alert('Subscriptions', 'Subscription management is not available on web.');
      return;
    }

    if (!RevenueCatUI) {
      Alert.alert(
        'Manage Subscription',
        'To manage your subscription, go to your device Settings > Apple ID > Subscriptions'
      );
      return;
    }

    if (!isInitialized) {
      console.warn('RevenueCat not initialized');
      return;
    }

    try {
      setLocalLoading(true);
      await RevenueCatUI.presentCustomerCenter();
    } catch (err) {
      console.error('Error presenting customer center:', err);
      // Fallback to system subscription management
      try {
        const RNPurchases = require('react-native-purchases');
        await RNPurchases.default.showManageSubscriptions();
      } catch (fallbackErr) {
        console.error('Error showing manage subscriptions:', fallbackErr);
        Alert.alert(
          'Manage Subscription',
          'To manage your subscription, go to your device Settings > Apple ID > Subscriptions'
        );
      }
    } finally {
      setLocalLoading(false);
    }
  }, [isInitialized]);

  // Purchase specific packages
  const purchaseWeekly = useCallback(async (): Promise<boolean> => {
    return purchasePackage(PACKAGE_IDS.WEEKLY);
  }, [purchasePackage]);

  const purchaseMonthly = useCallback(async (): Promise<boolean> => {
    return purchasePackage(PACKAGE_IDS.MONTHLY);
  }, [purchasePackage]);

  const purchaseYearly = useCallback(async (): Promise<boolean> => {
    return purchasePackage(PACKAGE_IDS.YEARLY);
  }, [purchasePackage]);

  // Restore purchases
  const restorePurchases = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') {
      Alert.alert('Subscriptions', 'In-app purchases are not available on web.');
      return false;
    }

    try {
      setLocalLoading(true);
      const customerInfo = await restoreFromContext();

      if (customerInfo) {
        const hasEntitlement =
          typeof customerInfo.entitlements.active[ENTITLEMENT_ID] !== 'undefined';

        if (hasEntitlement) {
          Alert.alert('Success', 'Your purchases have been restored!');
          return true;
        } else {
          Alert.alert('No Purchases Found', 'No previous purchases were found to restore.');
          return false;
        }
      }

      return false;
    } catch (err) {
      console.error('Error restoring purchases:', err);
      Alert.alert('Error', 'Failed to restore purchases. Please try again later.');
      return false;
    } finally {
      setLocalLoading(false);
    }
  }, [restoreFromContext]);

  return {
    isPro,
    isLoading,
    showPaywall,
    showPaywallIfNeeded,
    showCustomerCenter,
    purchaseWeekly,
    purchaseMonthly,
    purchaseYearly,
    restorePurchases,
  };
}

export default useSubscription;
