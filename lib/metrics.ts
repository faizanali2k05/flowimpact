import type { AppRole, DashboardMetric } from "@/types/gympro";
import { formatCurrency } from "./format";
import { gymStats, membersForTrainer, outstandingForMember, progressForMember, useStore } from "./store";

// In demo mode the trainer/member dashboards bind to the first seeded trainer/member
// so their numbers feel real. With Supabase wired, these would key off the signed-in profile.
export const DEMO_TRAINER_ID = "tr-1";
export const DEMO_MEMBER_ID = "mb-1";

export function useRoleMetrics(role: AppRole): DashboardMetric[] {
  return useStore((s): DashboardMetric[] => {
    const stats = gymStats(s);

    if (role === "platform_owner") {
      return [
        { label: "Gyms", value: "12", tone: "slate" },
        { label: "Active gyms", value: "11", tone: "green" },
        { label: "MRR", value: "$8.4k", tone: "orange" }
      ];
    }

    if (role === "gym_admin") {
      return [
        { label: "Members", value: String(stats.totalMembers), tone: "orange" },
        { label: "Active", value: String(stats.activeMembers), tone: "green" },
        { label: "Due fees", value: String(stats.dueCount), tone: "red" }
      ];
    }

    if (role === "manager") {
      return [
        { label: "Active", value: String(stats.activeMembers), tone: "blue" },
        { label: "Unassigned", value: String(stats.unassigned), tone: "purple" },
        { label: "Fees due", value: String(stats.dueCount), tone: "red" }
      ];
    }

    if (role === "trainer") {
      const assigned = membersForTrainer(DEMO_TRAINER_ID);
      const logs = assigned.reduce((sum, m) => sum + progressForMember(m.id).length, 0);
      return [
        { label: "Assigned", value: String(assigned.length), tone: "green" },
        { label: "Progress logs", value: String(logs), tone: "blue" },
        { label: "At risk", value: String(stats.atRisk), tone: "red" }
      ];
    }

    // member
    const logs = progressForMember(DEMO_MEMBER_ID);
    const latest = logs[0];
    const due = outstandingForMember(DEMO_MEMBER_ID);
    return [
      { label: "Logged weeks", value: String(logs.length), tone: "purple" },
      { label: "Completion", value: latest ? `${latest.workoutCompletion}%` : "—", tone: "green" },
      { label: "Due", value: formatCurrency(due), tone: due > 0 ? "red" : "orange" }
    ];
  });
}
