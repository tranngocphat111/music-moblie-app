import { AudioProvider } from "@/contexts/AudioContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { SongsCatalogProvider } from "@/contexts/SongsCatalogContext";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";

export default function RootLayout() {
  return (
    <AuthProvider>
      <SongsCatalogProvider>
        <AudioProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "#0a0e27" },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="(onboarding)" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(modals)" />
            <Stack.Screen name="(account)" />
            <Stack.Screen name="home/home-screen" />
            <Stack.Screen name="search/search-screen" />
            <Stack.Screen name="songs/SongScreen" />
          </Stack>
        </AudioProvider>
      </SongsCatalogProvider>
    </AuthProvider>
  );
}
