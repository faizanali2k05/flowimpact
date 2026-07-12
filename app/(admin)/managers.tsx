import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { ListRow } from "@/components/ui/ListRow";
import { Sheet } from "@/components/ui/Sheet";
import { actions, useStore } from "@/lib/store";
import { spacing } from "@/lib/theme";

export default function ManagersScreen() {
  const managers = useStore((s) => s.managers);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  function submit() {
    if (!name.trim()) {
      Alert.alert("Missing details", "Manager name is required.");
      return;
    }
    actions.addManager({ name: name.trim(), phone: phone.trim(), email: email.trim() });
    setName("");
    setPhone("");
    setEmail("");
    setOpen(false);
  }

  return (
    <AppScreen
      eyebrow="Admin"
      title="Manager accounts"
      subtitle="Managers handle onboarding, billing, assignments, and records."
      right={<AppButton icon="add" label="Add" onPress={() => setOpen(true)} style={styles.addBtn} />}
    >
      <View style={styles.list}>
        {managers.length === 0 ? (
          <EmptyState icon="briefcase-outline" title="No managers yet" body="Add a manager to delegate daily operations." />
        ) : (
          managers.map((manager) => (
            <ListRow key={manager.id} avatarName={manager.name} title={manager.name} subtitle={`${manager.email || "no email"} · ${manager.phone || "no phone"}`} />
          ))
        )}
      </View>

      <Sheet visible={open} title="Add manager" onClose={() => setOpen(false)}>
        <FormField label="Full name" value={name} onChangeText={setName} autoCapitalize="words" />
        <FormField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <FormField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <AppButton icon="briefcase-outline" label="Create manager" onPress={submit} />
      </Sheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  addBtn: { minHeight: 38, paddingHorizontal: spacing.md }
});
