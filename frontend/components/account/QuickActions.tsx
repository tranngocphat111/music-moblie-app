import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface ActionButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger";
}

const ActionButton = ({
  icon,
  label,
  onPress,
  variant = "primary",
}: ActionButtonProps) => {
  const getColors = () => {
    switch (variant) {
      case "primary":
        return {
          bg: "rgba(29, 185, 84, 0.15)",
          border: "#1DB954",
          text: "#1DB954",
          icon: "#1DB954",
        };
      case "danger":
        return {
          bg: "rgba(255, 107, 107, 0.15)",
          border: "#FF6B6B",
          text: "#FF6B6B",
          icon: "#FF6B6B",
        };
      default:
        return {
          bg: "rgba(255, 255, 255, 0.05)",
          border: "rgba(255, 255, 255, 0.2)",
          text: "#fff",
          icon: "#fff",
        };
    }
  };

  const colors = getColors();

  return (
    <TouchableOpacity
      style={[
        styles.actionButton,
        { backgroundColor: colors.bg, borderColor: colors.border },
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Ionicons name={icon} size={20} color={colors.icon} />
      </View>
      <Text style={[styles.actionText, { color: colors.text }]}>{label}</Text>
    </TouchableOpacity>
  );
};

export default function QuickActions() {
  const handleEditProfile = () => {
    Alert.alert("Edit Profile", "Coming soon! 🎉");
  };

  const handleShareProfile = () => {
    Alert.alert("Share Profile", "Share your profile with friends! 🎵");
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <ActionButton
          icon="create-outline"
          label="Edit Profile"
          onPress={handleEditProfile}
          variant="primary"
        />
        <ActionButton
          icon="share-social-outline"
          label="Share"
          onPress={handleShareProfile}
          variant="secondary"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 18,
    marginBottom: 30,
  },
  row: {
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  iconContainer: {
    width: 24,
    height: 24,
    justifyContent: "center",
    alignItems: "center",
  },
  actionText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
