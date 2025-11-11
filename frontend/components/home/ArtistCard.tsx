import { COLORS } from "@/constants/Colors";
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
  artistCardContainer: {
    width: 160,
    marginRight: 16,
    marginVertical: 8,
  },
  artistCard: {
    width: 160,
    height: 200,
    borderRadius: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  artistImage: {
    width: "100%",
    height: "100%",
    justifyContent: "flex-end",
    overflow: "hidden",
    borderRadius: 16,
  },
  gradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "70%",
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  artistTextOverlay: {
    padding: 14,
    zIndex: 1,
  },
  artistName: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.primaryText,
    marginBottom: 4,
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  artistStats: {
    fontSize: 12,
    color: COLORS.primaryText,
    opacity: 0.85,
    fontWeight: "500",
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});

interface ArtistCardProps {
  item: {
    artist_id: number;
    name: string;
    image_url?: string;
    songs: any[];
  };
}

export const ArtistCard: React.FC<ArtistCardProps> = ({ item }) => {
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
    router.push(`/artists/${item.artist_id}` as any);
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={styles.artistCardContainer}
    >
      <Animated.View
        style={[styles.artistCard, { transform: [{ scale: scaleAnim }] }]}
      >
        <ImageBackground
          source={{
            uri:
              item.image_url ||
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
          }}
          style={styles.artistImage}
          imageStyle={{ borderRadius: 16 }}
        >
          <LinearGradient
            colors={["transparent", "rgba(0, 0, 0, 0.9)"]}
            style={styles.gradient}
          />
          <View style={styles.artistTextOverlay}>
            <Text style={styles.artistName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.artistStats} numberOfLines={1}>
              {item.songs.length} songs
            </Text>
          </View>
        </ImageBackground>
      </Animated.View>
    </Pressable>
  );
};
