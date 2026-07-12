import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ListRow } from "@/components/ui/ListRow";
import { SectionCard } from "@/components/ui/SectionCard";
import { Sheet } from "@/components/ui/Sheet";
import { relativeDay } from "@/lib/format";
import { DEMO_TRAINER_ID } from "@/lib/metrics";
import { healthForMember, membersForTrainer, plansForMember, progressForMember, useStore } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

export default function TrainerMembersScreen() {
  useStore((s) => s.members); // re-render on member changes
  const assigned = membersForTrainer(DEMO_TRAINER_ID);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = assigned.find((m) => m.id === openId) ?? null;

  const health = open ? healthForMember(open.id) : null;
  const plans = open ? plansForMember(open.id) : [];
  const latest = open ? progressForMember(open.id)[0] : null;

  return (
    <AppScreen eyebrow="Trainer" title="Assigned members" subtitle="Health flags, plans, and latest progress for your members.">
      {assigned.length === 0 ? (
        <EmptyState icon="people-circle-outline" title="No members assigned" body="A manager assigns members to you." />
      ) : (
        <View style={styles.list}>
          {assigned.map((member) => {
            const flagged = !!healthForMember(member.id)?.injuries || healthForMember(member.id)?.diabetes;
            return (
              <ListRow
                key={member.id}
                avatarName={member.name}
                title={member.name}
                subtitle={`${member.membershipType} · seen ${relativeDay(member.lastCheckIn)}`}
                onPress={() => setOpenId(member.id)}
                right={flagged ? <Badge label="Health flag" tone="red" /> : <Badge label={member.status} />}
              />
            );
          })}
        </View>
      )}

      <Sheet visible={!!open} title={open ? open.name : ""} onClose={() => setOpenId(null)}>
        {open ? (
          <>
            <SectionCard title="Latest progress">
              {latest ? (
                <Text style={styles.text}>
                  {latest.weightKg}kg · {latest.workoutCompletion}% completion · energy {latest.energyLevel}/10
                </Text>
              ) : (
                <Text style={styles.muted}>No progress logged yet.</Text>
              )}
            </SectionCard>

            <SectionCard title="Health record">
              {health ? (
                <View style={styles.kv}>
                  {health.bloodPressure ? <Text style={styles.text}>BP: {health.bloodPressure}</Text> : null}
                  {health.diabetes ? <Text style={styles.text}>Diabetes: yes</Text> : null}
                  {health.injuries ? <Text style={styles.text}>Injuries: {health.injuries}</Text> : null}
                  {health.medications ? <Text style={styles.text}>Medications: {health.medications}</Text> : null}
                  {health.notes ? <Text style={styles.text}>Notes: {health.notes}</Text> : null}
                </View>
              ) : (
                <Text style={styles.muted}>No health record on file.</Text>
              )}
            </SectionCard>

            <SectionCard title={`Exercise plans (${plans.length})`}>
              {plans.length === 0 ? (
                <Text style={styles.muted}>No plans assigned yet.</Text>
              ) : (
                plans.map((plan) => <Text key={plan.id} style={styles.text}>• {plan.title}</Text>)
              )}
            </SectionCard>
          </>
        ) : null}
      </Sheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  text: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  muted: { color: colors.muted, fontSize: 13 },
  kv: { gap: 2 }
});
