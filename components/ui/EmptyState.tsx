import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/lib/theme";

export function EmptyState({ icon = "file-tray-outline", title, body }: { icon?: keyof typeof Ionicons.glyphMap; title: string; body?: string }) {
  return (
    <View style={styles.wrap}>
      <Ionicons color={colors.muted} name={icon} size={30} />
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderStyle: "dashed",
    borderWidth: 1,
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl
  },
  title: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "800"
  },
  body: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center"
  }
});
