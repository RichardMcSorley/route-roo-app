import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { X, Calendar, Copy, ChevronRight } from "lucide-react-native";
import { Theme } from "@/constants/Theme";
import DateTimePicker from "@react-native-community/datetimepicker";

interface CreateRouteModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (data: {
    name: string;
    date: Date;
    copyFromRouteId?: string;
  }) => void;
  isCreating?: boolean;
  pastRoutes?: Array<{ _id: string; name: string; createdAt: number }>;
}

export function CreateRouteModal({
  visible,
  onClose,
  onConfirm,
  isCreating = false,
  pastRoutes = [],
}: CreateRouteModalProps) {
  const [routeName, setRouteName] = useState("");
  const [selectedDate, setSelectedDate] = useState<"today" | "tomorrow" | "custom">("tomorrow");
  const [customDate, setCustomDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [copyFromRoute, setCopyFromRoute] = useState<string | undefined>();

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const getSelectedDateObject = () => {
    switch (selectedDate) {
      case "today":
        return today;
      case "tomorrow":
        return tomorrow;
      case "custom":
        return customDate;
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const handleConfirm = () => {
    onConfirm({
      name: routeName.trim() || formatDate(getSelectedDateObject()),
      date: getSelectedDateObject(),
      copyFromRouteId: copyFromRoute,
    });
  };

  const handleClose = () => {
    setRouteName("");
    setSelectedDate("tomorrow");
    setCopyFromRoute(undefined);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container} edges={["top"]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleClose}
            disabled={isCreating}
          >
            <X size={24} color={Theme.colors.text.secondary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create route</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Route Name */}
          <View style={styles.section}>
            <Text style={styles.label}>Route name (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Wednesday"
              placeholderTextColor={Theme.colors.text.muted}
              value={routeName}
              onChangeText={setRouteName}
              editable={!isCreating}
            />
          </View>

          {/* Date Selection */}
          <View style={styles.section}>
            <Text style={styles.label}>Select date</Text>

            {/* Today */}
            <TouchableOpacity
              style={[
                styles.dateOption,
                styles.dateOptionFirst,
                selectedDate === "today" && styles.dateOptionActive,
              ]}
              onPress={() => setSelectedDate("today")}
              disabled={isCreating}
            >
              <View style={styles.dateOptionLeft}>
                <Calendar
                  size={20}
                  color={
                    selectedDate === "today"
                      ? Theme.colors.accent.cyan
                      : Theme.colors.text.tertiary
                  }
                />
                <View style={styles.dateOptionText}>
                  <Text style={styles.dateOptionLabel}>Today</Text>
                  <Text style={styles.dateOptionDate}>{formatDate(today)}</Text>
                </View>
              </View>
              <View
                style={[
                  styles.radio,
                  selectedDate === "today" && styles.radioActive,
                ]}
              >
                {selectedDate === "today" && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>

            {/* Tomorrow */}
            <TouchableOpacity
              style={[
                styles.dateOption,
                selectedDate === "tomorrow" && styles.dateOptionActive,
              ]}
              onPress={() => setSelectedDate("tomorrow")}
              disabled={isCreating}
            >
              <View style={styles.dateOptionLeft}>
                <Calendar
                  size={20}
                  color={
                    selectedDate === "tomorrow"
                      ? Theme.colors.accent.cyan
                      : Theme.colors.text.tertiary
                  }
                />
                <View style={styles.dateOptionText}>
                  <Text style={styles.dateOptionLabel}>Tomorrow</Text>
                  <Text style={styles.dateOptionDate}>{formatDate(tomorrow)}</Text>
                </View>
              </View>
              <View
                style={[
                  styles.radio,
                  selectedDate === "tomorrow" && styles.radioActive,
                ]}
              >
                {selectedDate === "tomorrow" && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>

            {/* Pick a date */}
            <TouchableOpacity
              style={[
                styles.dateOption,
                styles.dateOptionLast,
                selectedDate === "custom" && styles.dateOptionActive,
              ]}
              onPress={() => {
                setSelectedDate("custom");
                setShowDatePicker(true);
              }}
              disabled={isCreating}
            >
              <View style={styles.dateOptionLeft}>
                <Calendar
                  size={20}
                  color={
                    selectedDate === "custom"
                      ? Theme.colors.accent.cyan
                      : Theme.colors.text.tertiary
                  }
                />
                <View style={styles.dateOptionText}>
                  <Text style={styles.dateOptionLabel}>Pick a date</Text>
                  {selectedDate === "custom" && (
                    <Text style={styles.dateOptionDate}>
                      {formatDate(customDate)}
                    </Text>
                  )}
                </View>
              </View>
              <ChevronRight size={20} color={Theme.colors.text.tertiary} />
            </TouchableOpacity>
          </View>

          {/* Quick Start Options */}
          {pastRoutes.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>Quick start options</Text>
              <TouchableOpacity
                style={[
                  styles.quickOption,
                  copyFromRoute && styles.quickOptionActive,
                ]}
                onPress={() =>
                  setCopyFromRoute(copyFromRoute ? undefined : pastRoutes[0]._id)
                }
                disabled={isCreating}
              >
                <View style={styles.quickOptionLeft}>
                  <Copy size={20} color={Theme.colors.text.tertiary} />
                  <Text style={styles.quickOptionLabel}>
                    Pick past stops to carry over
                  </Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    copyFromRoute && styles.checkboxActive,
                  ]}
                >
                  {copyFromRoute && <View style={styles.checkmark} />}
                </View>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Confirm Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.confirmButton, isCreating && styles.confirmButtonDisabled]}
            onPress={handleConfirm}
            disabled={isCreating}
            activeOpacity={0.8}
          >
            <Text style={styles.confirmButtonText}>
              {isCreating ? "Creating..." : "Confirm"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Date Picker */}
        {showDatePicker && (
          <DateTimePicker
            value={customDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, date) => {
              setShowDatePicker(Platform.OS === "ios");
              if (date) {
                setCustomDate(date);
              }
            }}
            minimumDate={new Date()}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border.subtle,
  },
  closeButton: {
    padding: Theme.spacing.xs,
  },
  headerTitle: {
    fontSize: Theme.typography.fontSize.xl,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: Theme.spacing.lg,
  },
  section: {
    marginTop: Theme.spacing['2xl'],
  },
  label: {
    fontSize: Theme.typography.fontSize.sm,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.tertiary,
    marginBottom: Theme.spacing.md,
  },
  input: {
    backgroundColor: Theme.colors.background.tertiary,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    borderRadius: Theme.borderRadius.lg,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.lg,
    fontSize: Theme.typography.fontSize.base,
    color: Theme.colors.text.primary,
  },
  dateOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Theme.colors.background.tertiary,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
    borderTopWidth: 0,
  },
  dateOptionFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: Theme.borderRadius.lg,
    borderTopRightRadius: Theme.borderRadius.lg,
  },
  dateOptionLast: {
    borderBottomLeftRadius: Theme.borderRadius.lg,
    borderBottomRightRadius: Theme.borderRadius.lg,
  },
  dateOptionActive: {
    backgroundColor: Theme.colors.background.elevated,
    borderColor: Theme.colors.accent.cyan,
  },
  dateOptionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Theme.spacing.md,
    flex: 1,
  },
  dateOptionText: {
    flex: 1,
  },
  dateOptionLabel: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  dateOptionDate: {
    fontSize: Theme.typography.fontSize.sm,
    color: Theme.colors.text.tertiary,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Theme.colors.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: {
    borderColor: Theme.colors.accent.cyan,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Theme.colors.accent.cyan,
  },
  quickOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Theme.colors.background.tertiary,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border.default,
  },
  quickOptionActive: {
    backgroundColor: Theme.colors.background.elevated,
    borderColor: Theme.colors.accent.cyan,
  },
  quickOptionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: Theme.spacing.md,
    flex: 1,
  },
  quickOptionLabel: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.medium,
    color: Theme.colors.text.primary,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Theme.colors.border.default,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    backgroundColor: Theme.colors.accent.cyan,
    borderColor: Theme.colors.accent.cyan,
  },
  checkmark: {
    width: 12,
    height: 12,
    borderRadius: 3,
    backgroundColor: Theme.colors.text.primary,
  },
  footer: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border.subtle,
  },
  confirmButton: {
    backgroundColor: Theme.colors.accent.cyan,
    paddingVertical: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    alignItems: "center",
    ...Theme.shadows.glow,
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    fontSize: Theme.typography.fontSize.base,
    fontWeight: Theme.typography.fontWeight.semibold,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.letterSpacing.wide,
  },
});
