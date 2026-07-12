import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { AppScreen } from "@/components/layout/AppScreen";
import { sendAiChatMessage } from "@/lib/n8n";
import { colors, spacing } from "@/lib/theme";
import { useAuth } from "@/lib/auth";

type ChatMessage = {
  id: string;
  role: "member" | "ai";
  body: string;
};

export default function AiChatScreen() {
  const { profile } = useAuth();
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "ai",
      body: "Ask about workouts, diet structure, motivation, or how to understand your trainer's plan."
    }
  ]);

  async function submit() {
    const message = input.trim();
    if (!message || isSending) return;

    setInput("");
    setMessages((current) => [...current, { id: `${Date.now()}-member`, role: "member", body: message }]);
    setIsSending(true);

    try {
      const response = await sendAiChatMessage({
        userId: profile?.id,
        memberId: profile?.id,
        message,
        context: {
          goals: "fat loss and strength",
          healthFlags: ["demo knee caution"],
          gymId: profile?.gym_id
        }
      });

      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-ai`,
          role: "ai",
          body: `${response.reply}${response.disclaimer ? `\n\n${response.disclaimer}` : ""}`
        }
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-error`,
          role: "ai",
          body: error instanceof Error ? error.message : "AI chat failed."
        }
      ]);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <AppScreen eyebrow="In-App AI" title="AI coach" subtitle="Connected to the GymPro n8n AI webhook when your VPS URL is configured.">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.wrap}>
        <View style={styles.messages}>
          {messages.map((message) => (
            <View key={message.id} style={[styles.bubble, message.role === "member" ? styles.memberBubble : styles.aiBubble]}>
              <Text style={[styles.bubbleText, message.role === "member" ? styles.memberText : styles.aiText]}>{message.body}</Text>
            </View>
          ))}
        </View>

        <View style={styles.composer}>
          <TextInput
            multiline
            onChangeText={setInput}
            placeholder="Ask GymPro AI..."
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={input}
          />
          <Pressable accessibilityRole="button" onPress={submit} style={[styles.send, isSending && styles.sendDisabled]}>
            <Text style={styles.sendText}>{isSending ? "..." : "Send"}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.lg
  },
  messages: {
    gap: spacing.sm
  },
  bubble: {
    borderRadius: 8,
    maxWidth: "90%",
    padding: spacing.md
  },
  aiBubble: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: 1
  },
  memberBubble: {
    alignSelf: "flex-end",
    backgroundColor: colors.orange
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20
  },
  aiText: {
    color: colors.ink
  },
  memberText: {
    color: colors.surface,
    fontWeight: "700"
  },
  composer: {
    alignItems: "flex-end",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.sm
  },
  input: {
    color: colors.ink,
    flex: 1,
    fontSize: 15,
    maxHeight: 120,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm
  },
  send: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.md
  },
  sendDisabled: {
    opacity: 0.7
  },
  sendText: {
    color: colors.surface,
    fontWeight: "900"
  }
});
