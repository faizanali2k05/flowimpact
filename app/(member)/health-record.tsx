import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { Chips } from "@/components/ui/Chips";
import { FormField } from "@/components/ui/FormField";
import { SectionCard } from "@/components/ui/SectionCard";
import { formatDate } from "@/lib/format";
import { DEMO_MEMBER_ID } from "@/lib/metrics";
import { actions, healthForMember, useStore } from "@/lib/store";
import { colors, spacing, toneColors } from "@/lib/theme";

export default function HealthRecordScreen() {
  const record = useStore(() => healthForMember(DEMO_MEMBER_ID));
  const [bloodPressure, setBloodPressure] = useState(record?.bloodPressure ?? "");
  const [diabetes, setDiabetes] = useState(record?.diabetes ? "yes" : "no");
  const [injuries, setInjuries] = useState(record?.injuries ?? "");
  const [medications, setMedications] = useState(record?.medications ?? "");
  const [allergies, setAllergies] = useState(record?.allergies ?? "");
  const [notes, setNotes] = useState(record?.notes ?? "");

  function save() {
    actions.saveHealthRecord({
      memberId: DEMO_MEMBER_ID,
      bloodPressure: bloodPressure.trim() || undefined,
      diabetes: diabetes === "yes",
      injuries: injuries.trim() || undefined,
      medications: medications.trim() || undefined,
      allergies: allergies.trim() || undefined,
      notes: notes.trim() || undefined
    });
    Alert.alert("Saved", "Your health record was updated and shared with your trainer.");
  }

  return (
    <AppScreen eyebrow="Health Record" title="Your health" subtitle="Share health context so your trainer can plan safely.">
      <View style={styles.wrap}>
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Visible only to you, your assigned trainer, and gym staff. {record ? `Last updated ${formatDate(record.updatedAt)}.` : ""}
          </Text>
        </View>

        <SectionCard title="Medical">
          <FormField label="Blood pressure" value={bloodPressure} onChangeText={setBloodPressure} placeholder="e.g. 120/80" />
          <View>
            <Text style={styles.label}>Diabetes</Text>
            <Chips options={[{ label: "No", value: "no" }, { label: "Yes", value: "yes" }]} value={diabetes} onChange={setDiabetes} />
          </View>
          <FormField label="Medications" value={medications} onChangeText={setMedications} placeholder="Current medications" />
          <FormField label="Allergies" value={allergies} onChangeText={setAllergies} placeholder="Food, drug, or other" />
        </SectionCard>

        <SectionCard title="Injuries & notes">
          <FormField label="Injuries" value={injuries} onChangeText={setInjuries} multiline placeholder="Knee, shoulder, back, mobility limits" />
          <FormField label="Notes for trainer" value={notes} onChangeText={setNotes} multiline placeholder="Anything else your trainer should know" />
        </SectionCard>

        <AppButton icon="heart-outline" label="Save health record" onPress={save} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  notice: {
    backgroundColor: toneColors.red.wash,
    borderColor: toneColors.red.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: spacing.md
  },
  noticeText: { color: colors.ink, fontSize: 13, lineHeight: 18 },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    marginBottom: 6,
    textTransform: "uppercase"
  }
});
