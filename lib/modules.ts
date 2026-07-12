import type { ModuleKey } from "@/types/gympro";

export const defaultEnabledModules: ModuleKey[] = [
  "member_management",
  "billing",
  "trainer_assignment",
  "chat",
  "health_records",
  "progress_tracking",
  "exercise_plans",
  "ai_chat",
  "fee_reminders",
  "reports"
];

export function hasModule(enabledModules: ModuleKey[], moduleKey: ModuleKey) {
  return enabledModules.includes(moduleKey);
}
