import { AudioProvider } from "@/contexts/AudioContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { ChatProvider } from "@/contexts/ChatContext";
import { SongsCatalogProvider } from "@/contexts/SongsCatalogContext";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";

export default function RootLayout() {
  return (
    <AuthProvider>
      <SongsCatalogProvider>
        <AudioProvider>
          <ChatProvider>
            <StatusBar style="light" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: "#0a0e27" },
                animation: "none", // No animation for regular navigation
              }}
            >
              <Stack.Screen name="index" />
              <Stack.Screen name="(onboarding)" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(modals)" />
              <Stack.Screen 
                name="(account)" 
                options={{ animation: "none" }}
              />
              <Stack.Screen 
                name="home/home-screen" 
                options={{ animation: "none" }}
              />
              <Stack.Screen 
                name="search/search-screen" 
                options={{ animation: "none" }}
              />
              <Stack.Screen 
                name="songs/SongScreen" 
                options={{ animation: "none" }}
              />
              <Stack.Screen 
                name="chat" 
                options={{ 
                  animation: "fade",
                  presentation: "transparentModal",
                }}
              />
            </Stack>
          </ChatProvider>
        </AudioProvider>
      </SongsCatalogProvider>
    </AuthProvider>
  );
}
