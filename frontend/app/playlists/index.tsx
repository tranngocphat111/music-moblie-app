import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { API_URL } from "@/constants/Api";
import TabBar from "@/components/home/TabBar";
import NowPlayingBar from "@/components/home/NowPlayingBar";
import { useAuth } from "@/contexts/AuthContext";
import { useAudio } from "@/contexts/AudioContext";
import { useSongsCatalog } from "@/contexts/SongsCatalogContext";
import type { Song } from "@/types";

interface Playlist {
  playlist_id: number;
  name: string;
  description?: string;
  image_url?: string;
  created_at: Date;
  songs: any[];
}

interface FavoriteSong {
  song_id: string;
  title: string;
  image_url: string;
  artist: string;
  duration: number;
  audio_url: string;
}

// Animated Favorite Item Component - MOVED OUTSIDE to prevent re-creation
const AnimatedFavoriteItem = React.memo(
  ({
    item,
    index,
    isCurrentSong,
    onPress,
    onRemove,
    songsMap,
  }: {
    item: FavoriteSong;
    index: number;
    isCurrentSong: boolean;
    onPress: () => void;
    onRemove: (songId: string) => void;
    songsMap: any;
  }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(40)).current;
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const imageScaleAnim = useRef(new Animated.Value(0.8)).current;
    const glowAnim = useRef(new Animated.Value(0)).current;

    // Entrance animation - chỉ chạy 1 lần
    useEffect(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 700,
          delay: index * 50,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          delay: index * 50,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.spring(imageScaleAnim, {
          toValue: 1,
          delay: index * 50 + 100,
          tension: 50,
          friction: 6,
          useNativeDriver: true,
        }),
      ]).start();
    }, []); // Empty deps - chỉ chạy khi mount

    // Glow animation cho current song
    useEffect(() => {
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
    }, [isCurrentSong]); // Chỉ chạy khi isCurrentSong thay đổi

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

    const imageUri =
      item.image_url && item.image_url.trim() !== "" ? item.image_url : null;
    const glowOpacity = glowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 0.8],
    });

    return (
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
        }}
      >
        {isCurrentSong && (
          <Animated.View style={[styles.glowEffect, { opacity: glowOpacity }]}>
            <LinearGradient
              colors={["rgba(29, 185, 84, 0.2)", "transparent"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}
        <TouchableOpacity
          style={[
            styles.favoriteItem,
            isCurrentSong && styles.selectedFavoriteItem,
          ]}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={0.9}
        >
          <Animated.View
            style={{
              transform: [{ scale: imageScaleAnim }],
            }}
          >
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.favoriteImage} />
            ) : (
              <View style={[styles.favoriteImage, styles.favoritePlaceholder]}>
                <Ionicons name="musical-note" size={24} color="#1DB954" />
              </View>
            )}
            {isCurrentSong && (
              <View style={styles.playingIndicator}>
                <Ionicons name="volume-high" size={14} color="#1DB954" />
              </View>
            )}
          </Animated.View>
          <View style={styles.favoriteInfo}>
            <Text
              style={[
                styles.favoriteTitle,
                isCurrentSong && styles.currentFavoriteTitle,
              ]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text
              style={[
                styles.favoriteArtist,
                isCurrentSong && styles.currentFavoriteArtist,
              ]}
              numberOfLines={1}
            >
              {item.artist}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.favoriteHeart}
            onPress={(e) => {
              e.stopPropagation();
              onRemove(item.song_id);
            }}
          >
            <Ionicons name="heart" size={24} color="#1DB954" />
          </TouchableOpacity>
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

export default function PlaylistsScreen() {
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [activeTab, setActiveTab] = useState<"playlists" | "favorites">(
    "playlists"
  );
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [favorites, setFavorites] = useState<FavoriteSong[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const audio = useAudio();
  const { songsMap } = useSongsCatalog(); // Use shared catalog context

  // Animation refs
  const loadingRotation = useRef(new Animated.Value(0)).current;
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const tabSlideAnim = useRef(new Animated.Value(-50)).current;

  // Set initial tab from URL params
  useEffect(() => {
    if (tab === "favorites") {
      setActiveTab("favorites");
    }
  }, [tab]);

  // Mount animations
  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerFadeAnim, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(tabSlideAnim, {
        toValue: 0,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Loading rotation animation
  useEffect(() => {
    if (loading || refreshing) {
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
  }, [loading, refreshing]);

  useEffect(() => {
    if (user?.email && Object.keys(songsMap).length > 0) {
      loadData();
    }
  }, [user?.email, activeTab, songsMap]);

  const loadData = async (isRefresh = false) => {
    if (!user?.email) return;

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      if (activeTab === "playlists") {
        const response = await fetch(
          `${API_URL}/users/${encodeURIComponent(user.email)}/playlists`
        );
        if (response.ok) {
          const data = await response.json();
          const rawPlaylists = Array.isArray(data) ? data : [];

          // Map playlists with song catalog data
          const mappedPlaylists = rawPlaylists.map((playlist) => {
            const enrichedSongs = Array.isArray(playlist.songs)
              ? playlist.songs.map((song: any) => {
                  const songId = String(song.song_id ?? song.songId ?? "");
                  const catalogSong = songsMap[songId];

                  return {
                    ...song,
                    song_id: song.song_id ?? catalogSong?.song_id ?? songId,
                    title: song.title || catalogSong?.title || "Unknown Song",
                    image_url: song.image_url || catalogSong?.image_url || "",
                    artist:
                      song.artist ||
                      catalogSong?.artist?.name ||
                      catalogSong?.artist ||
                      "Unknown Artist",
                    duration: song.duration ?? catalogSong?.duration ?? 0,
                    audio_url: song.audio_url || catalogSong?.audio_url || "",
                  };
                })
              : [];

            return {
              ...playlist,
              songs: enrichedSongs,
            };
          });

          setPlaylists(mappedPlaylists);
        }
      } else {
        const response = await fetch(
          `${API_URL}/users/${encodeURIComponent(user.email)}/favorites`
        );
        if (response.ok) {
          const data = await response.json();
          const rawFavorites = Array.isArray(data) ? data : [];

          // Map favorites with song catalog data
          const mappedFavorites = rawFavorites.map((fav: any) => {
            const songId = String(fav.song_id ?? fav.songId ?? "");
            const catalogSong = songsMap[songId];

            return {
              ...fav,
              song_id: String(fav.song_id ?? catalogSong?.song_id ?? songId),
              title: fav.title || catalogSong?.title || "Unknown Song",
              image_url: fav.image_url || catalogSong?.image_url || "",
              artist:
                fav.artist ||
                catalogSong?.artist?.name ||
                catalogSong?.artist ||
                "Unknown Artist",
              duration: fav.duration ?? catalogSong?.duration ?? 0,
              audio_url: fav.audio_url || catalogSong?.audio_url || "",
            };
          });

          setFavorites(mappedFavorites);
        }
      }
    } catch (error) {
      // Silently fail
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    loadData(true);
  }, []);

  const handleDeletePlaylist = async (playlistId: number) => {
    Alert.alert(
      "Delete Playlist",
      "Are you sure you want to delete this playlist?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await fetch(
                `${API_URL}/users/${encodeURIComponent(
                  user!.email
                )}/playlists/${playlistId}`,
                { method: "DELETE" }
              );
              if (response.ok) {
                await loadData();
              } else {
                const errorData = await response.json().catch(() => ({ message: "Failed to delete playlist" }));
                Alert.alert("Error", errorData.message || "Failed to delete playlist");
              }
            } catch (error) {
              Alert.alert("Error", "Failed to delete playlist");
            }
          },
        },
      ]
    );
  };

  const handleRemoveFavorite = async (songId: string) => {
    try {
      const response = await fetch(
        `${API_URL}/users/${encodeURIComponent(
          user!.email
        )}/favorites/${songId}`,
        { method: "DELETE" }
      );
      if (response.ok) {
        loadData();
      }
    } catch (error) {
      Alert.alert("Error", "Failed to remove from favorites");
    }
  };

  const renderPlaylistItem = ({ item }: { item: Playlist }) => {
    // Get cover image from first song or use placeholder
    const firstSong =
      item.songs && item.songs.length > 0 ? item.songs[0] : null;
    const coverImage =
      firstSong?.image_url && firstSong.image_url.trim() !== ""
        ? firstSong.image_url
        : null;

    // Get unique artists
    const artists = [
      ...new Set(item.songs.map((s) => s.artist || "Unknown Artist")),
    ];
    const artistText =
      artists.length > 3
        ? `${artists.slice(0, 3).join(", ")}...`
        : artists.join(", ");

    return (
      <TouchableOpacity
        style={styles.playlistCard}
        onPress={() => router.push(`/playlists/${item.playlist_id}` as any)}
      >
        <View style={styles.bookContainer}>
          {/* Book spine shadow effect */}
          <View style={styles.bookSpine} />
          <View style={styles.bookCover}>
            {coverImage ? (
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: coverImage }}
                  style={styles.playlistImage}
                />
                {/* Overlay gradient for book effect */}
                <View style={styles.bookOverlay} />
              </View>
            ) : (
              <View style={[styles.playlistImage, styles.playlistPlaceholder]}>
                <Ionicons name="musical-notes" size={30} color="#1DB954" />
              </View>
            )}
          </View>
        </View>
        <View style={styles.playlistInfo}>
          <Text style={styles.playlistName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.playlistArtists} numberOfLines={1}>
            {artistText || "No artists"}
          </Text>
          <Text style={styles.playlistCount}>
            {item.songs.length} song{item.songs.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={(e) => {
            e.stopPropagation();
            handleDeletePlaylist(item.playlist_id);
          }}
        >
          <Ionicons name="trash-outline" size={20} color="#ff4444" />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const renderFavoriteItem = ({
    item,
    index,
  }: {
    item: FavoriteSong;
    index: number;
  }) => {
    const catalogSong = songsMap[String(item.song_id)];
    const songForAudio: Song = {
      _id: item.song_id,
      song_id:
        typeof item.song_id === "string"
          ? parseInt(item.song_id)
          : item.song_id,
      title: item.title || "Unknown Song",
      image_url: item.image_url,
      artist:
        typeof item.artist === "string"
          ? { artist_id: 0, name: item.artist }
          : { artist_id: 0, name: item.artist || "Unknown Artist" },
      duration: item.duration || 0,
      audio_url: item.audio_url,
      album: { album_id: 0, title: "", release_date: "" },
      lyric: catalogSong?.lyric || [],
    };

    const isCurrentSong = audio.currentSong?.song_id === songForAudio.song_id;

    const handlePress = async () => {
      try {
        const allSongs: Song[] = favorites.map((song) => {
          const catalog = songsMap[String(song.song_id)];
          return {
            _id: song.song_id,
            song_id:
              typeof song.song_id === "string"
                ? parseInt(song.song_id)
                : song.song_id,
            title: song.title,
            image_url: song.image_url,
            artist:
              typeof song.artist === "string"
                ? { artist_id: 0, name: song.artist }
                : { artist_id: 0, name: song.artist },
            duration: song.duration,
            audio_url: song.audio_url,
            album: { album_id: 0, title: "", release_date: "" },
            lyric: catalog?.lyric || [],
          };
        });
        await audio.playSong(songForAudio, index, allSongs);
      } catch (e) {
        // Silently fail
      }
    };

    return (
      <AnimatedFavoriteItem
        item={item}
        index={index}
        isCurrentSong={isCurrentSong}
        onPress={handlePress}
        onRemove={handleRemoveFavorite}
        songsMap={songsMap}
      />
    );
  };

  const spin = loadingRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  // Custom refresh indicator component
  const renderRefreshIndicator = () => {
    if (!refreshing) return null;
    return (
      <View style={styles.refreshIndicatorContainer}>
        <Animated.View
          style={{
            transform: [{ rotate: spin }],
          }}
        >
          <View style={styles.refreshSpinner}>
            <Ionicons name="disc" size={40} color="#1DB954" />
          </View>
        </Animated.View>
        <Text style={styles.refreshText}>Refreshing...</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Animated Header */}
      <Animated.View
        style={[
          styles.header,
          {
            opacity: headerFadeAnim,
            transform: [
              {
                translateY: headerFadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-20, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Text style={styles.headerTitle}>Your Library</Text>
      </Animated.View>

      {/* Animated Tabs */}
      <Animated.View
        style={[
          styles.tabContainer,
          {
            opacity: headerFadeAnim,
            transform: [{ translateX: tabSlideAnim }],
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.tab, activeTab === "playlists" && styles.activeTab]}
          onPress={() => setActiveTab("playlists")}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "playlists" && styles.activeTabText,
            ]}
          >
            Playlists
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "favorites" && styles.activeTab]}
          onPress={() => setActiveTab("favorites")}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "favorites" && styles.activeTabText,
            ]}
          >
            Favorites
          </Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Content */}
      {loading ? (
        <LinearGradient
          colors={["#1a1a1a", "#121212", "#0a0a0a"]}
          style={styles.loadingContainer}
        >
          <Animated.View
            style={{
              transform: [{ rotate: spin }],
            }}
          >
            <View style={styles.loadingSpinner}>
              <Ionicons name="disc" size={60} color="#1DB954" />
            </View>
          </Animated.View>
          <Text style={styles.loadingText}>Loading {activeTab}...</Text>
        </LinearGradient>
      ) : activeTab === "playlists" ? (
        <View style={styles.listWrapper}>
          {renderRefreshIndicator()}
          <FlatList
            data={playlists}
            renderItem={renderPlaylistItem}
            keyExtractor={(item) => item.playlist_id.toString()}
            contentContainerStyle={[
              styles.listContent,
              playlists.length === 0 && styles.listContentEmpty,
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="transparent"
                colors={['transparent']}
                progressBackgroundColor="transparent"
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="musical-notes-outline" size={80} color="#444" />
                <Text style={styles.emptyText}>No playlists yet</Text>
                <Text style={styles.emptySubtext}>
                  Create your first playlist by adding songs!
                </Text>
              </View>
            }
          />
        </View>
      ) : (
        <View style={styles.listWrapper}>
          {renderRefreshIndicator()}
          <FlatList
            data={favorites}
            renderItem={({ item, index }) => renderFavoriteItem({ item, index })}
            keyExtractor={(item) => item.song_id}
            contentContainerStyle={[
              styles.listContent,
              favorites.length === 0 && styles.listContentEmpty,
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="transparent"
                colors={['transparent']}
                progressBackgroundColor="transparent"
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="heart-outline" size={80} color="#444" />
                <Text style={styles.emptyText}>No favorites yet</Text>
                <Text style={styles.emptySubtext}>
                  Add songs to your favorites to see them here!
                </Text>
              </View>
            }
          />
        </View>
      )}

      <View style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
        <NowPlayingBar />
        <TabBar />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#fff",
  },
  tabContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#282828",
  },
  activeTab: {
    backgroundColor: "#1DB954",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#888",
  },
  activeTabText: {
    color: "#fff",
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
  listWrapper: {
    flex: 1,
    position: 'relative',
  },
  listContent: {
    paddingBottom: 100,
    flexGrow: 1,
  },
  listContentEmpty: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 400,
  },
  playlistCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    marginHorizontal: 16,
  },
  bookContainer: {
    position: "relative",
    marginRight: 12,
  },
  bookSpine: {
    position: "absolute",
    left: -4,
    top: 4,
    bottom: 4,
    width: 4,
    backgroundColor: "#0a0a0a",
    borderRadius: 2,
    shadowColor: "#000",
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
    elevation: 5,
  },
  bookCover: {
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
  },
  imageWrapper: {
    position: "relative",
    width: 60,
    height: 60,
  },
  playlistImage: {
    width: 60,
    height: 60,
    borderRadius: 4,
    backgroundColor: "#282828",
  },
  playlistPlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  bookOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 4,
    borderLeftWidth: 2,
    borderLeftColor: "rgba(255, 255, 255, 0.1)",
    borderRightWidth: 1,
    borderRightColor: "rgba(0, 0, 0, 0.3)",
    pointerEvents: "none",
  },
  playlistInfo: {
    flex: 1,
    marginLeft: 12,
  },
  playlistName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  playlistArtists: {
    fontSize: 12,
    color: "#b3b3b3",
    marginBottom: 2,
  },
  playlistCount: {
    fontSize: 13,
    color: "#888",
  },
  deleteButton: {
    padding: 8,
  },
  favoriteItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#282828",
    backgroundColor: "transparent",
  },
  selectedFavoriteItem: {
    backgroundColor: "rgba(29, 185, 84, 0.08)",
    borderLeftWidth: 4,
    borderLeftColor: "#1DB954",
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
    zIndex: 0,
  },
  favoriteImage: {
    width: 50,
    height: 50,
    borderRadius: 6,
    backgroundColor: "#282828",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  favoritePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  playingIndicator: {
    position: "absolute",
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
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
  favoriteInfo: {
    flex: 1,
    marginLeft: 12,
  },
  favoriteTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: "#fff",
    marginBottom: 4,
  },
  currentFavoriteTitle: {
    color: "#1DB954",
    fontWeight: "700",
  },
  favoriteArtist: {
    fontSize: 13,
    color: "#888",
  },
  currentFavoriteArtist: {
    color: "#1ed760",
  },
  favoriteHeart: {
    padding: 8,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
  },
  refreshIndicatorContainer: {
    position: 'absolute',
    top: 20,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  refreshSpinner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "rgba(29, 185, 84, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1DB954",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 10,
  },
  refreshText: {
    fontSize: 14,
    color: "#1DB954",
    fontWeight: "600",
    marginTop: 8,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#888",
    marginTop: 8,
    textAlign: "center",
  },
});
