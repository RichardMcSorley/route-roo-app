import { View, Text, StyleSheet, TouchableOpacity, Image } from "react-native";
import { User, Settings as SettingsIcon } from "lucide-react-native";
import { Theme } from "@/constants/Theme";
import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useRevenueCat } from "@/app/providers/RevenueCatProvider";

interface ProfileHeaderProps {
  onSettingsPress?: () => void;
  hideSettings?: boolean;
}

export function ProfileHeader({ onSettingsPress, hideSettings }: ProfileHeaderProps) {
  const { user } = useUser();
  const router = useRouter();
  const { isPro } = useRevenueCat();

  const handleSettingsPress = () => {
    if (onSettingsPress) {
      onSettingsPress();
    } else {
      router.push("/(tabs)/settings");
    }
  };

  return (
    <View style={styles.container}>
      {/* User Info */}
      <View style={styles.userInfo}>
        <View style={styles.avatar}>
          {user?.imageUrl ? (
            <Image
              source={{ uri: user.imageUrl }}
              style={styles.avatarImage}
            />
          ) : (
            <User size={24} color={Theme.colors.accent.cyan} />
          )}
        </View>
        <View style={styles.userDetails}>
          <Text style={styles.userName}>
            {user?.fullName || user?.firstName || "User"}
          </Text>
          <Text style={styles.userEmail}>
            {user?.primaryEmailAddress?.emailAddress}
          </Text>
          <Text style={[styles.userPlan, isPro && styles.userPlanPro]}>
            {isPro ? "Route Roo Pro" : "Free plan"}
          </Text>
        </View>
      </View>

      {/* Actions */}
      {!hideSettings && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleSettingsPress}
            activeOpacity={0.7}
          >
            <SettingsIcon size={22} color={Theme.colors.text.secondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Subscribe CTA (Optional - can be shown based on plan) */}
      {/* <TouchableOpacity style={styles.subscribeButton} activeOpacity={0.8}>
        <Text style={styles.subscribeButtonText}>⚡ Subscribe</Text>
      </TouchableOpacity> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Theme.colors.background.secondary,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.accent.cyan + "20",
    borderWidth: 2,
    borderColor: Theme.colors.accent.cyan,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Theme.spacing.md,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.text.tertiary,
    marginBottom: 2,
  },
  userPlan: {
    fontSize: Theme.typography.fontSize.xs,
    color: Theme.colors.text.muted,
  },
  userPlanPro: {
    color: Theme.colors.accent.cyan,
  },
  actions: {
    flexDirection: "row",
    gap: Theme.spacing.xs,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.background.tertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  subscribeButton: {
    backgroundColor: Theme.colors.accent.cyan,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.borderRadius.md,
    marginTop: Theme.spacing.md,
    alignSelf: "flex-start",
  },
  subscribeButtonText: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
});
