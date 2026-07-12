import { RoleDashboard } from "@/components/cards/RoleDashboard";
import { AppScreen } from "@/components/layout/AppScreen";

export default function TrainerDashboard() {
  return (
    <AppScreen eyebrow="Trainer" title="Coaching workspace" subtitle="Manage assigned members, health context, exercise plans, and weekly progress.">
      <RoleDashboard role="trainer" />
    </AppScreen>
  );
}
