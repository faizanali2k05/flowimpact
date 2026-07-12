import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "@/components/ui/AppButton";
import { useAuth } from "@/lib/auth";
import { actionsByRole } from "@/lib/demoData";
import { useRoleMetrics } from "@/lib/metrics";
import { colors, spacing } from "@/lib/theme";
import type { AppRole } from "@/types/gympro";
import { ActionCard } from "./ActionCard";
import { MetricCard } from "./MetricCard";

type Props = {
  role: AppRole;
};

export function RoleDashboard({ role }: Props) {
  const { profile, enabledModules, signOut, isDemoMode } = useAuth();
  const metrics = useRoleMetrics(role);
  const actions = actionsByRole[role];

  return (
    <View style={styles.wrap}>
      <View style={styles.identity}>
        <View>
          <Text style={styles.identityName}>{profile?.full_name ?? "GymPro"}</Text>
          <Text style={styles.identityMeta}>
            {isDemoMode ? "Demo workspace" : "Connected workspace"} · {enabledModules.length} modules enabled
          </Text>
        </View>
        <AppButton icon="log-out-outline" label="Sign out" onPress={signOut} tone="slate" style={styles.signOut} />
      </View>

      <View style={styles.metrics}>
        {metrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>Primary Workflows</Text>
      </View>

      <View style={styles.actions}>
        {actions.map((action) => (
          <ActionCard key={action.title} {...action} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg
  },
  identity: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    padding: spacing.md
  },
  identityName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "900"
  },
  identityMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 3
  },
  signOut: {
    minHeight: 42,
    paddingHorizontal: spacing.md
  },
  metrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  sectionHead: {
    borderBottomColor: colors.line,
    borderBottomWidth: 1,
    paddingBottom: spacing.sm
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.2,
    textTransform: "uppercase"
  },
  actions: {
    gap: spacing.sm
  }
});
