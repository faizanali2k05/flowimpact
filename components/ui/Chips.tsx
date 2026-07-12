import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing, toneColors } from "@/lib/theme";

export type ChipOption = { label: string; value: string };

type Props = {
  options: ChipOption[];
  value: string | null;
  onChange: (value: string) => void;
};

export function Chips({ options, value, onChange }: Props) {
  return (
    <View style={styles.wrap}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected && { backgroundColor: toneColors.orange.wash, borderColor: colors.orange }]}
          >
            <Text style={[styles.label, selected && { color: colors.orange }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 8
  },
  label: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "700"
  }
});
