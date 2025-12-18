import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/clerk-expo";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { LogOut, MapPin, Truck, Crown, Sparkles, ChevronRight, RefreshCw } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { Theme } from "@/constants/Theme";
import { ProfileHeader } from "@/components/ProfileHeader";
import { useSubscriptionStatus } from "@/app/providers/RevenueCatProvider";
import { useSubscription } from "@/hooks/useSubscription";

export default function SettingsScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const preferences = useQuery(api.users.getPreferences);
  const updatePreferences = useMutation(api.users.updatePreferences);

  // Subscription hooks
  const { isPro, expirationDate, willRenew, isLoading: subscriptionLoading } = useSubscriptionStatus();
  const { showPaywall, showCustomerCenter, restorePurchases, isLoading: actionLoading } = useSubscription();

  const handleSubscriptionPress = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (isPro) {
      await showCustomerCenter();
    } else {
      await showPaywall();
    }
  };

  const handleRestorePurchases = async () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    await restorePurchases();
  };

  const handleSignOut = () => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm("Are you sure you want to sign out?");
      if (confirmed) {
        performSignOut();
      }
    } else {
      Alert.alert(
        "Sign Out",
        "Are you sure you want to sign out?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Sign Out",
            style: "destructive",
            onPress: performSignOut,
          },
        ]
      );
    }
  };

  const performSignOut = async () => {
    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await signOut();
    } catch (error) {
      console.error("Sign out error:", error);
      if (Platform.OS === "web") {
        window.alert("Failed to sign out");
      } else {
        Alert.alert("Error", "Failed to sign out");
      }
    }
  };

  const updateNavigationApp = async (app: string) => {
    try {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      await updatePreferences({ navigationApp: app });
    } catch (error) {
      console.error("Error updating navigation app:", error);
    }
  };

  const updateStopTime = async (minutes: number) => {
    try {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      await updatePreferences({ defaultStopTime: minutes });
    } catch (error) {
      console.error("Error updating stop time:", error);
    }
  };

  const updateVehicleType = async (type: string) => {
    try {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      await updatePreferences({ vehicleType: type });
    } catch (error) {
      console.error("Error updating vehicle type:", error);
    }
  };

  const getNavigationAppDisplay = (app: string | undefined) => {
    switch (app) {
      case "apple":
        return "Apple Maps";
      case "google":
        return "Google Maps";
      case "waze":
        return "Waze";
      default:
        return "Google Maps";
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Profile Header */}
      <ProfileHeader hideSettings />

      <ScrollView style={styles.container}>

      {/* Subscription Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>SUBSCRIPTION</Text>

        {/* Subscription Status */}
        <TouchableOpacity
          style={[styles.settingRow, styles.firstRow, isPro && styles.lastRow]}
          onPress={handleSubscriptionPress}
          disabled={subscriptionLoading || actionLoading}
        >
          <View style={styles.settingIcon}>
            {isPro ? (
              <Crown size={20} color={Theme.colors.status.success} />
            ) : (
              <Sparkles size={20} color={Theme.colors.accent.cyan} />
            )}
          </View>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>
              {isPro ? "Route Roo Pro" : "Upgrade to Pro"}
            </Text>
            <Text style={styles.settingDescription}>
              {subscriptionLoading
                ? "Loading..."
                : isPro
                ? expirationDate
                  ? `${willRenew ? "Renews" : "Expires"} ${new Date(expirationDate).toLocaleDateString()}`
                  : "Manage your subscription"
                : "Unlock unlimited routes & features"}
            </Text>
          </View>
          {isPro ? (
            <View style={styles.proBadge}>
              <Text style={styles.proBadgeText}>Active</Text>
            </View>
          ) : (
            <ChevronRight size={20} color={Theme.colors.text.tertiary} />
          )}
        </TouchableOpacity>

        {/* Restore Purchases - only show for non-pro users */}
        {!isPro && (
          <TouchableOpacity
            style={[styles.settingRow, styles.lastRow]}
            onPress={handleRestorePurchases}
            disabled={actionLoading}
          >
            <View style={styles.settingIcon}>
              <RefreshCw size={20} color={Theme.colors.text.tertiary} />
            </View>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Restore Purchases</Text>
              <Text style={styles.settingDescription}>
                Restore previous subscriptions
              </Text>
            </View>
          </TouchableOpacity>
        )}
      </View>

      {/* Route Preferences */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>ROUTE PREFERENCES</Text>

        {/* Default stop time */}
        <TouchableOpacity
          style={[styles.settingRow, styles.firstRow]}
          onPress={() => {
            if (Platform.OS !== "web") {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            if (Platform.OS === "web") {
              const choice = window.prompt(
                "Choose default stop time:\n1. 1 minute\n2. 2 minutes\n3. 3 minutes\n4. 5 minutes\n5. 10 minutes\n6. 15 minutes\n\nEnter number (1-6):"
              );
              switch (choice) {
                case "1":
                  updateStopTime(1);
                  break;
                case "2":
                  updateStopTime(2);
                  break;
                case "3":
                  updateStopTime(3);
                  break;
                case "4":
                  updateStopTime(5);
                  break;
                case "5":
                  updateStopTime(10);
                  break;
                case "6":
                  updateStopTime(15);
                  break;
              }
            } else {
              Alert.alert(
                "Default Stop Time",
                "Choose the average time spent at each stop",
                [
                  {
                    text: "1 minute",
                    onPress: () => updateStopTime(1),
                  },
                  {
                    text: "2 minutes",
                    onPress: () => updateStopTime(2),
                  },
                  {
                    text: "3 minutes",
                    onPress: () => updateStopTime(3),
                  },
                  {
                    text: "5 minutes",
                    onPress: () => updateStopTime(5),
                  },
                  {
                    text: "10 minutes",
                    onPress: () => updateStopTime(10),
                  },
                  {
                    text: "15 minutes",
                    onPress: () => updateStopTime(15),
                  },
                  { text: "Cancel", style: "cancel" },
                ]
              );
            }
          }}
        >
          <View style={styles.settingIcon}>
            <MapPin size={20} color={Theme.colors.text.tertiary} />
          </View>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Default Stop Time</Text>
            <Text style={styles.settingDescription}>
              Average time spent at each stop
            </Text>
          </View>
          <Text style={styles.settingValue}>
            {preferences?.defaultStopTime || 1} min
          </Text>
        </TouchableOpacity>

        {/* Vehicle type */}
        <TouchableOpacity
          style={[styles.settingRow, styles.lastRow]}
          onPress={() => {
            if (Platform.OS !== "web") {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            if (Platform.OS === "web") {
              const choice = window.prompt(
                "Choose your vehicle type:\n1. Car\n2. Truck\n3. Van\n4. Electric Vehicle\n5. Bike\n6. Motorcycle\n\nEnter number (1-6):"
              );
              switch (choice) {
                case "1":
                  updateVehicleType("car");
                  break;
                case "2":
                  updateVehicleType("truck");
                  break;
                case "3":
                  updateVehicleType("van");
                  break;
                case "4":
                  updateVehicleType("electric");
                  break;
                case "5":
                  updateVehicleType("bike");
                  break;
                case "6":
                  updateVehicleType("motorcycle");
                  break;
              }
            } else {
              Alert.alert(
                "Vehicle Type",
                "Choose your vehicle type for route optimization",
                [
                  {
                    text: "Car",
                    onPress: () => updateVehicleType("car"),
                  },
                  {
                    text: "Truck",
                    onPress: () => updateVehicleType("truck"),
                  },
                  {
                    text: "Van",
                    onPress: () => updateVehicleType("van"),
                  },
                  {
                    text: "Electric Vehicle",
                    onPress: () => updateVehicleType("electric"),
                  },
                  {
                    text: "Bike",
                    onPress: () => updateVehicleType("bike"),
                  },
                  {
                    text: "Motorcycle",
                    onPress: () => updateVehicleType("motorcycle"),
                  },
                  { text: "Cancel", style: "cancel" },
                ]
              );
            }
          }}
        >
          <View style={styles.settingIcon}>
            <Truck size={20} color={Theme.colors.text.tertiary} />
          </View>
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Vehicle Type</Text>
            <Text style={styles.settingDescription}>
              Used for route optimization
            </Text>
          </View>
          <Text style={styles.settingValue}>
            {preferences?.vehicleType === "electric"
              ? "Electric Vehicle"
              : preferences?.vehicleType
              ? preferences.vehicleType.charAt(0).toUpperCase() + preferences.vehicleType.slice(1)
              : "Car"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* App Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>APP SETTINGS</Text>

        {/* Navigation app */}
        <TouchableOpacity
          style={[styles.settingRow, styles.firstRow, styles.lastRow]}
          onPress={() => {
            if (Platform.OS !== "web") {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            if (Platform.OS === "web") {
              const choice = window.prompt(
                "Choose your preferred navigation app:\n1. Apple Maps\n2. Google Maps\n3. Waze\n\nEnter number (1-3):"
              );
              switch (choice) {
                case "1":
                  updateNavigationApp("apple");
                  break;
                case "2":
                  updateNavigationApp("google");
                  break;
                case "3":
                  updateNavigationApp("waze");
                  break;
              }
            } else {
              Alert.alert(
                "Navigation App",
                "Choose your preferred navigation app",
                [
                  {
                    text: "Apple Maps",
                    onPress: () => updateNavigationApp("apple"),
                  },
                  {
                    text: "Google Maps",
                    onPress: () => updateNavigationApp("google"),
                  },
                  {
                    text: "Waze",
                    onPress: () => updateNavigationApp("waze"),
                  },
                  { text: "Cancel", style: "cancel" },
                ]
              );
            }
          }}
        >
          <View style={styles.settingInfo}>
            <Text style={styles.settingLabel}>Navigation App</Text>
            <Text style={styles.settingDescription}>
              Default app for navigation
            </Text>
          </View>
          <Text style={styles.settingValue}>
            {getNavigationAppDisplay(preferences?.navigationApp)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Account Actions */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            if (Platform.OS !== "web") {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            handleSignOut();
          }}
        >
          <LogOut size={20} color={Theme.colors.status.error} />
          <Text style={[styles.actionButtonText, { color: Theme.colors.status.error }]}>
            Sign Out
          </Text>
        </TouchableOpacity>
      </View>

      {/* App Info */}
      <View style={styles.footer}>
        <Text style={styles.appVersion}>Version 1.0.0</Text>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  container: {
    flex: 1,
  },
  section: {
    marginBottom: Theme.spacing['3xl'],
  },
  sectionTitle: {
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.bold,
    color: Theme.colors.text.muted,
    textTransform: "uppercase",
    letterSpacing: Theme.typography.letterSpacing.wider,
    paddingHorizontal: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
    marginTop: Theme.spacing.sm,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Theme.colors.background.tertiary,
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.lg,
    marginHorizontal: Theme.spacing.lg,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: Theme.colors.border.default,
  },
  firstRow: {
    borderTopLeftRadius: Theme.borderRadius.lg,
    borderTopRightRadius: Theme.borderRadius.lg,
    borderTopWidth: 1,
  },
  lastRow: {
    borderBottomLeftRadius: Theme.borderRadius.lg,
    borderBottomRightRadius: Theme.borderRadius.lg,
  },
  middleRow: {
    borderRadius: 0,
  },
  settingIcon: {
    marginRight: Theme.spacing.md,
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
  },
  settingValue: {
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.accent.cyan,
    fontWeight: Theme.typography.fontWeight.semibold,
    marginLeft: Theme.spacing.md,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Theme.colors.background.tertiary,
    paddingVertical: Theme.spacing.lg,
    marginHorizontal: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    gap: Theme.spacing.sm,
    borderWidth: 1,
    borderColor: Theme.colors.status.error,
  },
  actionButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
  },
  footer: {
    alignItems: "center",
    paddingVertical: Theme.spacing['2xl'],
    paddingBottom: Theme.spacing['4xl'],
  },
  appVersion: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.text.muted,
    textAlign: "center",
    marginBottom: 4,
  },
  proBadge: {
    backgroundColor: Theme.colors.status.success,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.full,
  },
  proBadgeText: {
    color: "#FFF",
    fontSize: Theme.typography.fontSize.xs,
    fontWeight: Theme.typography.fontWeight.semibold,
  },
});
