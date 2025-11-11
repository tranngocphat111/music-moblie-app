import { COLORS } from "@/constants/Colors";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "@/contexts/AuthContext";

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: COLORS.primaryText,
  },
  iconButton: {
    padding: 8,
  },
  rightButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});

const AppHeader: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const { user } = useAuth();

  const handleSearchPress = () => {
    router.push({
      pathname: "/(modals)/search",
      params: { initialQuery: searchQuery },
    });
  };

  const handleAccountPress = () => {
    if (user) {
      // Đã đăng nhập -> vào account screen
      router.push("/(account)");
    } else {
      // Chưa đăng nhập -> vào sign-in screen
      router.push("/(auth)/sign-in");
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <View style={styles.headerContainer}>
      <Text style={styles.headerTitle}>SPTunes</Text>

      <View style={styles.rightButtons}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleSearchPress}
          activeOpacity={0.7}
        >
          <Ionicons
            name="search-outline"
            size={28}
            color={COLORS.primaryText}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={handleAccountPress}
          activeOpacity={0.7}
        >
          <Ionicons
            name={user ? "person-circle-outline" : "person-outline"}
            size={28}
            color={COLORS.primaryText}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default AppHeader;
