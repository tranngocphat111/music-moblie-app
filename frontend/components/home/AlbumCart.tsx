import { COLORS } from "@/constants/Colors";
import { Album } from "@/types";
import { LinearGradient } from "expo-linear-gradient";
import React, { useRef } from "react";
import {
  Animated,
  Easing,
  ImageBackground,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";

const styles = StyleSheet.create({
  albumCardContainer: {
    width: 140,
    marginRight: 12,
    marginVertical: 8,
  },
  albumCard: {
    width: 140,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  albumImage: {
    width: "100%",
    height: 140,
    borderRadius: 12,
    overflow: "hidden",
  },
  gradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "50%",
  },
  albumTextOverlay: {
    padding: 12,
    paddingTop: 16,
  },
  albumTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 4,
  },
  albumArtist: {
    fontSize: 12,
    color: COLORS.secondaryText,
    fontWeight: "500",
  },
});

interface AlbumCardProps {
  item: Album; // Type của album
}

export const AlbumCard: React.FC<AlbumCardProps> = ({ item }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: 0.95,
      duration: 150,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: 150,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    router.push(`/albums/${item.id}` as any);
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={styles.albumCardContainer}
    >
      <Animated.View
        style={[styles.albumCard, { transform: [{ scale: scaleAnim }] }]}
      >
        <ImageBackground
          source={{ uri: item.image }}
          style={styles.albumImage}
          imageStyle={{ borderRadius: 12 }}
        />
        <View style={styles.albumTextOverlay}>
          <Text style={styles.albumTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.albumArtist} numberOfLines={1}>
            {item.artist}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  );
};
