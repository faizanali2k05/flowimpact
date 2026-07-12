import { AppScreen } from "@/components/layout/AppScreen";
import { MemberDirectory } from "@/components/member/MemberDirectory";

export default function AdminMembersScreen() {
  return (
    <AppScreen eyebrow="Admin" title="Member overview" subtitle="Full directory across trainers, plans, and fee status.">
      <MemberDirectory />
    </AppScreen>
  );
}
