import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/contexts/AuthContext";

interface SessionsManagerProps {
  style?: any;
}

export default function SessionsManager({ style }: SessionsManagerProps) {
  const { logoutAllDevices } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogoutAllDevices = () => {
    Alert.alert(
      "Đăng xuất khỏi tất cả thiết bị",
      "Bạn sẽ bị đăng xuất khỏi tất cả thiết bị đang đăng nhập. Bạn có chắc chắn muốn tiếp tục?",
      [
        {
          text: "Hủy",
          style: "cancel",
        },
        {
          text: "Đăng xuất tất cả",
          style: "destructive",
          onPress: async () => {
            try {
              setIsLoading(true);
              await logoutAllDevices();
              Alert.alert("Thành công", "Đã đăng xuất khỏi tất cả thiết bị");
            } catch (error: any) {
              Alert.alert(
                "Lỗi",
                error.message || "Không thể đăng xuất khỏi tất cả thiết bị"
              );
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Ionicons name="phone-portrait-outline" size={24} color="#1DB954" />
        </View>
        <View style={styles.textContainer}>
          <Text style={styles.title}>Quản lý phiên đăng nhập</Text>
          <Text style={styles.subtitle}>
            Đăng xuất khỏi tất cả thiết bị khác
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogoutAllDevices}
        disabled={isLoading}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={isLoading ? ["#666", "#444"] : ["#dc3545", "#c82333"]}
          style={styles.buttonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="exit-outline" size={20} color="#fff" />
              <Text style={styles.buttonText}>Đăng xuất tất cả thiết bị</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>

      <View style={styles.infoBox}>
        <Ionicons
          name="information-circle-outline"
          size={18}
          color="rgba(255,255,255,0.6)"
        />
        <Text style={styles.infoText}>
          Tính năng này sẽ đăng xuất bạn khỏi tất cả các thiết bị đang đăng nhập
          và xóa toàn bộ phiên làm việc. Bạn sẽ cần đăng nhập lại trên thiết bị
          này.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.6)",
  },
  button: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 16,
  },
  buttonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 8,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#fff",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.6)",
    lineHeight: 18,
  },
});
