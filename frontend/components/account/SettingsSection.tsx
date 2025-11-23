import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Switch,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "expo-router";
import SessionsManager from "./SessionsManager";

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  showArrow?: boolean;
  showSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (value: boolean) => void;
  iconColor?: string;
}

const SettingItem = ({
  icon,
  title,
  subtitle,
  onPress,
  showArrow = true,
  showSwitch = false,
  switchValue = false,
  onSwitchChange,
  iconColor = "#1DB954",
}: SettingItemProps) => (
  <TouchableOpacity
    style={styles.settingItem}
    onPress={onPress}
    disabled={showSwitch}
    activeOpacity={0.7}
  >
    <View style={[styles.iconContainer, { backgroundColor: iconColor + "20" }]}>
      <Ionicons name={icon} size={22} color={iconColor} />
    </View>

    <View style={styles.textContainer}>
      <Text style={styles.settingTitle}>{title}</Text>
      {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
    </View>

    {showSwitch && (
      <Switch
        value={switchValue}
        onValueChange={onSwitchChange}
        trackColor={{ false: "#3e3e3e", true: "#1DB954" }}
        thumbColor="#fff"
      />
    )}

    {showArrow && !showSwitch && (
      <Ionicons
        name="chevron-forward"
        size={20}
        color="rgba(255,255,255,0.3)"
      />
    )}
  </TouchableOpacity>
);

const SectionDivider = ({ title }: { title: string }) => (
  <View style={styles.sectionDivider}>
    <Text style={styles.sectionDividerText}>{title}</Text>
  </View>
);

export default function SettingsSection() {
  const { logout } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = React.useState(true);
  const [offline, setOffline] = React.useState(false);

  const handleSetting = (title: string) => {
    if (title === "Change Password") {
      router.push("/(account)/change-password");
    } else {
      Alert.alert(title, "Coming soon! 🚀");
    }
  };

  const handleLogout = () => {
    Alert.alert("Đăng xuất", "Bạn có chắc chắn muốn đăng xuất?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Đăng xuất",
        style: "destructive",
        onPress: async () => {
          try {
            await logout();
            router.replace("/(auth)/sign-in");
          } catch (error) {
            console.error("Logout error:", error);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* App Settings */}
      <SectionDivider title="Settings" />
      <View style={styles.section}>
        <SettingItem
          icon="notifications"
          title="Notifications"
          subtitle="Push notifications"
          showSwitch
          switchValue={notifications}
          onSwitchChange={setNotifications}
          iconColor="#FFB74D"
          showArrow={false}
        />
        <SettingItem
          icon="cloud-offline"
          title="Offline Mode"
          subtitle="Save data"
          showSwitch
          switchValue={offline}
          onSwitchChange={setOffline}
          iconColor="#4FC3F7"
          showArrow={false}
        />
        <SettingItem
          icon="musical-note"
          title="Audio Quality"
          subtitle="High • 320 kbps"
          onPress={() => handleSetting("Audio Quality")}
          iconColor="#1DB954"
        />
        <SettingItem
          icon="language"
          title="Language"
          subtitle="English"
          onPress={() => handleSetting("Language")}
          iconColor="#9575CD"
        />
      </View>

      {/* Account Settings */}
      <SectionDivider title="Account" />
      <View style={styles.section}>
        <SettingItem
          icon="key"
          title="Change Password"
          onPress={() => handleSetting("Change Password")}
          iconColor="#FF6B6B"
        />
        <SettingItem
          icon="shield-checkmark"
          title="Privacy"
          subtitle="Manage your privacy"
          onPress={() => handleSetting("Privacy")}
          iconColor="#4FC3F7"
        />
        <SettingItem
          icon="help-circle"
          title="Help & Support"
          onPress={() => handleSetting("Help & Support")}
          iconColor="#FFB74D"
        />
        <SettingItem
          icon="information-circle"
          title="About"
          subtitle="Version 1.0.0"
          onPress={() => handleSetting("About")}
          iconColor="#9575CD"
        />
      </View>

      {/* Security & Sessions */}
      <SectionDivider title="Security" />
      <SessionsManager style={{ marginBottom: 20 }} />

      {/* Logout Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={22} color="#FF6B6B" />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 40,
  },
  sectionDivider: {
    marginTop: 20,
    marginBottom: 12,
  },
  sectionDividerText: {
    fontSize: 14,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.4)",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  section: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    overflow: "hidden",
  },
  settingItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  textContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.5)",
    fontWeight: "500",
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    paddingVertical: 16,
    backgroundColor: "rgba(255, 107, 107, 0.15)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FF6B6B",
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FF6B6B",
  },
});
