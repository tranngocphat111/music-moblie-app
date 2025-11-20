import { Stack } from "expo-router";

export default function AccountLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "none", // No slide animation
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
