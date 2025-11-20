import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
  Easing,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

interface PlaylistSong {
  song_id: string;
  title: string;
  image_url: string;
  artist: string;
  duration: number;
  audio_url: string;
}

interface PlaylistSongItemProps {
  song: PlaylistSong;
  index: number;
  isCurrentSong: boolean;
  onPress: () => void;
  onRemove: (songId: string) => void;
}

const PlaylistSongItem: React.FC<PlaylistSongItemProps> = ({
  song,
  index,
  isCurrentSong,
  onPress,
  onRemove,
}) => {
  const imageUri = song.image_url && song.image_url.trim() !== "" ? song.image_url : null;
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const imageScaleAnim = useRef(new Animated.Value(0.8)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  
  // Format duration properly
  const minutes = Math.floor((song.duration || 0) / 60);
  const seconds = Math.floor((song.duration || 0) % 60);
  const formattedDuration = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  // Staggered entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        delay: index * 60, // Stagger effect: mỗi item delay thêm 60ms
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        delay: index * 60,
        tension: 60,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(imageScaleAnim, {
        toValue: 1,
        delay: index * 60 + 100,
        tension: 50,
        friction: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index]);

  // Glow animation for current song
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
  }, [isCurrentSong]);

  // Press animation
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

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.8],
  });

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
            {
              opacity: glowOpacity,
            },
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
          styles.songItem,
          isCurrentSong && styles.selectedSongItem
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
            <Image 
              source={{ uri: imageUri }} 
              style={styles.songImage}
            />
          ) : (
            <View style={[styles.songImage, styles.songImagePlaceholder]}>
              <Ionicons name="musical-note" size={28} color="#1DB954" />
            </View>
          )}
          {isCurrentSong && (
            <View style={styles.playingIndicator}>
              <Ionicons name="volume-high" size={16} color="#1DB954" />
            </View>
          )}
        </Animated.View>
        <View style={styles.songInfo}>
          <Text 
            style={[
              styles.songTitle,
              isCurrentSong && styles.currentSongTitle
            ]} 
            numberOfLines={1}
          >
            {song.title || "Unknown Song"}
          </Text>
          <Text 
            style={[
              styles.songArtist,
              isCurrentSong && styles.currentSongArtist
            ]} 
            numberOfLines={1}
          >
            {song.artist || "Unknown Artist"}
          </Text>
        </View>
        <View style={styles.songDuration}>
          <Text style={[
            styles.durationText,
            isCurrentSong && styles.currentDurationText
          ]}>
            {formattedDuration}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.removeButton}
          onPress={(e) => {
            e.stopPropagation();
            onRemove(song.song_id);
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="remove-circle-outline" size={24} color={isCurrentSong ? "#1DB954" : "#888"} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  songItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#1a1a1a",
    backgroundColor: "transparent",
  },
  selectedSongItem: {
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
  songImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: "#282828",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  songImagePlaceholder: {
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
  },
  playingIndicator: {
    position: "absolute",
    bottom: -2,
    right: -2,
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
    marginLeft: 14,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  currentSongTitle: {
    color: "#1DB954",
    fontWeight: "700",
  },
  songArtist: {
    fontSize: 14,
    color: "#b3b3b3",
  },
  currentSongArtist: {
    color: "#1ed760",
  },
  songDuration: {
    marginRight: 12,
  },
  durationText: {
    fontSize: 14,
    color: "#888",
    fontWeight: "500",
  },
  currentDurationText: {
    color: "#1DB954",
    fontWeight: "600",
  },
  removeButton: {
    padding: 8,
  },
});

export default PlaylistSongItem;
