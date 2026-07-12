import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { colors, spacing, toneColors } from "@/lib/theme";

type Props = {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: keyof typeof toneColors;
  onPress?: () => void;
  style?: ViewStyle;
};

export function AppButton({ label, icon, tone = "orange", onPress, style }: Props) {
  const palette = toneColors[tone];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.ink, opacity: pressed ? 0.8 : 1 },
        style
      ]}
    >
      {icon ? <Ionicons color={colors.surface} name={icon} size={18} /> : null}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.lg
  },
  label: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: "800"
  }
});
