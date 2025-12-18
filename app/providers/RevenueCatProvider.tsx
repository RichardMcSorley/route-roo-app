import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { Platform, AppState, AppStateStatus } from 'react-native';

// Conditionally import RevenueCat - it requires native modules
let Purchases: typeof import('react-native-purchases').default | null = null;
let LOG_LEVEL: typeof import('react-native-purchases').LOG_LEVEL | null = null;
let PURCHASES_ERROR_CODE: typeof import('react-native-purchases').PURCHASES_ERROR_CODE | null = null;

// Check if we're in a native environment where RevenueCat can work
const isNativeModuleAvailable = Platform.OS !== 'web';

if (isNativeModuleAvailable) {
  try {
    const RNPurchases = require('react-native-purchases');
    Purchases = RNPurchases.default;
    LOG_LEVEL = RNPurchases.LOG_LEVEL;
    PURCHASES_ERROR_CODE = RNPurchases.PURCHASES_ERROR_CODE;
  } catch (e) {
    console.warn('RevenueCat native module not available. Make sure you are using a development build.');
  }
}

// Type imports for TypeScript
import type { CustomerInfo, PurchasesOfferings } from 'react-native-purchases';

// Constants for entitlements
export const ENTITLEMENT_ID = 'Route Roo Pro';

// Package identifiers
export const PACKAGE_IDS = {
  WEEKLY: '$rc_weekly',
  MONTHLY: '$rc_monthly',
  YEARLY: '$rc_annual',
} as const;

interface RevenueCatContextType {
  // State
  isInitialized: boolean;
  isPro: boolean;
  customerInfo: CustomerInfo | null;
  offerings: PurchasesOfferings | null;
  isLoading: boolean;
  error: string | null;

  // Methods
  refreshCustomerInfo: () => Promise<CustomerInfo | null>;
  restorePurchases: () => Promise<CustomerInfo | null>;
  purchasePackage: (packageId: string) => Promise<boolean>;
  getOfferings: () => Promise<PurchasesOfferings | null>;
  setUserID: (userId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const RevenueCatContext = createContext<RevenueCatContextType | undefined>(undefined);

interface RevenueCatProviderProps {
  children: ReactNode;
}

export function RevenueCatProvider({ children }: RevenueCatProviderProps) {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offerings, setOfferings] = useState<PurchasesOfferings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user has pro entitlement
  const checkProStatus = useCallback((info: CustomerInfo) => {
    const hasProEntitlement = typeof info.entitlements.active[ENTITLEMENT_ID] !== 'undefined';
    setIsPro(hasProEntitlement);
    return hasProEntitlement;
  }, []);

  // Initialize RevenueCat SDK
  useEffect(() => {
    let isMounted = true;

    const initializeRevenueCat = async () => {
      try {
        // Check if native module is available
        if (!Purchases) {
          console.warn('RevenueCat: Native module not available. Using development build required.');
          if (isMounted) {
            setError('RevenueCat requires a development build');
            setIsLoading(false);
          }
          return;
        }

        const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY;

        if (!apiKey) {
          console.warn('RevenueCat API key not configured');
          if (isMounted) {
            setError('RevenueCat API key not configured');
            setIsLoading(false);
          }
          return;
        }

        // Skip initialization on web
        if (Platform.OS === 'web') {
          console.log('RevenueCat: Skipping initialization on web platform');
          if (isMounted) setIsLoading(false);
          return;
        }

        // Check if already configured to avoid duplicate initialization
        const alreadyConfigured = await Purchases.isConfigured();
        if (alreadyConfigured) {
          console.log('RevenueCat: Already configured, skipping initialization');
          if (isMounted) {
            setIsInitialized(true);
            // Still fetch customer info
            try {
              const info = await Purchases.getCustomerInfo();
              if (isMounted) {
                setCustomerInfo(info);
                checkProStatus(info);
              }
              const offeringsData = await Purchases.getOfferings();
              if (isMounted) setOfferings(offeringsData);
            } catch (fetchErr) {
              console.error('Error fetching RevenueCat data:', fetchErr);
            }
            setIsLoading(false);
          }
          return;
        }

        // Enable debug logs in development
        if (__DEV__ && LOG_LEVEL) {
          Purchases.setLogLevel(LOG_LEVEL.DEBUG);
        }

        // Configure the SDK
        Purchases.configure({
          apiKey,
          appUserID: null, // Anonymous ID initially
        });

        if (isMounted) setIsInitialized(true);

        // Get initial customer info
        const info = await Purchases.getCustomerInfo();
        if (isMounted) {
          setCustomerInfo(info);
          checkProStatus(info);
        }

        // Get offerings
        const offeringsData = await Purchases.getOfferings();
        if (isMounted) setOfferings(offeringsData);

        if (isMounted) setError(null);
      } catch (err) {
        console.error('RevenueCat initialization error:', err);
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to initialize RevenueCat');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    initializeRevenueCat();

    return () => {
      isMounted = false;
    };
  }, [checkProStatus]);

  // Listen for customer info updates
  useEffect(() => {
    if (!isInitialized || Platform.OS === 'web' || !Purchases) return;

    const customerInfoListener = (info: CustomerInfo) => {
      setCustomerInfo(info);
      checkProStatus(info);
    };

    Purchases.addCustomerInfoUpdateListener(customerInfoListener);

    return () => {
      Purchases?.removeCustomerInfoUpdateListener(customerInfoListener);
    };
  }, [isInitialized, checkProStatus]);

  // Refresh customer info when app comes to foreground
  useEffect(() => {
    if (!isInitialized || Platform.OS === 'web' || !Purchases) return;

    const handleAppStateChange = async (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && Purchases) {
        try {
          const info = await Purchases.getCustomerInfo();
          setCustomerInfo(info);
          checkProStatus(info);
        } catch (err) {
          console.error('Error refreshing customer info:', err);
        }
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
    };
  }, [isInitialized, checkProStatus]);

  // Refresh customer info
  const refreshCustomerInfo = useCallback(async (): Promise<CustomerInfo | null> => {
    if (!isInitialized || Platform.OS === 'web' || !Purchases) return null;

    try {
      const info = await Purchases.getCustomerInfo();
      setCustomerInfo(info);
      checkProStatus(info);
      return info;
    } catch (err) {
      console.error('Error refreshing customer info:', err);
      return null;
    }
  }, [isInitialized, checkProStatus]);

  // Restore purchases
  const restorePurchases = useCallback(async (): Promise<CustomerInfo | null> => {
    if (!isInitialized || Platform.OS === 'web' || !Purchases) return null;

    try {
      setIsLoading(true);
      const info = await Purchases.restorePurchases();
      setCustomerInfo(info);
      checkProStatus(info);
      return info;
    } catch (err) {
      console.error('Error restoring purchases:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, checkProStatus]);

  // Purchase a package
  const purchasePackage = useCallback(async (packageId: string): Promise<boolean> => {
    if (!isInitialized || Platform.OS === 'web' || !offerings?.current || !Purchases) return false;

    try {
      setIsLoading(true);

      // Find the package in the current offering
      const pkg = offerings.current.availablePackages.find(
        p => p.identifier === packageId
      );

      if (!pkg) {
        throw new Error(`Package ${packageId} not found in current offering`);
      }

      const { customerInfo: newInfo } = await Purchases.purchasePackage(pkg);
      setCustomerInfo(newInfo);
      const hasEntitlement = checkProStatus(newInfo);

      return hasEntitlement;
    } catch (err: unknown) {
      const error = err as { code?: string; message?: string };
      if (PURCHASES_ERROR_CODE && error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) {
        console.log('User cancelled the purchase');
        return false;
      }
      console.error('Purchase error:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, offerings, checkProStatus]);

  // Get offerings
  const getOfferingsFunc = useCallback(async (): Promise<PurchasesOfferings | null> => {
    if (!isInitialized || Platform.OS === 'web' || !Purchases) return null;

    try {
      const offeringsData = await Purchases.getOfferings();
      setOfferings(offeringsData);
      return offeringsData;
    } catch (err) {
      console.error('Error getting offerings:', err);
      return null;
    }
  }, [isInitialized]);

  // Set user ID (for logged-in users)
  const setUserID = useCallback(async (userId: string): Promise<void> => {
    if (!isInitialized || Platform.OS === 'web' || !Purchases) return;

    try {
      const { customerInfo: newInfo } = await Purchases.logIn(userId);
      setCustomerInfo(newInfo);
      checkProStatus(newInfo);
    } catch (err) {
      console.error('Error setting user ID:', err);
      throw err;
    }
  }, [isInitialized, checkProStatus]);

  // Logout (for when user signs out)
  const logout = useCallback(async (): Promise<void> => {
    if (!isInitialized || Platform.OS === 'web' || !Purchases) return;

    try {
      const newInfo = await Purchases.logOut();
      setCustomerInfo(newInfo);
      checkProStatus(newInfo);
    } catch (err) {
      console.error('Error logging out from RevenueCat:', err);
      throw err;
    }
  }, [isInitialized, checkProStatus]);

  const value: RevenueCatContextType = {
    isInitialized,
    isPro,
    customerInfo,
    offerings,
    isLoading,
    error,
    refreshCustomerInfo,
    restorePurchases,
    purchasePackage,
    getOfferings: getOfferingsFunc,
    setUserID,
    logout,
  };

  return (
    <RevenueCatContext.Provider value={value}>
      {children}
    </RevenueCatContext.Provider>
  );
}

// Hook to use RevenueCat context
export function useRevenueCat(): RevenueCatContextType {
  const context = useContext(RevenueCatContext);
  if (context === undefined) {
    throw new Error('useRevenueCat must be used within a RevenueCatProvider');
  }
  return context;
}

// Hook to check subscription status
export function useSubscriptionStatus() {
  const { isPro, customerInfo, isLoading, refreshCustomerInfo } = useRevenueCat();

  const entitlement = customerInfo?.entitlements.active[ENTITLEMENT_ID];

  return {
    isPro,
    isLoading,
    expirationDate: entitlement?.expirationDate,
    productIdentifier: entitlement?.productIdentifier,
    willRenew: entitlement?.willRenew,
    isActive: entitlement?.isActive,
    refreshStatus: refreshCustomerInfo,
  };
}

export default RevenueCatProvider;
