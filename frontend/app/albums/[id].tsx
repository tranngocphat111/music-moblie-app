import { COLORS } from "@/constants/Colors";
import { LinearGradient } from "expo-linear-gradient";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFetchAlbumDetail } from "@/hooks/useFetchAlbumDetail";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import { useAudio } from "@/contexts/AudioContext";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const HEADER_HEIGHT = SCREEN_HEIGHT * 0.45;

// Animated Song Item Component
const AlbumSongItem = React.memo(({ song, index, isCurrentSong, isPlaying, onPress }: any) => {
  // Start with visible state instead of 0 to show immediately
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const imageScaleAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Entrance animations - reduced delay so all songs appear quickly
  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        delay: index * 30, // Reduced from 60ms to 30ms
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        delay: index * 30, // Reduced from 60ms to 30ms
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(imageScaleAnim, {
        toValue: 1,
        delay: index * 30 + 50, // Reduced from 60ms + 100ms to 30ms + 50ms
        tension: 50,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Glow animation for current song
  React.useEffect(() => {
    if (isCurrentSong) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(glowAnim, {
            toValue: 0,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      ).start();
    } else {
      glowAnim.setValue(0);
    }
  }, [isCurrentSong]);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 100,
      friction: 5,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [
          { translateY: slideAnim },
          { scale: scaleAnim },
        ],
      }}
    >
      {isCurrentSong && (
        <Animated.View
          style={[
            styles.glowEffect,
            { opacity: glowOpacity },
          ]}
        >
          <LinearGradient
            colors={['rgba(29, 185, 84, 0.2)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      )}
      <TouchableOpacity
        style={[
          styles.songCard,
          isCurrentSong && styles.selectedSongCard,
        ]}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={0.9}
      >
        <Text style={[
          styles.songNumber,
          isCurrentSong && styles.currentSongNumber
        ]}>
          {String(index + 1).padStart(2, "0")}
        </Text>
        <Animated.View
          style={{
            transform: [{ scale: imageScaleAnim }],
            position: "relative",
          }}
        >
          <Image
            source={{ uri: song.image_url }}
            style={styles.songCover}
          />
          {isCurrentSong && (
            <View style={styles.playingIndicator}>
              <Ionicons 
                name={isPlaying ? "pause" : "play"} 
                size={16} 
                color="#1DB954" 
              />
            </View>
          )}
        </Animated.View>
        <View style={styles.songInfo}>
          <Text style={[
            styles.songTitle,
            isCurrentSong && styles.currentSongTitle
          ]} numberOfLines={1}>
            {song.title}
          </Text>
          <Text style={[
            styles.songMeta,
            isCurrentSong && styles.currentSongMeta
          ]} numberOfLines={1}>
            {song.artist.name}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  headerImage: {
    height: HEADER_HEIGHT,
    width: SCREEN_WIDTH,
  },
  headerOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  headerContent: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    paddingBottom: 32,
  },
  backButton: {
    position: "absolute",
    top: 16,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  albumTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: COLORS.primaryText,
    marginBottom: 8,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  albumArtist: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primaryText,
  },
  contentContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -24,
    paddingTop: 24,
  },
  descriptionSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 14,
    color: COLORS.secondaryText,
    lineHeight: 22,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.primaryText,
  },
  songCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.05)",
    marginHorizontal: 20,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    position: "relative",
  },
  selectedSongCard: {
    backgroundColor: "rgba(29, 185, 84, 0.08)",
    borderLeftWidth: 4,
    borderLeftColor: "#1DB954",
    borderColor: "rgba(29, 185, 84, 0.3)",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  glowEffect: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
    overflow: "hidden",
  },
  songNumber: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.secondaryText,
    width: 24,
    marginRight: 12,
    textAlign: "center",
  },
  currentSongNumber: {
    color: "#1DB954",
    fontWeight: "700",
  },
  songCover: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "#282828",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  playingIndicator: {
    position: "absolute",
    bottom: -2,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#1DB954",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 5,
  },
  songInfo: {
    flex: 1,
    marginRight: 12,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  currentSongTitle: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  songMeta: {
    fontSize: 13,
    color: COLORS.secondaryText,
  },
  currentSongMeta: {
    color: "rgba(255, 255, 255, 0.7)",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  loadingGlowRing: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#1DB954",
    opacity: 0.2,
  },
  loadingSpinnerGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 15,
  },
  loadingSpinner: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  loadingDotsContainer: {
    marginTop: 24,
    marginBottom: 12,
  },
  loadingDots: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1DB954",
  },
  loadingText: {
    fontSize: 16,
    color: "#b3b3b3",
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.error,
    textAlign: "center",
  },
});

const AlbumDetailScreen: React.FC = () => {
  const { id } = useLocalSearchParams();
  const { album, loading, error } = useFetchAlbumDetail(id);
  const audio = useAudio();

  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const loadingRotation = useRef(new Animated.Value(0)).current;
  const loadingPulse = useRef(new Animated.Value(1)).current;
  const loadingGlow = useRef(new Animated.Value(0)).current;
  const loadingTextFade = useRef(new Animated.Value(0)).current;
  const dot1Anim = useRef(new Animated.Value(0.4)).current;
  const dot2Anim = useRef(new Animated.Value(0.4)).current;
  const dot3Anim = useRef(new Animated.Value(0.4)).current;

  // Start fade-in animation when component mounts
  React.useEffect(() => {
    if (album) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }
  }, [album]);

  // Loading animations
  React.useEffect(() => {
    if (loading) {
      // Rotation animation
      Animated.loop(
        Animated.timing(loadingRotation, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();

      // Pulse animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(loadingPulse, {
            toValue: 1.15,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(loadingPulse, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Glow animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(loadingGlow, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(loadingGlow, {
            toValue: 0,
            duration: 1500,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      // Text fade animation
      Animated.sequence([
        Animated.timing(loadingTextFade, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start();

      // Dots animation (staggered bounce)
      const createDotAnimation = (dotAnim: Animated.Value, delay: number) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(dotAnim, {
              toValue: 1,
              duration: 400,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(dotAnim, {
              toValue: 0.4,
              duration: 400,
              easing: Easing.in(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.delay(400),
          ])
        );
      };

      createDotAnimation(dot1Anim, 0).start();
      createDotAnimation(dot2Anim, 200).start();
      createDotAnimation(dot3Anim, 400).start();
    } else {
      loadingRotation.setValue(0);
      loadingPulse.setValue(1);
      loadingGlow.setValue(0);
      loadingTextFade.setValue(0);
      dot1Anim.setValue(0.4);
      dot2Anim.setValue(0.4);
      dot3Anim.setValue(0.4);
    }
  }, [loading]);

  // Parallax effect for header image
  const headerTranslateY = scrollY.interpolate({
    inputRange: [0, HEADER_HEIGHT],
    outputRange: [0, -HEADER_HEIGHT * 0.5],
    extrapolate: "clamp",
  });

  const headerScale = scrollY.interpolate({
    inputRange: [-100, 0, HEADER_HEIGHT],
    outputRange: [1.2, 1, 0.9],
    extrapolate: "clamp",
  });

  const contentOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  const spin = loadingRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const glowOpacity = loadingGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <LinearGradient
          colors={['#1a1a1a', '#121212', '#0a0a0a', '#000000']}
          locations={[0, 0.3, 0.7, 1]}
          style={styles.gradient}
        >
          <View style={styles.loadingContainer}>
            {/* Outer glow ring */}
            <Animated.View
              style={[
                styles.loadingGlowRing,
                {
                  opacity: glowOpacity,
                  transform: [{ scale: loadingPulse }],
                },
              ]}
            />
            
            {/* Main spinner */}
            <Animated.View
              style={{
                transform: [
                  { rotate: spin },
                  { scale: loadingPulse },
                ],
              }}
            >
              <LinearGradient
                colors={['#1DB954', '#1ed760', '#1DB954']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.loadingSpinnerGradient}
              >
                <View style={styles.loadingSpinner}>
                  <Ionicons name="disc" size={60} color="#FFFFFF" />
                </View>
              </LinearGradient>
            </Animated.View>

            {/* Loading dots animation */}
            <Animated.View
              style={[
                styles.loadingDotsContainer,
                { opacity: loadingTextFade },
              ]}
            >
              <View style={styles.loadingDots}>
                <Animated.View
                  style={[
                    styles.loadingDot,
                    {
                      opacity: dot1Anim,
                      transform: [
                        {
                          scale: dot1Anim.interpolate({
                            inputRange: [0.4, 1],
                            outputRange: [0.8, 1.2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.loadingDot,
                    {
                      opacity: dot2Anim,
                      transform: [
                        {
                          scale: dot2Anim.interpolate({
                            inputRange: [0.4, 1],
                            outputRange: [0.8, 1.2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.loadingDot,
                    {
                      opacity: dot3Anim,
                      transform: [
                        {
                          scale: dot3Anim.interpolate({
                            inputRange: [0.4, 1],
                            outputRange: [0.8, 1.2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              </View>
            </Animated.View>

            <Animated.Text
              style={[
                styles.loadingText,
                { opacity: loadingTextFade },
              ]}
            >
              Loading album...
            </Animated.Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (error || !album) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <LinearGradient
          colors={["#1DB954", "#0d5c2f", "#0a3d1f", "#121212"]}
          locations={[0, 0.15, 0.25, 0.4]}
          style={styles.gradient}
        >
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error || "Album not found"}</Text>
            <TouchableOpacity
              style={[styles.backButton, { marginTop: 20 }]}
              onPress={() => router.back()}
            >
              <Text style={{ color: COLORS.primaryText }}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  // Calculate total duration
  const totalDuration = album.songs.reduce(
    (acc, song) => acc + song.duration,
    0
  );
  const totalMinutes = Math.floor(totalDuration / 60);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={styles.gradient}>
        {/* Back Button - Fixed position */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.primaryText} />
        </TouchableOpacity>

        <Animated.ScrollView
          style={styles.container}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 160 }}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
        >
          {/* Header Image with Overlay and Parallax */}
          <Animated.View
            style={{
              opacity: fadeAnim,
              transform: [
                { translateY: headerTranslateY },
                { scale: headerScale },
              ],
            }}
          >
            <Image
              source={{ uri: album.image_url }}
              style={styles.headerImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.3)", "rgba(18,18,18,0.95)"]}
              style={styles.headerOverlay}
            />

            {/* Album Info Overlay */}
            <Animated.View
              style={[styles.headerContent, { opacity: contentOpacity }]}
            >
              <Text style={styles.albumTitle}>{album.title}</Text>
              <Text style={styles.albumArtist}>{album.artist}</Text>
              <View style={styles.metaRow}>
                <View style={styles.metaBadge}>
                  <Ionicons
                    name="calendar-outline"
                    size={14}
                    color={COLORS.primaryText}
                  />
                  <Text style={styles.metaText}>
                    {new Date(album.release_date).getFullYear()}
                  </Text>
                </View>
                <View style={styles.metaBadge}>
                  <Ionicons
                    name="musical-notes-outline"
                    size={14}
                    color={COLORS.primaryText}
                  />
                  <Text style={styles.metaText}>
                    {album.songs.length} Songs
                  </Text>
                </View>
                <View style={styles.metaBadge}>
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={COLORS.primaryText}
                  />
                  <Text style={styles.metaText}>{totalMinutes} min</Text>
                </View>
              </View>
            </Animated.View>
          </Animated.View>

          {/* Content Container */}
          <View style={styles.contentContainer}>
            {/* Description Section */}
            {album.description && (
              <View style={styles.descriptionSection}>
                <Text style={styles.descriptionTitle}>About this album</Text>
                <Text style={styles.descriptionText}>{album.description}</Text>
              </View>
            )}

            {/* Songs Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Track List</Text>
            </View>

            {album.songs.map((song, index) => (
              <AlbumSongItem
                key={song.song_id}
                song={song}
                index={index}
                isCurrentSong={audio.currentSong?.song_id === song.song_id}
                isPlaying={audio.currentSong?.song_id === song.song_id && audio.isPlaying}
                onPress={async () => {
                  try {
                    await audio.playSong(song, index, album.songs);
                  } catch (e) {
                    // Silent fail
                  }
                }}
              />
            ))}
          </View>
        </Animated.ScrollView>

        <View style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
          <NowPlayingBar />
          <TabBar />
        </View>
      </View>
    </SafeAreaView>
  );
};

export default AlbumDetailScreen;
