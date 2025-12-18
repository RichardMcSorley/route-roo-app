import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

interface ProgressTrackerProps {
  completed: number;
  failed: number;
  total: number;
}

export function ProgressTracker({ completed, failed, total }: ProgressTrackerProps) {
  const remaining = total - completed - failed;
  const completedPercent = total > 0 ? (completed / total) * 100 : 0;
  const failedPercent = total > 0 ? (failed / total) * 100 : 0;

  return (
    <View style={styles.container}>
      {/* Compact Glass Card */}
      <View style={styles.glassCard}>
        {/* Inline Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{completed}</Text>
            <Text style={[styles.statLabel, { color: "#00FFA3" }]}>Done</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statItem}>
            <Text style={styles.statValue}>{remaining}</Text>
            <Text style={[styles.statLabel, { color: "#FFB800" }]}>Left</Text>
          </View>

          {/* Progress bar - inline */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBarTrack}>
              {/* Delivered fill */}
              {completedPercent > 0 && (
                <LinearGradient
                  colors={["#00FFA3", "#00D17A"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${completedPercent}%`,
                      borderTopLeftRadius: 6,
                      borderBottomLeftRadius: 6,
                      borderTopRightRadius: failedPercent === 0 && completedPercent === 100 ? 6 : 0,
                      borderBottomRightRadius: failedPercent === 0 && completedPercent === 100 ? 6 : 0,
                    },
                  ]}
                />
              )}

              {/* Failed fill */}
              {failedPercent > 0 && (
                <LinearGradient
                  colors={["#FF4D6D", "#C72A44"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${failedPercent}%`,
                      left: `${completedPercent}%`,
                      borderTopRightRadius: 6,
                      borderBottomRightRadius: 6,
                    },
                  ]}
                />
              )}
            </View>
            <Text style={styles.percentageText}>
              {Math.round(completedPercent + failedPercent)}%
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  glassCard: {
    backgroundColor: "rgba(26, 28, 40, 0.9)",
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.06)",
    paddingVertical: 16,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
  },
  statItem: {
    alignItems: "center",
    gap: 5,
  },
  statValue: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },
  statLabel: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  statDivider: {
    width: 1.5,
    height: 36,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },
  progressContainer: {
    flex: 1,
    gap: 7,
  },
  progressBarTrack: {
    height: 14,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 7,
    position: "relative",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  progressBarFill: {
    position: "absolute",
    top: 0,
    height: "100%",
    shadowColor: "#00FFA3",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  percentageText: {
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.45)",
    textAlign: "right",
    letterSpacing: 0.5,
  },
});
