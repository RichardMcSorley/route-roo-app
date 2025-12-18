import { View, Text, StyleSheet } from "react-native";
import { MapPin, Clock, Route } from "lucide-react-native";

interface RouteStatsProps {
  stopCount: number;
  totalDistance?: number;
  estimatedDuration?: number;
}

export function RouteStats({
  stopCount,
  totalDistance,
  estimatedDuration,
}: RouteStatsProps) {
  const distanceMiles = totalDistance ? (totalDistance * 0.000621371).toFixed(1) : null;
  const durationMin = estimatedDuration ? Math.round(estimatedDuration / 60) : null;

  return (
    <View style={styles.container}>
      <View style={styles.stat}>
        <MapPin size={20} color="#9CA3AF" />
        <Text style={styles.statValue}>{stopCount}</Text>
        <Text style={styles.statLabel}>stops</Text>
      </View>

      {distanceMiles && (
        <View style={styles.stat}>
          <Route size={20} color="#9CA3AF" />
          <Text style={styles.statValue}>{distanceMiles}</Text>
          <Text style={styles.statLabel}>mi</Text>
        </View>
      )}

      {durationMin && (
        <View style={styles.stat}>
          <Clock size={20} color="#9CA3AF" />
          <Text style={styles.statValue}>{durationMin}</Text>
          <Text style={styles.statLabel}>min</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 16,
    paddingHorizontal: 24,
    backgroundColor: "#0F172A",
    borderRadius: 12,
    marginVertical: 16,
  },
  stat: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#F9FAFB",
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
});
