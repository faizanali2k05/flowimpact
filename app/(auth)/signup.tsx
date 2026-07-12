import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { AppScreen } from "@/components/layout/AppScreen";
import { AppButton } from "@/components/ui/AppButton";
import { useAuth } from "@/lib/auth";
import { colors, spacing, toneColors } from "@/lib/theme";

export default function SignupScreen() {
  const { signUpWithPassword } = useAuth();
  const [fullName, setFullName] = useState("");
  const [gymName, setGymName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setMessage(null);

    if (!fullName.trim() || !gymName.trim() || !email.trim() || password.length < 6) {
      setError("Add your name, gym name, email, and a password with at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUpWithPassword({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        gymName: gymName.trim(),
        phone: phone.trim() || undefined
      });

      if (result.needsEmailConfirmation) {
        setMessage("Account created. Check your email to confirm your account, then sign in.");
        return;
      }

      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AppScreen
      eyebrow="New Workspace"
      title="Create your GymPro account."
      subtitle="This creates a gym admin profile and a new gym workspace in Supabase."
    >
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.form}>
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Owner setup</Text>
          <Text style={styles.noticeBody}>Invite managers, trainers, and members after your gym workspace is ready.</Text>
        </View>

        <View style={styles.fields}>
          <TextInput
            autoCapitalize="words"
            onChangeText={setFullName}
            placeholder="Your full name"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={fullName}
          />
          <TextInput
            autoCapitalize="words"
            onChangeText={setGymName}
            placeholder="Gym name"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={gymName}
          />
          <TextInput
            keyboardType="phone-pad"
            onChangeText={setPhone}
            placeholder="Phone (optional)"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={phone}
          />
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

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.success}>{message}</Text> : null}

        <AppButton
          icon="person-add-outline"
          label={isSubmitting ? "Creating account..." : "Create account"}
          onPress={isSubmitting ? undefined : submit}
        />

        <Pressable onPress={() => router.push("/(auth)/login" as never)} style={styles.switchLink}>
          <Text style={styles.switchText}>Already have an account? Sign in</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg
  },
  notice: {
    backgroundColor: toneColors.green.wash,
    borderColor: toneColors.green.line,
    borderRadius: 8,
    borderWidth: 1,
    padding: spacing.md
  },
  noticeTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: "900"
  },
  noticeBody: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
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
  success: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 19
  },
  switchLink: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 42
  },
  switchText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: "800"
  }
});
