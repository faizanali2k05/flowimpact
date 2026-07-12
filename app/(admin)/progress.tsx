import { AppScreen } from "@/components/layout/AppScreen";
import { ProgressFeed } from "@/components/progress/ProgressFeed";

export default function AdminProgressScreen() {
  return (
    <AppScreen eyebrow="Admin" title="All progress" subtitle="Read-only view of progress logs across all members and trainers.">
      <ProgressFeed />
    </AppScreen>
  );
}
