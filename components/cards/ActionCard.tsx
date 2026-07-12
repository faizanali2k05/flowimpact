import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing, toneColors } from "@/lib/theme";
import type { DashboardAction } from "@/types/gympro";

export function ActionCard({ title, subtitle, href, icon, tone }: DashboardAction) {
  const palette = toneColors[tone];

  return (
    <Link href={href as never} asChild>
      <Pressable style={({ pressed }) => [styles.card, { opacity: pressed ? 0.78 : 1 }]}>
        <View style={[styles.iconBox, { backgroundColor: palette.wash, borderColor: palette.line }]}>
          <Ionicons color={palette.ink} name={icon} size={22} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        <Ionicons color={colors.muted} name="chevron-forward" size={18} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 86,
    padding: spacing.md
  },
  iconBox: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    height: 46,
    justifyContent: "center",
    width: 46
  },
  copy: {
    flex: 1
  },
  title: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3
  }
});
