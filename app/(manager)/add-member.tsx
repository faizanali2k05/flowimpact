import { useState } from "react";
import { router } from "expo-router";
import { Alert, StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { Chips } from "@/components/ui/Chips";
import { FormField } from "@/components/ui/FormField";
import { SectionCard } from "@/components/ui/SectionCard";
import { actions, useStore } from "@/lib/store";
import { colors, spacing, toneColors } from "@/lib/theme";

const PLAN_OPTIONS = [
  { label: "Basic", value: "Basic" },
  { label: "Standard", value: "Standard" },
  { label: "Premium", value: "Premium" }
];

export default function AddMemberScreen() {
  const trainers = useStore((s) => s.trainers);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fee, setFee] = useState("4500");
  const [plan, setPlan] = useState("Standard");
  const [trainerId, setTrainerId] = useState<string | null>(null);

  function submit() {
    if (!name.trim() || !phone.trim()) {
      Alert.alert("Missing details", "Member name and phone are required.");
      return;
    }
    const member = actions.addMember({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || `${name.trim().split(" ")[0].toLowerCase()}@example.com`,
      membershipType: plan,
      trainerId,
      fee: Number(fee) || undefined
    });
    Alert.alert("Member created", `${member.name} added. Login credentials are queued via n8n.`, [
      { text: "Done", onPress: () => router.back() }
    ]);
  }

  return (
    <AppScreen eyebrow="Manager" title="Add member" subtitle="Create a member, first invoice, and queue welcome credentials.">
      <View style={styles.wrap}>
        <SectionCard title="Identity">
          <FormField label="Full name" value={name} onChangeText={setName} placeholder="e.g. Ali Khan" autoCapitalize="words" />
          <FormField label="Phone" value={phone} onChangeText={setPhone} placeholder="+92 3xx xxxxxxx" keyboardType="phone-pad" />
          <FormField label="Email" value={email} onChangeText={setEmail} placeholder="optional" keyboardType="email-address" autoCapitalize="none" />
        </SectionCard>

        <SectionCard title="Membership">
          <Text style={styles.label}>Plan</Text>
          <Chips options={PLAN_OPTIONS} value={plan} onChange={setPlan} />
          <FormField label="Monthly fee (Rs)" value={fee} onChangeText={setFee} keyboardType="number-pad" />
        </SectionCard>

        <SectionCard title="Assign trainer" subtitle="Optional — can be done later">
          <Chips
            options={[{ label: "Unassigned", value: "" }, ...trainers.map((t) => ({ label: t.name, value: t.id }))]}
            value={trainerId ?? ""}
            onChange={(v) => setTrainerId(v || null)}
          />
        </SectionCard>

        <View style={styles.notice}>
          <Text style={styles.noticeText}>An unpaid invoice (due in 7 days) is created automatically with the new member.</Text>
        </View>

        <AppButton icon="person-add-outline" label="Create member" onPress={submit} />
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase"
  },
  notice: {
    backgroundColor: toneColors.amber.wash,
    borderColor: toneColors.amber.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: spacing.md
  },
  noticeText: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 18
  }
});
