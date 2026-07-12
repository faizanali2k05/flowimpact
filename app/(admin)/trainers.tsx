import { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { Badge } from "@/components/ui/Badge";
import { FormField } from "@/components/ui/FormField";
import { ListRow } from "@/components/ui/ListRow";
import { Sheet } from "@/components/ui/Sheet";
import { actions, membersForTrainer, useStore } from "@/lib/store";
import { spacing } from "@/lib/theme";

export default function TrainersScreen() {
  const trainers = useStore((s) => s.trainers);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [specialization, setSpecialization] = useState("");

  function reset() {
    setName("");
    setPhone("");
    setEmail("");
    setSpecialization("");
  }

  function submit() {
    if (!name.trim()) {
      Alert.alert("Missing details", "Trainer name is required.");
      return;
    }
    actions.addTrainer({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      specialization: specialization.trim() || "General training"
    });
    reset();
    setOpen(false);
  }

  return (
    <AppScreen
      eyebrow="Admin"
      title="Trainer accounts"
      subtitle="Create trainers and see their assigned load."
      right={<AppButton icon="add" label="Add" onPress={() => setOpen(true)} style={styles.addBtn} />}
    >
      <View style={styles.list}>
        {trainers.map((trainer) => {
          const assigned = membersForTrainer(trainer.id).length;
          return (
            <ListRow
              key={trainer.id}
              avatarName={trainer.name}
              title={trainer.name}
              subtitle={`${trainer.specialization} · ${trainer.phone}`}
              right={<Badge label={`${assigned} members`} tone={assigned > 0 ? "green" : "slate"} />}
            />
          );
        })}
      </View>

      <Sheet visible={open} title="Add trainer" onClose={() => setOpen(false)}>
        <FormField label="Full name" value={name} onChangeText={setName} autoCapitalize="words" />
        <FormField label="Specialization" value={specialization} onChangeText={setSpecialization} placeholder="e.g. Strength & conditioning" />
        <FormField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <FormField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <AppButton icon="barbell-outline" label="Create trainer" onPress={submit} />
      </Sheet>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  addBtn: { minHeight: 38, paddingHorizontal: spacing.md }
});
