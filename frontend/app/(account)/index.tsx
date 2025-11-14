import React, { useRef, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import ProfileHeader from "@/components/account/ProfileHeader";
import ProfileStats from "@/components/account/ProfileStats";
import RecentActivity from "@/components/account/RecentActivity";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import TabBar from "@/components/home/TabBar";

export default function AccountScreen() {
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
          >
            <Animated.View style={{ transform: [{ translateY: slideAnim }] }}>
              {/* Profile Header with Avatar & Name */}
              <ProfileHeader />

              {/* Stats: History, Playlists, Albums, Liked, Downloads */}
              <ProfileStats />

              {/* Recent Songs */}
              <RecentActivity />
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
