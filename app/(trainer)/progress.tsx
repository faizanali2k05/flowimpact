import { AppScreen } from "@/components/layout/AppScreen";
import { ProgressFeed } from "@/components/progress/ProgressFeed";
import { DEMO_TRAINER_ID } from "@/lib/metrics";
import { membersForTrainer, useStore } from "@/lib/store";

export default function TrainerProgressScreen() {
  useStore((s) => s.members);
  const memberIds = membersForTrainer(DEMO_TRAINER_ID).map((m) => m.id);

  return (
    <AppScreen eyebrow="Trainer" title="Weekly progress" subtitle="Review measurements, completion, and notes from your members.">
      <ProgressFeed memberIds={memberIds} />
    </AppScreen>
  );
}
