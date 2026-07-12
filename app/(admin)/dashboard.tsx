import { AppScreen } from "@/components/layout/AppScreen";
import { RoleDashboard } from "@/components/cards/RoleDashboard";
import { useAuth } from "@/lib/auth";

export default function AdminDashboard() {
  const { profile } = useAuth();
  const isPlatform = profile?.role === "platform_owner";

  return (
    <AppScreen
      eyebrow={isPlatform ? "Platform Control" : "Admin Panel"}
      title={isPlatform ? "SaaS command center" : "Gym overview"}
      subtitle={isPlatform ? "Manage gyms, subscriptions, modules, and platform health." : "Full visibility across members, staff, payments, and progress."}
    >
      <RoleDashboard role={profile?.role === "platform_owner" ? "platform_owner" : "gym_admin"} />
    </AppScreen>
  );
}
