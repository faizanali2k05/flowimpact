import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { homeForRole, useAuth } from "@/lib/auth";
import { colors, spacing, toneColors } from "@/lib/theme";
import type { AppRole } from "@/types/gympro";

const roleOptions: { label: string; role: AppRole; subtitle: string }[] = [
  { label: "Owner", role: "gym_admin", subtitle: "Admin dashboard" },
  { label: "Manager", role: "manager", subtitle: "Operations hub" },
  { label: "Trainer", role: "trainer", subtitle: "Assigned members" },
  { label: "Member", role: "member", subtitle: "Client app" }
];

export default function LoginScreen() {
  const { isDemoMode, signInDemo, signInWithPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState<AppRole>("gym_admin");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    try {
      if (isDemoMode) {
        signInDemo(selectedRole);
        router.replace(homeForRole(selectedRole) as never);
        return;
      }

      await signInWithPassword(email, password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <AppScreen
      eyebrow="GymPro SaaS"
      title="Run every gym from one modular app."
      subtitle={isDemoMode ? "Environment keys are not set, so demo login is enabled." : "Sign in with your Supabase account."}
    >
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.form}>
        {isDemoMode ? (
          <View style={styles.roleGrid}>
            {roleOptions.map((option) => {
              const selected = option.role === selectedRole;
              return (
                <Pressable
                  key={option.role}
                  onPress={() => setSelectedRole(option.role)}
                  style={[
                    styles.roleCard,
                    selected && { borderColor: colors.orange, backgroundColor: toneColors.orange.wash }
                  ]}
                >
                  <Text style={styles.roleLabel}>{option.label}</Text>
                  <Text style={styles.roleSubtitle}>{option.subtitle}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.fields}>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="Email"
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={email}
            />
            <TextInput
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={styles.input}
              value={password}
            />
          </View>
        )}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <AppButton icon="log-in-outline" label={isDemoMode ? "Open Demo Workspace" : "Sign in"} onPress={submit} />
        {!isDemoMode ? (
          <Pressable onPress={() => router.push("/(auth)/signup" as never)} style={styles.switchLink}>
            <Text style={styles.switchText}>Create a new gym account</Text>
          </Pressable>
        ) : null}
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg
  },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  roleCard: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 1,
    minHeight: 96,
    padding: spacing.md
  },
  roleLabel: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: "900"
  },
  roleSubtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: spacing.xs
  },
  fields: {
    gap: spacing.sm
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 15,
    minHeight: 52,
    paddingHorizontal: spacing.md
  },
  error: {
    color: colors.red,
    fontSize: 13,
    fontWeight: "700"
  },
  switchLink: {
    alignItems: "center",
    minHeight: 42,
    justifyContent: "center"
  },
  switchText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: "800"
  }
});
