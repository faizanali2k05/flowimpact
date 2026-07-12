import { RoleDashboard } from "@/components/cards/RoleDashboard";
import { AppScreen } from "@/components/layout/AppScreen";

export default function MemberDashboard() {
  return (
    <AppScreen eyebrow="Member" title="Your fitness home" subtitle="Track health, submit progress, chat with your trainer, and use GymPro AI.">
      <RoleDashboard role="member" />
    </AppScreen>
  );
}
