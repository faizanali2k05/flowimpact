import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatDate } from "@/lib/format";
import { memberById, useStore } from "@/lib/store";
import { Avatar } from "@/components/ui/Avatar";
import { colors, spacing, toneColors } from "@/lib/theme";

// Pass memberIds to scope to a trainer's members; omit to show every log (admin view).
export function ProgressFeed({ memberIds }: { memberIds?: string[] }) {
  const logs = useStore((s) => s.progressLogs);

  const visible = useMemo(() => {
    const filtered = memberIds ? logs.filter((l) => memberIds.includes(l.memberId)) : logs;
    return [...filtered].sort((a, b) => b.weekStart.localeCompare(a.weekStart));
  }, [logs, memberIds]);

  if (visible.length === 0) {
    return <EmptyState icon="bar-chart-outline" title="No progress logs yet" body="Logs appear here as members submit their weekly stats." />;
  }

  return (
    <View style={styles.list}>
      {visible.map((log) => {
        const member = memberById(log.memberId);
        const tone = log.workoutCompletion >= 75 ? toneColors.green : log.workoutCompletion >= 50 ? toneColors.amber : toneColors.red;
        return (
          <View key={log.id} style={styles.card}>
            <Avatar name={member?.name ?? "?"} size={40} />
            <View style={styles.body}>
              <Text style={styles.name}>{member?.name ?? "Unknown"}</Text>
              <Text style={styles.meta}>
                Week of {formatDate(log.weekStart)} · {log.weightKg}kg · energy {log.energyLevel}/10
              </Text>
              {log.notes ? <Text style={styles.notes}>{log.notes}</Text> : null}
            </View>
            <View style={[styles.pct, { backgroundColor: tone.wash, borderColor: tone.line }]}>
              <Text style={[styles.pctText, { color: tone.ink }]}>{log.workoutCompletion}%</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  card: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md
  },
  body: { flex: 1 },
  name: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "800"
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2
  },
  notes: {
    color: colors.ink,
    fontSize: 13,
    marginTop: 4
  },
  pct: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  pctText: {
    fontSize: 14,
    fontWeight: "900"
  }
});
