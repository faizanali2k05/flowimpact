import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { Avatar } from "@/components/ui/Avatar";
import { FormField } from "@/components/ui/FormField";
import { SectionCard } from "@/components/ui/SectionCard";
import { useAuth } from "@/lib/auth";
import { formatCurrency, formatDate } from "@/lib/format";
import { DEMO_MEMBER_ID } from "@/lib/metrics";
import { actions, memberById, outstandingForMember, trainerById, useStore } from "@/lib/store";
import { colors, spacing } from "@/lib/theme";

export default function ProfileScreen() {
  const { signOut } = useAuth();
  const member = useStore(() => memberById(DEMO_MEMBER_ID));
  const [phone, setPhone] = useState(member?.phone ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [emergency, setEmergency] = useState(member?.emergencyContact ?? "");

  if (!member) {
    return (
      <AppScreen eyebrow="Member" title="Profile">
        <Text>Profile unavailable in this demo.</Text>
      </AppScreen>
    );
  }

  const trainer = trainerById(member.trainerId);
  const due = outstandingForMember(member.id);

  function save() {
    actions.updateMember(member!.id, { phone, email, emergencyContact: emergency });
    Alert.alert("Saved", "Your profile was updated.");
  }

  return (
    <AppScreen eyebrow="Member" title="Profile" subtitle="Keep your contact details current.">
      <View style={styles.wrap}>
        <View style={styles.identity}>
          <Avatar name={member.name} size={56} />
          <View style={styles.identityCopy}>
            <Text style={styles.name}>{member.name}</Text>
            <Text style={styles.meta}>{member.membershipType} member · joined {formatDate(member.joinDate)}</Text>
          </View>
        </View>

        <SectionCard title="Membership">
          <Row label="Plan" value={member.membershipType} />
          <Row label="Status" value={member.status} />
          <Row label="Trainer" value={trainer ? trainer.name : "Not assigned"} />
          <Row label="Outstanding" value={formatCurrency(due)} tone={due > 0 ? colors.red : colors.green} />
        </SectionCard>

        <SectionCard title="Contact">
          <FormField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <FormField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <FormField label="Emergency contact" value={emergency} onChangeText={setEmergency} placeholder="Name and phone" />
          <AppButton icon="save-outline" label="Save profile" onPress={save} />
        </SectionCard>

        <AppButton icon="log-out-outline" label="Sign out" tone="slate" onPress={signOut} />
      </View>
    </AppScreen>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, tone ? { color: tone } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  identity: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md
  },
  identityCopy: { flex: 1 },
  name: { color: colors.ink, fontSize: 20, fontWeight: "900" },
  meta: { color: colors.muted, fontSize: 13, marginTop: 2 },
  row: {
    alignItems: "center",
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.sm
  },
  rowLabel: { color: colors.muted, fontSize: 14 },
  rowValue: { color: colors.ink, fontSize: 14, fontWeight: "800", textTransform: "capitalize" }
});
