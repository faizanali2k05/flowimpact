import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { relativeDay } from "@/lib/format";
import { actions, useStore } from "@/lib/store";
import { colors, spacing, toneColors } from "@/lib/theme";
import type { AppNotification } from "@/lib/store";

const kindIcon: Record<AppNotification["kind"], keyof typeof Ionicons.glyphMap> = {
  fee: "card-outline",
  assignment: "git-merge-outline",
  progress: "trending-up-outline",
  system: "information-circle-outline",
  ai: "sparkles-outline"
};

const kindTone: Record<AppNotification["kind"], keyof typeof toneColors> = {
  fee: "orange",
  assignment: "purple",
  progress: "green",
  system: "slate",
  ai: "amber"
};

export default function NotificationsScreen() {
  const notifications = useStore((s) => s.notifications);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <AppScreen
      eyebrow="Notifications"
      title="Gym updates"
      subtitle={unread > 0 ? `${unread} unread update${unread > 1 ? "s" : ""}.` : "You're all caught up."}
      right={unread > 0 ? <AppButton icon="checkmark-done" label="Read all" tone="slate" onPress={actions.markAllNotificationsRead} style={styles.btn} /> : undefined}
    >
      {notifications.length === 0 ? (
        <EmptyState icon="notifications-outline" title="No notifications" />
      ) : (
        <View style={styles.list}>
          {notifications.map((ntf) => {
            const palette = toneColors[kindTone[ntf.kind]];
            return (
              <Pressable key={ntf.id} onPress={() => actions.markNotificationRead(ntf.id)} style={[styles.row, !ntf.read && styles.unread]}>
                <View style={[styles.icon, { backgroundColor: palette.wash, borderColor: palette.line }]}>
                  <Ionicons color={palette.ink} name={kindIcon[ntf.kind]} size={20} />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.title}>{ntf.title}</Text>
                  <Text style={styles.body}>{ntf.body}</Text>
                  <Text style={styles.time}>{relativeDay(ntf.createdAt)}</Text>
                </View>
                {!ntf.read ? <View style={styles.dot} /> : null}
              </Pressable>
            );
          })}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 38, paddingHorizontal: spacing.md },
  list: { gap: spacing.sm },
  row: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md
  },
  unread: { borderColor: colors.orange },
  icon: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  copy: { flex: 1 },
  title: { color: colors.ink, fontSize: 15, fontWeight: "800" },
  body: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  time: { color: colors.muted, fontSize: 11, marginTop: 4 },
  dot: {
    backgroundColor: colors.orange,
    borderRadius: 999,
    height: 9,
    width: 9
  }
});
