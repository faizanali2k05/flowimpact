import { StyleSheet, Text, View } from "react-native";
import { initials } from "@/lib/format";
import { colors, toneColors } from "@/lib/theme";

const tones = ["orange", "blue", "green", "purple", "amber", "slate"] as const;

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  // Stable tone derived from the name so the same person keeps the same colour.
  const index = name.split("").reduce((sum, c) => sum + c.charCodeAt(0), 0) % tones.length;
  const palette = toneColors[tones[index]];
  return (
    <View
      style={[
        styles.avatar,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: palette.wash, borderColor: palette.line }
      ]}
    >
      <Text style={[styles.text, { color: palette.ink, fontSize: size * 0.36 }]}>{initials(name) || "?"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    borderWidth: 1,
    justifyContent: "center"
  },
  text: {
    fontWeight: "900"
  }
});

export const avatarFallback = colors.line;
