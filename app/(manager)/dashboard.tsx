import { RoleDashboard } from "@/components/cards/RoleDashboard";
import { AppScreen } from "@/components/layout/AppScreen";

export default function ManagerDashboard() {
  return (
    <AppScreen eyebrow="Manager" title="Operations hub" subtitle="Onboard members, assign trainers, update fees, and maintain gym records.">
      <RoleDashboard role="manager" />
    </AppScreen>
  );
}
