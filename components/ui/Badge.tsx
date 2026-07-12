import { StyleSheet, Text, View } from "react-native";
import { toneColors } from "@/lib/theme";

type Tone = keyof typeof toneColors;

const statusTone: Record<string, Tone> = {
  paid: "green",
  active: "green",
  unpaid: "amber",
  frozen: "blue",
  overdue: "red",
  inactive: "slate",
  waived: "purple"
};

export function Badge({ label, tone }: { label: string; tone?: Tone }) {
  const palette = toneColors[tone ?? statusTone[label.toLowerCase()] ?? "slate"];
  return (
    <View style={[styles.badge, { backgroundColor: palette.wash, borderColor: palette.line }]}>
      <Text style={[styles.text, { color: palette.ink }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3
  },
  text: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
    textTransform: "capitalize"
  }
});
