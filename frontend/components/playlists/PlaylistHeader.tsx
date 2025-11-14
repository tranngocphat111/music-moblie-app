import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Animated,
  Dimensions,
  Easing,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const HEADER_HEIGHT = SCREEN_HEIGHT * 0.35;

interface PlaylistHeaderProps {
  playlistName: string;
  songCount: number;
  totalDuration: number;
  editMode: boolean;
  editName: string;
  headerTranslateY: Animated.AnimatedInterpolation<number>;
  headerScale: Animated.AnimatedInterpolation<number>;
  contentOpacity: Animated.AnimatedInterpolation<number>;
  playButtonScale: Animated.Value;
  onEditNameChange: (name: string) => void;
  onEditModeToggle: (enabled: boolean) => void;
  onSavePlaylistName: () => void;
  onPlayAll: () => void;
  onAnimatePlayButton: () => void;
}

const PlaylistHeader: React.FC<PlaylistHeaderProps> = ({
  playlistName,
  songCount,
  totalDuration,
  editMode,
  editName,
  headerTranslateY,
  headerScale,
  contentOpacity,
  playButtonScale,
  onEditNameChange,
  onEditModeToggle,
  onSavePlaylistName,
  onPlayAll,
  onAnimatePlayButton,
}) => {
  // Animation values - Tách riêng cho native và JS animations
  const pulseAnim = useRef(new Animated.Value(1)).current; // For transform (native)
  const iconRotateAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.5)).current; // For shadow (JS only)
  const fadeInAnim = useRef(new Animated.Value(0)).current; // For opacity (native)
  const bounceAnim = useRef(new Animated.Value(0)).current;

  // Enhanced animations cho icon
  useEffect(() => {
    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 2000,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Glow effect
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 2500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(glowAnim, {
          toValue: 0,
          duration: 2500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    ).start();

    // Staggered fade in animation
    Animated.sequence([
      Animated.timing(fadeInAnim, {
        toValue: 1,
        duration: 1000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(bounceAnim, {
        toValue: 1,
        tension: 40,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Subtle rotation for icon
  const iconRotation = iconRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 0.9],
  });

  return (
    <Animated.View
      style={[
        styles.headerWrapper,
        {
          opacity: fadeInAnim,
          transform: [
            { translateY: headerTranslateY },
            { scale: headerScale },
          ],
        },
      ]}
    >
      <View style={styles.playlistHeader}>
        {/* Icon với pulse animation - chỉ dùng transform */}
        <Animated.View 
          style={[
            styles.playlistIconContainer,
            {
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          {/* Glow layer riêng với JS animation cho shadow */}
          <Animated.View
            style={[
              styles.playlistIconBg,
              {
                shadowOpacity: glowOpacity,
              },
            ]}
          >
            <Ionicons name="musical-notes" size={50} color="#1DB954" />
          </Animated.View>
        </Animated.View>

        <Animated.View style={[styles.contentWrapper, { opacity: contentOpacity }]}>
          {editMode ? (
            <View style={styles.editContainer}>
              <TextInput
                style={styles.editInput}
                value={editName}
                onChangeText={onEditNameChange}
                placeholder="Playlist name"
                placeholderTextColor="#888"
                autoFocus
              />
              <View style={styles.editButtons}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => onEditModeToggle(false)}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={onSavePlaylistName}>
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.playlistNameSection}>
              <TouchableOpacity 
                style={styles.playlistNameContainer}
                onPress={() => onEditModeToggle(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.playlistName}>{playlistName}</Text>
                <Ionicons name="create-outline" size={20} color="#1DB954" />
              </TouchableOpacity>
            </View>
          )}

          <Animated.View 
            style={[
              styles.statsContainer,
              { 
                opacity: fadeInAnim,
                transform: [{ translateY: fadeInAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                })}]
              }
            ]}
          >
            <View style={styles.statItem}>
              <Ionicons name="musical-note" size={16} color="#1DB954" />
              <Text style={styles.statText}>
                {songCount} song{songCount !== 1 ? "s" : ""}
              </Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={16} color="#1DB954" />
              <Text style={styles.statText}>
                {Math.floor(totalDuration / 60)} min
              </Text>
            </View>
          </Animated.View>

          {/* Play Button with enhanced animation */}
          {songCount > 0 && (
            <Animated.View 
              style={{ 
                transform: [{ scale: playButtonScale }],
                opacity: fadeInAnim,
              }}
            >
              <TouchableOpacity 
                activeOpacity={0.85}
                onPress={() => {
                  onAnimatePlayButton();
                  onPlayAll();
                }}
              >
                <LinearGradient
                  colors={['#1DB954', '#1ed760', '#1DB954']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.playButton}
                >
                  <Ionicons name="play" size={24} color="#fff" />
                  <Text style={styles.playButtonText}>Play All</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          )}
        </Animated.View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  headerWrapper: {
    width: "100%",
  },
  playlistHeader: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 24,
    minHeight: HEADER_HEIGHT,
    justifyContent: "center",
    width: "100%",
  },
  contentWrapper: {
    width: "100%",
    alignItems: "center",
  },
  playlistIconContainer: {
    marginBottom: 20,
  },
  playlistIconBg: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#1DB954",
    // Shadow sẽ được animate bởi glowAnim
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 8 },
    // shadowOpacity: animated
    shadowRadius: 25,
    elevation: 15,
  },
  playlistNameSection: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  playlistNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  playlistName: {
    fontSize: 26,
    fontWeight: "800",
    color: "#fff",
    textAlign: "center",
    letterSpacing: 0.3,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    gap: 16,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: "#333",
  },
  statText: {
    fontSize: 13,
    color: "#b3b3b3",
    fontWeight: "500",
  },
  playButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 30,
    marginTop: 20,
    gap: 10,
    alignSelf: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
    minWidth: 160,
  },
  playButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.5,
  },
  editContainer: {
    alignItems: "center",
    marginBottom: 12,
  },
  editInput: {
    backgroundColor: "#282828",
    borderRadius: 12,
    padding: 14,
    fontSize: 20,
    color: "#fff",
    marginBottom: 16,
    textAlign: "center",
    fontWeight: "600",
    minWidth: 250,
    borderWidth: 2,
    borderColor: "#1DB954",
  },
  editButtons: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#282828",
  },
  cancelButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: "#1DB954",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
});

export default PlaylistHeader;
