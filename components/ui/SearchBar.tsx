import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, TextInput, View } from "react-native";
import { colors, spacing } from "@/lib/theme";

export function SearchBar({ value, onChangeText, placeholder = "Search" }: { value: string; onChangeText: (t: string) => void; placeholder?: string }) {
  return (
    <View style={styles.wrap}>
      <Ionicons color={colors.muted} name="search-outline" size={18} />
      <TextInput
        autoCapitalize="none"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md
  },
  input: {
    color: colors.ink,
    flex: 1,
    fontSize: 15,
    minHeight: 46
  }
});
