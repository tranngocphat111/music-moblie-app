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
  FlatList,
  Easing,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFetchArtistDetail } from "@/hooks/useFetchArtistDetail";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import { useAudio } from "@/contexts/AudioContext";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const HEADER_HEIGHT = SCREEN_HEIGHT * 0.45;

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
  artistName: {
    fontSize: 36,
    fontWeight: "900",
    color: COLORS.primaryText,
    marginBottom: 12,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  statBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statText: {
    fontSize: 14,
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
  bioSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  bioTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 8,
  },
  bioText: {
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
  viewAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.accent,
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
  },
  selectedSongCard: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderColor: COLORS.accent,
  },
  songCover: {
    width: 56,
    height: 56,
    borderRadius: 8,
    marginRight: 12,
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
  songMeta: {
    fontSize: 13,
    color: COLORS.secondaryText,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    alignItems: "center",
  },
  albumsContainer: {
    paddingLeft: 20,
    marginBottom: 24,
  },
  albumCard: {
    width: 160,
    marginRight: 16,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  albumImage: {
    width: 144,
    height: 144,
    borderRadius: 8,
    marginBottom: 8,
  },
  albumTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  albumYear: {
    fontSize: 12,
    color: COLORS.secondaryText,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingSpinner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(29, 185, 84, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  loadingText: {
    fontSize: 16,
    color: "#b3b3b3",
    fontWeight: "600",
    marginTop: 8,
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

const ArtistDetailScreen: React.FC = () => {
  const { id } = useLocalSearchParams();
  const { artist, loading, error } = useFetchArtistDetail(id);
  const audio = useAudio();

  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const loadingRotation = useRef(new Animated.Value(0)).current;

  // Start fade-in animation when component mounts
  React.useEffect(() => {
    if (artist) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }).start();
    }
  }, [artist]);

  // Loading rotation animation
  React.useEffect(() => {
    if (loading) {
      Animated.loop(
        Animated.timing(loadingRotation, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      ).start();
    } else {
      loadingRotation.setValue(0);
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

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <LinearGradient
          colors={['#1a1a1a', '#121212', '#0a0a0a']}
          style={styles.gradient}
        >
          <View style={styles.loadingContainer}>
            <Animated.View
              style={{
                transform: [{ rotate: spin }],
              }}
            >
              <View style={styles.loadingSpinner}>
                <Ionicons name="disc" size={60} color="#1DB954" />
              </View>
            </Animated.View>
            <Text style={styles.loadingText}>
              Loading artist...
            </Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (error || !artist) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <LinearGradient
          colors={["#1DB954", "#0d5c2f", "#0a3d1f", "#121212"]}
          locations={[0, 0.15, 0.25, 0.4]}
          style={styles.gradient}
        >
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error || "Artist not found"}</Text>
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
              source={{ uri: artist.image_url }}
              style={styles.headerImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={["transparent", "rgba(0,0,0,0.3)", "rgba(18,18,18,0.95)"]}
              style={styles.headerOverlay}
            />

            {/* Artist Info Overlay */}
            <Animated.View
              style={[styles.headerContent, { opacity: contentOpacity }]}
            >
              <Text style={styles.artistName}>{artist.name}</Text>
              <View style={styles.statsRow}>
                <View style={styles.statBadge}>
                  <Ionicons
                    name="disc-outline"
                    size={16}
                    color={COLORS.primaryText}
                  />
                  <Text style={styles.statText}>
                    {artist.albums.length} Albums
                  </Text>
                </View>
                <View style={styles.statBadge}>
                  <Ionicons
                    name="musical-notes-outline"
                    size={16}
                    color={COLORS.primaryText}
                  />
                  <Text style={styles.statText}>
                    {artist.songs.length} Songs
                  </Text>
                </View>
              </View>
            </Animated.View>
          </Animated.View>

          {/* Content Container */}
          <View style={styles.contentContainer}>
            {/* Bio Section */}
            {artist.bio && (
              <View style={styles.bioSection}>
                <Text style={styles.bioTitle}>About</Text>
                <Text style={styles.bioText}>{artist.bio}</Text>
              </View>
            )}

            {/* Popular Songs Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Popular Songs</Text>
            </View>

            {artist.songs.slice(0, 5).map((song, index) => (
              <TouchableOpacity
                key={song.song_id}
                style={[
                  styles.songCard,
                  audio.currentSong?.song_id === song.song_id &&
                    styles.selectedSongCard,
                ]}
                onPress={async () => {
                  try {
                    await audio.playSong(song, index, artist.songs);
                  } catch (e) {
                    console.error("Failed to play song from artist", e);
                  }
                }}
              >
                <Image
                  source={{ uri: song.image_url }}
                  style={styles.songCover}
                />
                <View style={styles.songInfo}>
                  <Text style={styles.songTitle} numberOfLines={1}>
                    {song.title}
                  </Text>
                  <Text style={styles.songMeta} numberOfLines={1}>
                    {song.artist.name} • {song.album.title}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.playButton}
                  onPress={async (e) => {
                    e.stopPropagation();
                    try {
                      await audio.playSong(song, index, artist.songs);
                    } catch (e) {
                      console.error("Failed to play song from artist", e);
                    }
                  }}
                >
                  <Ionicons
                    name={
                      audio.currentSong?.song_id === song.song_id
                        ? "pause"
                        : "play"
                    }
                    size={20}
                    color={COLORS.background}
                  />
                </TouchableOpacity>
              </TouchableOpacity>
            ))}

            {/* Albums Section */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Albums</Text>
            </View>

            <FlatList
              data={artist.albums}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.albumsContainer}
              keyExtractor={(item) => item.album_id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.albumCard}
                  onPress={() => router.push(`/albums/${item.album_id}` as any)}
                >
                  <Image
                    source={{ uri: artist.image_url }}
                    style={styles.albumImage}
                  />
                  <Text style={styles.albumTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.albumYear} numberOfLines={1}>
                    {item.release_date
                      ? new Date(item.release_date).getFullYear()
                      : ""}
                  </Text>
                </TouchableOpacity>
              )}
            />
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

export default ArtistDetailScreen;
