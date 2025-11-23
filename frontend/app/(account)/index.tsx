import React, { useRef, useEffect, useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
  StatusBar,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/contexts/AuthContext";
import { fetchUserProfile } from "@/services/authService";

import ProfileHeader from "@/components/account/ProfileHeader";
import ProfileStats from "@/components/account/ProfileStats";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import TabBar from "@/components/home/TabBar";

export default function AccountScreen() {
  const { user, token, updateUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const onRefresh = async () => {
    if (!token) return;

    setRefreshing(true);
    try {
      console.log("🔄 Refreshing user profile...");
      const updatedProfile = await fetchUserProfile(token);

      // Update user in context
      updateUser({
        _id: updatedProfile._id,
        username: updatedProfile.username,
        email: updatedProfile.email,
        avatar_url: updatedProfile.avatar_url,
        token: token,
      });

      console.log("✅ Profile refreshed successfully");
    } catch (error: any) {
      console.error("❌ Failed to refresh profile:", error.message);
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background Gradient - Simpler, darker */}
      <LinearGradient
        colors={["#121212", "#0a0a0a", "#000000"]}
        style={styles.background}
      />

      <SafeAreaView style={styles.flex} edges={["top"]}>
        <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollViewContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#1DB954"
                colors={["#1DB954"]}
                progressBackgroundColor="#1a1a1a"
              />
            }
          >
            <Animated.View style={{ transform: [{ translateY: slideAnim }] }}>
              {/* Profile Header with Avatar & Name */}
              <ProfileHeader key={user?.avatar_url} />

              {/* Stats: History, Playlists, Albums, Liked, Downloads */}
              <ProfileStats />
            </Animated.View>
          </ScrollView>
        </Animated.View>
      </SafeAreaView>

      <NowPlayingBar />
      <TabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  background: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  flex: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: 180, // Space for NowPlayingBar + TabBar
  },
});
