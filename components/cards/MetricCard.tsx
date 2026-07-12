import { StyleSheet, Text, View } from "react-native";
import { spacing, toneColors } from "@/lib/theme";
import type { DashboardMetric } from "@/types/gympro";

export function MetricCard({ label, value, tone }: DashboardMetric) {
  const palette = toneColors[tone];

  return (
    <View style={[styles.card, { backgroundColor: palette.wash, borderColor: palette.line }]}>
      <Text style={[styles.value, { color: palette.ink }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minHeight: 88,
    minWidth: 96,
    padding: spacing.md
  },
  value: {
    fontSize: 24,
    fontWeight: "900",
    lineHeight: 28
  },
  label: {
    color: "#626267",
    fontSize: 12,
    fontWeight: "700",
    marginTop: spacing.xs
  }
});
