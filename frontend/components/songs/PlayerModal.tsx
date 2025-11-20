import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PlayerControls } from "./PlayerControls";
import { QueueList } from "./QueueList";
import { useAuth } from "@/contexts/AuthContext";
import { API_URL } from "@/constants/Api";
import { AddToPlaylistModal } from "../modals/AddToPlaylistModal";

const { width, height } = Dimensions.get("window");

const ESTIMATED_HEADER_HEIGHT = 50;

type Song = any;
type LyricLine = {
  time: number;
  text: string;
};

interface PlayerModalProps {
  selectedSong: Song | null;
  isPlaying: boolean;
  positionMillis: number;
  durationMillis: number;
  currentLyricIndex: number;
  repeatMode: "off" | "all" | "one";
  isShuffleOn: boolean;
  queue: Song[];
  currentIndex: number | null;
  onClose: () => void;
  onSeekStart: () => void;
  onSeekComplete: (value: number) => void;
  onPlayPausePress: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleRepeat: () => void;
  onToggleShuffle: () => void;
  onJumpToQueueItem: (index: number) => void;
}

export function PlayerModal({
  selectedSong,
  isPlaying,
  positionMillis,
  durationMillis,
  currentLyricIndex,
  repeatMode,
  isShuffleOn,
  queue,
  currentIndex,
  onClose,
  onSeekStart,
  onSeekComplete,
  onPlayPausePress,
  onNext,
  onPrevious,
  onToggleRepeat,
  onToggleShuffle,
  onJumpToQueueItem,
}: PlayerModalProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const flatListRef = useRef<FlatList>(null);
  const lyricScrollViewRef = useRef<ScrollView>(null);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [scrollViewLayout, setScrollViewLayout] = useState({ height: 0 });
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const lyricPositions = useRef<number[]>([]).current;
  const [isFavorite, setIsFavorite] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);

  // Load favorite status when song changes or modal opens
  useEffect(() => {
    const loadFavoriteStatus = async () => {
      if (!selectedSong || !user?.email || !selectedSong.song_id) {
        setIsFavorite(false);
        return;
      }
      try {
        const res = await fetch(`${API_URL}/users/${encodeURIComponent(user.email)}/favorites`);
        if (res.ok) {
          const data = await res.json();
          // Compare song_id as numbers to handle type mismatch
          const songIdNum = parseInt(String(selectedSong.song_id));
          if (isNaN(songIdNum)) {
            console.error("Invalid song_id:", selectedSong.song_id);
            setIsFavorite(false);
            return;
          }
          
          const exists = Array.isArray(data) && data.some((s: any) => {
            if (!s || s.song_id === undefined || s.song_id === null) return false;
            // Try multiple comparison methods to handle type mismatches
            const favSongId = s.song_id;
            const favSongIdNum = typeof favSongId === 'number' ? favSongId : parseInt(String(favSongId));
            if (isNaN(favSongIdNum)) return false;
            // Compare both as numbers and as strings to be safe
            return favSongIdNum === songIdNum || String(favSongIdNum) === String(songIdNum);
          });
          
          console.log("Loading favorite status:", {
            songId: selectedSong.song_id,
            songIdNum,
            favoritesCount: Array.isArray(data) ? data.length : 0,
            favorites: Array.isArray(data) ? data.map((s: any) => ({ 
              id: s?.song_id, 
              idNum: s?.song_id ? parseInt(String(s.song_id)) : null 
            })) : [],
            exists,
          });
          
          setIsFavorite(Boolean(exists));
        } else {
          console.error("Failed to load favorites:", res.status);
          setIsFavorite(false);
        }
      } catch (err) {
        console.error("Error loading favorite status:", err);
        setIsFavorite(false);
      }
    };
    // Small delay to ensure modal is fully mounted
    const timer = setTimeout(() => {
      loadFavoriteStatus();
    }, 100);
    return () => clearTimeout(timer);
  }, [selectedSong?.song_id, user?.email]);

  // Reset rotation when song changes
  useEffect(() => {
    rotateAnim.setValue(0);
    lyricPositions.length = 0; // Reset lyric positions when song changes

    // Scroll lyrics back to top when song changes
    if (lyricScrollViewRef.current) {
      lyricScrollViewRef.current.scrollTo({ y: 0, animated: false });
    }
  }, [selectedSong?.song_id]);

  // Rotate the album cover when playing
  useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 10000, // 10 seconds for one full rotation
          useNativeDriver: true,
        })
      ).start();
    } else {
      rotateAnim.stopAnimation();
    }
  }, [isPlaying, rotateAnim]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const handleLyricPress = (time: number, index: number) => {
    // Convert time from seconds to milliseconds
    const timeInMillis = time * 1000;
    // Single tap - seek to this position
    onSeekComplete(timeInMillis);
    // Re-enable auto-scroll after seeking
    setIsUserScrolling(false);
  };

  // Handle manual scroll (Scrubbing)
  const handleScrollBeginDrag = () => {
    // User started scrolling manually - disable auto-scroll
    setIsUserScrolling(true);

    // Clear any existing timeout
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
  };

  const handleScrollEndDrag = () => {
    // User stopped scrolling - re-enable auto-scroll after 3 seconds
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      setIsUserScrolling(false);
    }, 3000);
  };

  // Synchronization: Auto scroll lyrics to center the CURRENT PLAYING LINE
  useEffect(() => {
    if (
      currentLyricIndex > -1 &&
      lyricScrollViewRef.current &&
      activePageIndex === 1 &&
      selectedSong?.lyric &&
      scrollViewLayout.height > 0 &&
      !isUserScrolling &&
      lyricPositions[currentLyricIndex] !== undefined
    ) {
      // Use actual measured position instead of estimation
      const currentLyricY = lyricPositions[currentLyricIndex];

      // To center the current line in the middle of the viewport:
      const targetScrollY = currentLyricY - scrollViewLayout.height / 2;

      lyricScrollViewRef.current?.scrollTo({
        y: Math.max(0, targetScrollY),
        animated: true,
      });
    }
  }, [
    currentLyricIndex,
    activePageIndex,
    selectedSong,
    scrollViewLayout.height,
    isUserScrolling,
    lyricPositions,
  ]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const onScroll = (event: any) => {
    const slideSize = event.nativeEvent.layoutMeasurement.width;
    const index = event.nativeEvent.contentOffset.x / slideSize;
    setActivePageIndex(Math.round(index));
  };

  // Open Add to Playlist modal
  const handleAddToPlaylist = () => {
    if (!selectedSong || !user?.email) return;
    setShowPlaylistModal(true);
  };

  // Toggle favorite with optimistic update
  const handleToggleFavorite = async () => {
    if (!selectedSong || !user?.email) return;
    
    // Optimistic update - update UI immediately
    const previousFavorite = isFavorite;
    setIsFavorite(!isFavorite);
    
    try {
      const songData = {
        song_id: selectedSong.song_id,
        title: selectedSong.title,
        image_url: selectedSong.image_url,
        artist: selectedSong.artist?.name ?? (selectedSong.artist ?? "Unknown"),
        duration: selectedSong.duration,
        audio_url: selectedSong.audio_url,
      };

      if (previousFavorite) {
        // Remove from favorites
        const res = await fetch(
          `${API_URL}/users/${encodeURIComponent(user.email)}/favorites/${selectedSong.song_id}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          const errorText = await res.text();
          console.error("Failed to remove favorite:", res.status, errorText);
          // Rollback on error
          setIsFavorite(previousFavorite);
        }
        // No need to reload - DELETE response already confirms the state
      } else {
        // Add to favorites
        const res = await fetch(
          `${API_URL}/users/${encodeURIComponent(user.email)}/favorites`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(songData),
          }
        );
        if (!res.ok) {
          const errorText = await res.text();
          console.error("Failed to add favorite:", res.status, errorText);
          // If 400, it means already in favorites - reload to sync
          if (res.status === 400) {
            const favRes = await fetch(`${API_URL}/users/${encodeURIComponent(user.email)}/favorites`);
            if (favRes.ok) {
              const data = await favRes.json();
              const songIdNum = parseInt(String(selectedSong.song_id));
              const exists = Array.isArray(data) && data.some((s: any) => {
                if (!s || s.song_id === undefined || s.song_id === null) return false;
                const favSongId = s.song_id;
                const favSongIdNum = typeof favSongId === 'number' ? favSongId : parseInt(String(favSongId));
                if (isNaN(favSongIdNum)) return false;
                return favSongIdNum === songIdNum || String(favSongIdNum) === String(songIdNum);
              });
              setIsFavorite(Boolean(exists));
            }
          } else {
            // Rollback on other errors
            setIsFavorite(previousFavorite);
          }
        }
        // No need to reload - POST response already confirms the state
      }
    } catch (err) {
      console.error("Error toggling favorite:", err);
      // Rollback on error
      setIsFavorite(previousFavorite);
    }
  };

  const renderPlayerPage = () => {
    if (!selectedSong) return null;
    const artistName = selectedSong.artist.name;

    return (
      <View style={styles.pageContent}>
        <View style={styles.albumContainer}>
          <View style={styles.vinylEffect}>
            <Animated.Image
              source={{ uri: selectedSong.image_url }}
              style={[
                styles.modalCover,
                {
                  transform: [{ rotate: spin }],
                },
              ]}
            />
          </View>
        </View>
        <Text style={styles.modalTitle}>{selectedSong.title}</Text>
        <Text style={styles.modalArtist}>{artistName}</Text>
        <Text style={styles.currentLyricText} numberOfLines={2}>
          {currentLyricIndex > -1 &&
          selectedSong.lyric &&
          selectedSong.lyric[currentLyricIndex]
            ? selectedSong.lyric[currentLyricIndex].text
            : ""}
        </Text>

        <View style={styles.playerActionsTop}>
          <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
            <View style={styles.actionButtonInner}>
              <Ionicons name="share-social-outline" size={22} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton} 
            activeOpacity={0.7}
            onPress={handleAddToPlaylist}
          >
            <View style={styles.actionButtonInner}>
              <Ionicons 
                name="add-circle-outline" 
                size={22} 
                color="#FFFFFF" 
              />
            </View>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton} 
            activeOpacity={0.7}
            onPress={handleToggleFavorite}
          >
            <View style={styles.actionButtonInner}>
              <Ionicons 
                name={isFavorite ? "heart" : "heart-outline"} 
                size={22} 
                color={isFavorite ? "#1DB954" : "#FFFFFF"} 
              />
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} activeOpacity={0.7}>
            <View style={styles.actionButtonInner}>
              <Ionicons name="download-outline" size={22} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderLyricsPage = () => {
    if (!selectedSong || !selectedSong.lyric) return null;

    return (
      <View style={styles.lyricsPageContainer}>
        <View style={styles.lyricsHeaderContainer}>
          <Text style={styles.lyricsHeader}>Lyrics</Text>
        </View>
        <ScrollView
          ref={lyricScrollViewRef}
          style={styles.lyricsScrollView}
          contentContainerStyle={styles.lyricsContainer}
          showsVerticalScrollIndicator={false}
          onLayout={(event) => {
            const { height } = event.nativeEvent.layout;
            setScrollViewLayout({ height });
          }}
          onScrollBeginDrag={handleScrollBeginDrag}
          onScrollEndDrag={handleScrollEndDrag}
        >
          {selectedSong.lyric.map((line: LyricLine, index: number) => (
            <TouchableOpacity
              key={index}
              onPress={() => handleLyricPress(line.time, index)}
              activeOpacity={0.7}
              onLayout={(event) => {
                // Measure actual position of each lyric line
                lyricPositions[index] = event.nativeEvent.layout.y;
              }}
            >
              <Text
                style={[
                  styles.lyricLine,
                  index === currentLyricIndex && styles.highlightedLyric,
                ]}
              >
                {line.text}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderQueuePage = () => {
    return (
      <View style={[styles.pageContent, { 
        justifyContent: "flex-start", 
        paddingTop: 30,
        alignItems: "stretch", 
      }]}>
        <QueueList
          queue={queue}
          currentIndex={currentIndex}
          onSongPress={(song, index) => onJumpToQueueItem(index)}
          isActive={activePageIndex === 2}
        />
      </View>
    );
  };

  if (!selectedSong) return null;

  return (
    <Modal animationType="slide" visible={true} onRequestClose={onClose}>
      <LinearGradient
        colors={["#1DB954", "#0a0a0a"]}
        style={styles.modalContainer}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        locations={[0, 0.3]}
      >
        <View style={{ flex: 1, paddingTop: insets.top }}>
          <View style={styles.headerContainer}>
            <TouchableOpacity onPress={onClose} style={{ padding: 8 }}>
              <Ionicons name="chevron-down" size={28} color="white" />
            </TouchableOpacity>
            <View style={styles.paginationContainer}>
              <View
                style={[
                  styles.paginationDot,
                  activePageIndex === 0 && styles.activePaginationDot,
                ]}
              />
              <View
                style={[
                  styles.paginationDot,
                  activePageIndex === 1 && styles.activePaginationDot,
                ]}
              />
              <View
                style={[
                  styles.paginationDot,
                  activePageIndex === 2 && styles.activePaginationDot,
                ]}
              />
            </View>
          </View>

          <FlatList
            ref={flatListRef}
            data={[1, 2, 3]}
            renderItem={({ index }) => {
              if (index === 0) return renderPlayerPage();
              if (index === 1) return renderLyricsPage();
              return renderQueuePage();
            }}
            keyExtractor={(item, index) => index.toString()}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onScroll}
            scrollEventThrottle={16}
            decelerationRate="fast"
          />

          <View style={{ paddingBottom: insets.bottom }}>
            <PlayerControls
              isPlaying={isPlaying}
              positionMillis={positionMillis}
              durationMillis={durationMillis}
              repeatMode={repeatMode}
              isShuffleOn={isShuffleOn}
              onSeekStart={onSeekStart}
              onSeekComplete={onSeekComplete}
              onPlayPausePress={onPlayPausePress}
              onNext={onNext}
              onPrevious={onPrevious}
              onToggleRepeat={onToggleRepeat}
              onToggleShuffle={onToggleShuffle}
            />
            </View>
          </View>
        </LinearGradient>
      {user?.email && (
        <AddToPlaylistModal
          visible={showPlaylistModal}
          onClose={() => setShowPlaylistModal(false)}
          song={selectedSong}
          userEmail={user.email}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    width: "100%",
    height: ESTIMATED_HEADER_HEIGHT,
  },
  paginationContainer: {
    flexDirection: "row",
    alignItems: "center",
    position: "absolute",
    top: 50,
    left: 0,
    right: 0,
    justifyContent: "center",
    zIndex: 10,
  },
  paginationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 4,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  activePaginationDot: {
    width: 20,
    backgroundColor: "#fff",
  },
  pageContent: {
    width: width,
    flex: 1,
    alignItems: "center",
    paddingBottom: 20,
    justifyContent: "center",
  },
  queuePageContent: {
    width: width,
    flex: 1,
    paddingBottom: 20,
  },
  albumContainer: {
    position: "relative",
    marginVertical: height * 0.035,
  },
  vinylEffect: {
    position: "relative",
    borderRadius: width > 400 ? (width * 0.7) / 2 : (width * 0.65) / 2,
    padding: 4, // Reduced padding
    backgroundColor: "rgba(29, 185, 84, 0.05)", // More subtle glow
    shadowColor: "#1DB954",
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0.3, // Reduced shadow opacity
    shadowRadius: 15,
    elevation: 10,
  },
  modalCover: {
    width: width > 400 ? width * 0.7 : width * 0.65, // Smaller size
    height: width > 400 ? width * 0.7 : width * 0.65,
    borderRadius: width > 400 ? (width * 0.7) / 2 : (width * 0.65) / 2,
    borderWidth: 2, // Thinner border
    borderColor: "#2a2a2a", // Lighter border color
    alignSelf: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 15,
  },
  modalTitle: {
    fontSize: width > 400 ? 26 : 22, // Responsive font size
    fontWeight: "700",
    textAlign: "center",
    paddingHorizontal: 30,
    color: "#fff",
    marginTop: height * 0.024, // Responsive margin
    marginBottom: height * 0.01,
  },
  modalArtist: {
    fontSize: width > 400 ? 16 : 14, // Responsive font size
    color: "rgba(255, 255, 255, 0.7)",
    textAlign: "center",
    marginBottom: height * 0.024,
  },
  currentLyricText: {
    fontSize: width > 400 ? 16 : 14, // Responsive font size
    color: "#1DB954",
    textAlign: "center",
    marginBottom: height * 0.024,
    paddingHorizontal: 40,
    minHeight: height * 0.05, // Responsive min height
    lineHeight: width > 400 ? 22 : 20,
    fontWeight: "600",
  },
  playerActionsTop: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 20,
    marginTop: height * 0.012,
    marginBottom: height * 0.024,
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonInner: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  lyricsPageContainer: {
    width: width,
    flex: 1,
    alignItems: "center",
    paddingTop: height * 0.024,
  },
  lyricsHeaderContainer: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    marginTop: height * 0.024,
    marginBottom: height * 0.024,
  },
  lyricsHeader: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
    textAlign: "center",
    width: "100%",
  },
  lyricsScrollView: {
    width: "100%",
    flex: 1,
  },
  lyricsContainer: {
    alignItems: "center",
    paddingHorizontal: 30,
    paddingBottom: 40,
  },
  lyricLine: {
    fontSize: width > 400 ? 17 : 15,
    color: "rgba(255, 255, 255, 0.6)",
    textAlign: "center",
    marginBottom: height * 0.032,
    lineHeight: width > 400 ? 26 : 24,
    paddingHorizontal: 20,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  highlightedLyric: {
    color: "#1DB954",
    fontSize: width > 400 ? 19 : 17,
    fontWeight: "700",
    marginBottom: height * 0.032,
    textShadowColor: "rgba(29, 185, 84, 0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  controlsBackgroundLayer: {
    // Đặt layer này dưới nội dung PlayerControls
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#0c0c0f", // Màu nền ban đầu (màu đen) // Lưu ý: Độ mờ sẽ được điều chỉnh bởi Animated.View
  },
});
