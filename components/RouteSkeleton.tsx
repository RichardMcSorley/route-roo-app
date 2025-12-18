import { View, StyleSheet } from "react-native";

export function RouteSkeleton() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.shimmer} />
        <View style={[styles.shimmer, styles.small]} />
      </View>
      <View style={styles.divider} />
      <View style={styles.stats}>
        <View style={[styles.shimmer, styles.tiny]} />
        <View style={[styles.shimmer, styles.tiny]} />
        <View style={[styles.shimmer, styles.tiny]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    marginBottom: 12,
  },
  shimmer: {
    height: 20,
    backgroundColor: "#E5E7EB",
    borderRadius: 4,
    marginBottom: 8,
  },
  small: {
    width: "60%",
  },
  tiny: {
    width: 80,
    height: 16,
  },
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 12,
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
