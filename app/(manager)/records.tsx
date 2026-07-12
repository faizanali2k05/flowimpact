import { AppScreen } from "@/components/layout/AppScreen";
import { MemberDirectory } from "@/components/member/MemberDirectory";

export default function RecordsScreen() {
  return (
    <AppScreen eyebrow="Manager" title="Member records" subtitle="Search members, update details, plan, and membership status.">
      <MemberDirectory />
    </AppScreen>
  );
}
