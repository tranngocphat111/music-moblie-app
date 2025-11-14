import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

export default function PremiumBanner() {
  return (
    <View style={styles.container}>
      <TouchableOpacity activeOpacity={0.9}>
        <LinearGradient
          colors={["#FFD700", "#FFA500", "#FF6B6B"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.premiumCard}
        >
          {/* Crown Icon */}
          <View style={styles.crownContainer}>
            <Ionicons name="diamond" size={32} color="#000" />
          </View>

          {/* Premium Info */}
          <View style={styles.textContainer}>
            <View style={styles.premiumBadge}>
              <Text style={styles.badgeText}>PREMIUM</Text>
            </View>
            <Text style={styles.premiumTitle}>Upgrade to Premium</Text>
            <Text style={styles.premiumSubtitle}>
              Ad-free music • Offline playback • Unlimited skips
            </Text>
          </View>

          {/* CTA Button */}
          <TouchableOpacity style={styles.upgradeButton}>
            <Text style={styles.upgradeButtonText}>Get Premium</Text>
            <Ionicons name="arrow-forward" size={18} color="#000" />
          </TouchableOpacity>

          {/* Decorative circles */}
          <View style={[styles.circle, styles.circle1]} />
          <View style={[styles.circle, styles.circle2]} />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
  },
  premiumCard: {
    borderRadius: 20,
    padding: 24,
    position: "relative",
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  crownContainer: {
    position: "absolute",
    top: 20,
    right: 20,
    opacity: 0.3,
  },
  textContainer: {
    marginBottom: 20,
  },
  premiumBadge: {
    backgroundColor: "rgba(0, 0, 0, 0.2)",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#000",
    letterSpacing: 1,
  },
  premiumTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#000",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  premiumSubtitle: {
    fontSize: 14,
    color: "rgba(0, 0, 0, 0.7)",
    fontWeight: "600",
    lineHeight: 20,
  },
  upgradeButton: {
    flexDirection: "row",
    backgroundColor: "#000",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "flex-start",
  },
  upgradeButtonText: {
    color: "#FFD700",
    fontSize: 16,
    fontWeight: "bold",
  },
  circle: {
    position: "absolute",
    borderRadius: 1000,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  circle1: {
    width: 100,
    height: 100,
    bottom: -30,
    right: -20,
  },
  circle2: {
    width: 60,
    height: 60,
    top: -10,
    left: -10,
  },
});
