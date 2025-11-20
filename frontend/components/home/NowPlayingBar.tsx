import { COLORS } from "@/constants/Colors";
import { useAudio } from "@/contexts/AudioContext";
import { useAuth } from "@/contexts/AuthContext";
import { API_URL } from "@/constants/Api";
import { Ionicons } from "@expo/vector-icons";
import { useState, useEffect, useRef } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View, Animated, Easing } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { PlayerModal } from "../songs/PlayerModal";

const nowPlayingBarStyles = StyleSheet.create({
  nowPlayingContainer: {
    position: "absolute",
    left: 12,
    right: 12,
    height: 62,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 12,
    overflow: "hidden",
  },
  gradientBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  nowPlayingImage: {
    width: 46,
    height: 46,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  nowPlayingText: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  nowPlayingTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 2,
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  nowPlayingArtist: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.85)",
    fontWeight: "500",
  },
  controlButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 4,
  },
  playButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  pulseAnimation: {
    position: "absolute",
    width: 46,
    height: 46,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
});

const NowPlayingBar: React.FC = () => {
  const insets = useSafeAreaInsets();
  const TAB_BAR_HEIGHT = 80;
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const { user } = useAuth();
  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  const {
    currentSong,
    isPlaying,
    togglePlayPause,
    playNext,
    playPrevious,
    positionMillis,
    durationMillis,
    currentLyricIndex,
    seekTo,
    repeatMode,
    isShuffleOn,
    toggleRepeat,
    toggleShuffle,
    queue,
    currentIndex,
    jumpToQueueItem,
  } = useAudio();

  // Load favorite status when song changes
  useEffect(() => {
    const loadFavoriteStatus = async () => {
      if (!currentSong?.song_id || !user?.email) {
        setIsFavorite(false);
        return;
      }

      try {
        const res = await fetch(`${API_URL}/users/${encodeURIComponent(user.email)}/favorites`);
        if (res.ok) {
          const data = await res.json();
          const currentSongIdNum = Number(currentSong.song_id);
          const exists = Array.isArray(data) && data.some((s: any) => {
            if (!s || s.song_id == null) return false;
            return Number(s.song_id) === currentSongIdNum;
          });
          setIsFavorite(Boolean(exists));
        }
      } catch (err) {
        setIsFavorite(false);
      }
    };

    loadFavoriteStatus();
  }, [currentSong?.song_id, user?.email]);

  // Create a ref to store the reload function that can be called from SongOptionsMenu
  const reloadFavoriteRef = useRef<(() => void) | null>(null);
  
  // Store reload function in ref so it can be accessed from SongOptionsMenu
  useEffect(() => {
    reloadFavoriteRef.current = async () => {
      if (!currentSong?.song_id || !user?.email) return;
      
      try {
        const res = await fetch(`${API_URL}/users/${encodeURIComponent(user.email!)}/favorites`);
        if (res.ok) {
          const data = await res.json();
          const currentSongIdNum = Number(currentSong.song_id);
          const exists = Array.isArray(data) && data.some((s: any) => {
            if (!s || s.song_id == null) return false;
            return Number(s.song_id) === currentSongIdNum;
          });
          setIsFavorite(Boolean(exists));
        }
      } catch (err) {
        // Ignore errors
      }
    };
  }, [currentSong?.song_id, user?.email]);
  
  // Expose reload function globally so SongOptionsMenu can call it
  useEffect(() => {
    (global as any).reloadNowPlayingBarFavorite = () => {
      reloadFavoriteRef.current?.();
    };
    
    return () => {
      delete (global as any).reloadNowPlayingBarFavorite;
    };
  }, []);

  // Beautiful gradient colors (Spotify-inspired)
  const gradientColors = ["#1DB954", "#14833B", "#0d5c29"];

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Pulse animation when playing
  useEffect(() => {
    if (isPlaying) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isPlaying]);

  if (!currentSong) return null;

  return (
    <>
      <Animated.View
        style={[
          nowPlayingBarStyles.nowPlayingContainer,
          { 
            bottom: insets.bottom + TAB_BAR_HEIGHT,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={nowPlayingBarStyles.gradientBackground}
        />

        <TouchableOpacity
          style={{ flexDirection: "row", flex: 1, alignItems: "center" }}
          onPress={() => setIsModalVisible(true)}
          activeOpacity={0.8}
        >
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            {isPlaying && (
              <Animated.View
                style={[
                  nowPlayingBarStyles.pulseAnimation,
                  { opacity: pulseAnim.interpolate({
                    inputRange: [1, 1.05],
                    outputRange: [0.3, 0],
                  })},
                ]}
              />
            )}
            <Image
              source={{ uri: currentSong.image_url }}
              style={nowPlayingBarStyles.nowPlayingImage}
            />
          </Animated.View>
          
          <View style={nowPlayingBarStyles.nowPlayingText}>
            <Text style={nowPlayingBarStyles.nowPlayingTitle} numberOfLines={1}>
              {currentSong.title}
            </Text>
            <Text style={nowPlayingBarStyles.nowPlayingArtist} numberOfLines={1}>
              {currentSong.artist?.name ?? ""}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={playPrevious}
          style={nowPlayingBarStyles.controlButton}
          activeOpacity={0.7}
        >
          <Ionicons name="play-skip-back" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={togglePlayPause}
          style={nowPlayingBarStyles.playButton}
          activeOpacity={0.8}
        >
          <Ionicons
            name={isPlaying ? "pause" : "play"}
            size={22}
            color={gradientColors[0]}
            style={{ marginLeft: isPlaying ? 0 : 2 }}
          />
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={playNext}
          style={nowPlayingBarStyles.controlButton}
          activeOpacity={0.7}
        >
          <Ionicons name="play-skip-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </Animated.View>

      {isModalVisible && (
        <PlayerModal
          selectedSong={currentSong}
          isPlaying={isPlaying}
          positionMillis={positionMillis}
          durationMillis={durationMillis}
          currentLyricIndex={currentLyricIndex}
          repeatMode={repeatMode}
          isShuffleOn={isShuffleOn}
          queue={queue}
          currentIndex={currentIndex}
          initialIsFavorite={isFavorite}
          onFavoriteChange={(newFavoriteStatus) => {
            setIsFavorite(newFavoriteStatus);
          }}
          onClose={() => setIsModalVisible(false)}
          onSeekStart={() => {}}
          onSeekComplete={(position) => seekTo(position)}
          onPlayPausePress={togglePlayPause}
          onNext={playNext}
          onPrevious={playPrevious}
          onToggleRepeat={toggleRepeat}
          onToggleShuffle={toggleShuffle}
          onJumpToQueueItem={jumpToQueueItem}
        />
      )}
    </>
  );
};

export default NowPlayingBar;
