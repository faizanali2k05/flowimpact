import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { Badge } from "@/components/ui/Badge";
import { Chips } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListRow } from "@/components/ui/ListRow";
import { MetricCard } from "@/components/cards/MetricCard";
import { formatCurrency, formatDate } from "@/lib/format";
import { actions, gymStats, memberById, useStore } from "@/lib/store";
import { spacing } from "@/lib/theme";

const FILTERS = [
  { label: "All", value: "all" },
  { label: "Overdue", value: "overdue" },
  { label: "Unpaid", value: "unpaid" },
  { label: "Paid", value: "paid" }
];

export default function FeesScreen() {
  const payments = useStore((s) => s.payments);
  const stats = useStore((s) => gymStats(s));
  const [filter, setFilter] = useState("all");

  const visible = useMemo(() => {
    const sorted = [...payments].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    if (filter === "all") return sorted.filter((p) => p.status !== "paid").concat(sorted.filter((p) => p.status === "paid"));
    return sorted.filter((p) => p.status === filter);
  }, [payments, filter]);

  return (
    <AppScreen eyebrow="Manager" title="Fee management" subtitle="Track invoices, mark payments, and chase overdue members.">
      <View style={styles.metrics}>
        <MetricCard label="Collected (30d)" value={formatCurrency(stats.collectedThisMonth)} tone="green" />
        <MetricCard label="Outstanding" value={formatCurrency(stats.outstanding)} tone="red" />
      </View>

      <View style={styles.filters}>
        <Chips options={FILTERS} value={filter} onChange={setFilter} />
      </View>

      <View style={styles.list}>
        {visible.length === 0 ? (
          <EmptyState icon="card-outline" title="No invoices here" body="Nothing matches this filter right now." />
        ) : (
          visible.map((payment) => {
            const member = memberById(payment.memberId);
            const subtitle = payment.status === "paid" ? `Paid ${formatDate(payment.paidAt)}` : `Due ${formatDate(payment.dueDate)}`;
            return (
              <ListRow
                key={payment.id}
                avatarName={member?.name ?? "?"}
                title={member?.name ?? "Unknown member"}
                subtitle={`${formatCurrency(payment.amount)} · ${subtitle}`}
                right={
                  payment.status === "paid" ? (
                    <Badge label="Paid" />
                  ) : (
                    <View style={styles.actions}>
                      <Badge label={payment.status} />
                      <AppButton icon="checkmark" label="Paid" tone="green" style={styles.markBtn} onPress={() => actions.recordPayment(payment.id, "paid")} />
                    </View>
                  )
                }
              />
            );
          })
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  filters: { marginBottom: spacing.md },
  list: { gap: spacing.sm },
  actions: {
    alignItems: "flex-end",
    gap: 6
  },
  markBtn: {
    minHeight: 34,
    paddingHorizontal: spacing.md
  }
});
