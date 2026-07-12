import { Stack } from "expo-router";
import { colors } from "@/lib/theme";

export default function MemberLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.canvas },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: "900" }
      }}
    />
  );
}
