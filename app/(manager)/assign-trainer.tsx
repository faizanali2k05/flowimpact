import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { Badge } from "@/components/ui/Badge";
import { Chips } from "@/components/ui/Chips";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListRow } from "@/components/ui/ListRow";
import { SearchBar } from "@/components/ui/SearchBar";
import { Sheet } from "@/components/ui/Sheet";
import { AppButton } from "@/components/ui/AppButton";
import { actions, trainerById, useStore } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

export default function AssignTrainerScreen() {
  const members = useStore((s) => s.members);
  const trainers = useStore((s) => s.trainers);
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const filtered = useMemo(
    () => members.filter((m) => m.name.toLowerCase().includes(query.toLowerCase())),
    [members, query]
  );

  const editing = members.find((m) => m.id === editingId) ?? null;

  function open(memberId: string, currentTrainer: string | null) {
    setEditingId(memberId);
    setPicked(currentTrainer);
  }

  function save() {
    if (editingId) actions.assignTrainer(editingId, picked);
    setEditingId(null);
  }

  return (
    <AppScreen eyebrow="Manager" title="Assign trainers" subtitle="Match each member with the right trainer. Both sides get notified.">
      <View style={styles.search}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search members" />
      </View>

      <View style={styles.list}>
        {filtered.length === 0 ? (
          <EmptyState icon="people-outline" title="No members found" />
        ) : (
          filtered.map((member) => {
            const trainer = trainerById(member.trainerId);
            return (
              <ListRow
                key={member.id}
                avatarName={member.name}
                title={member.name}
                subtitle={trainer ? `Trainer: ${trainer.name}` : "No trainer assigned"}
                onPress={() => open(member.id, member.trainerId)}
                right={trainer ? <Badge label="Assigned" tone="green" /> : <Badge label="Unassigned" tone="amber" />}
              />
            );
          })
        )}
      </View>

      <Sheet visible={!!editing} title={editing ? `Assign ${editing.name}` : ""} onClose={() => setEditingId(null)}>
        <Text style={styles.label}>Choose a trainer</Text>
        <Chips
          options={[{ label: "Unassigned", value: "" }, ...trainers.map((t) => ({ label: t.name, value: t.id }))]}
          value={picked ?? ""}
          onChange={(v) => setPicked(v || null)}
        />
        {picked ? <Text style={styles.spec}>{trainerById(picked)?.specialization}</Text> : null}
        <AppButton icon="git-merge-outline" label="Save assignment" onPress={save} />
      </Sheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  search: { marginBottom: spacing.md },
  list: { gap: spacing.sm },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase"
  },
  spec: {
    color: colors.muted,
    fontSize: 13
  }
});
