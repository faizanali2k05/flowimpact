import { StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { MetricCard } from "@/components/cards/MetricCard";
import { SectionCard } from "@/components/ui/SectionCard";
import { formatCurrency } from "@/lib/format";
import { gymStats, membersForTrainer, useStore } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

export default function ReportsScreen() {
  const stats = useStore((s) => gymStats(s));
  const trainers = useStore((s) => s.trainers);

  const retention = stats.totalMembers > 0 ? Math.round((stats.activeMembers / stats.totalMembers) * 100) : 0;
  const collectionRate = stats.collectedThisMonth + stats.outstanding > 0
    ? Math.round((stats.collectedThisMonth / (stats.collectedThisMonth + stats.outstanding)) * 100)
    : 0;

  return (
    <AppScreen eyebrow="Reports" title="Revenue & retention" subtitle="Live analytics computed from your gym's data.">
      <View style={styles.metrics}>
        <MetricCard label="Collected (30d)" value={formatCurrency(stats.collectedThisMonth)} tone="green" />
        <MetricCard label="Outstanding" value={formatCurrency(stats.outstanding)} tone="red" />
      </View>
      <View style={styles.metrics}>
        <MetricCard label="Retention" value={`${retention}%`} tone="blue" />
        <MetricCard label="Collection rate" value={`${collectionRate}%`} tone="orange" />
      </View>

      <SectionCard title="Member health" subtitle="Engagement and risk signals">
        <Row label="Total members" value={String(stats.totalMembers)} />
        <Row label="Active members" value={String(stats.activeMembers)} />
        <Row label="At-risk (no check-in 14d+)" value={String(stats.atRisk)} tone={stats.atRisk > 0 ? colors.red : colors.green} />
        <Row label="Unassigned members" value={String(stats.unassigned)} tone={stats.unassigned > 0 ? colors.amber : colors.green} />
        <Row label="Overdue invoices" value={String(stats.overdueCount)} tone={stats.overdueCount > 0 ? colors.red : colors.green} />
      </SectionCard>

      <SectionCard title="Trainer load" subtitle="Assigned members per trainer">
        {trainers.map((trainer) => (
          <Row key={trainer.id} label={trainer.name} value={`${membersForTrainer(trainer.id).length} members`} />
        ))}
      </SectionCard>
    </AppScreen>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, tone ? { color: tone } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  row: {
    alignItems: "center",
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.sm
  },
  rowLabel: {
    color: colors.muted,
    flex: 1,
    fontSize: 14
  },
  rowValue: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: "800"
  }
});
