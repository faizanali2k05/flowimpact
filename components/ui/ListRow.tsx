import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "@/lib/theme";
import { Avatar } from "./Avatar";

type Props = {
  title: string;
  subtitle?: string;
  avatarName?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
};

export function ListRow({ title, subtitle, avatarName, left, right, onPress }: Props) {
  const content = (
    <View style={styles.row}>
      {left ?? (avatarName ? <Avatar name={avatarName} /> : null)}
      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );

  if (!onPress) return <View style={styles.wrap}>{content}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.wrap, { opacity: pressed ? 0.78 : 1 }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: spacing.md
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  copy: { flex: 1 },
  title: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "800"
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2
  }
});
