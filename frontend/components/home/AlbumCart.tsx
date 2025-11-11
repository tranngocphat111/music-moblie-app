import { COLORS } from "@/constants/Colors";
import { Album } from "@/types";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

const styles = StyleSheet.create({
  albumCardContainer: {
    width: 200,
    marginRight: 20,
    alignItems: "center",
  },
  vinylWrapper: {
    width: 200,
    height: 200,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    position: "relative",
  },
  // Vinyl disk with album cover
  vinylDisk: {
    width: 200,
    height: 200,
    borderRadius: 100,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  // Album cover - full size
  albumImage: {
    width: 200,
    height: 200,
    position: "absolute",
  },
  // Vinyl grooves overlay
  groovesOverlay: {
    position: "absolute",
    width: 200,
    height: 200,
    justifyContent: "center",
    alignItems: "center",
  },
  groove: {
    position: "absolute",
    borderRadius: 100,
    borderWidth: 0.5,
    borderColor: "rgba(0, 0, 0, 1)",
  },
  textContainer: {
    alignItems: "center",
    paddingHorizontal: 4,
  },
  albumTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primaryText,
    textAlign: "center",
    marginBottom: 4,
  },
  albumArtist: {
    fontSize: 11,
    color: COLORS.secondaryText,
    fontWeight: "500",
    textAlign: "center",
  },
});

interface AlbumCardProps {
  item: Album; // Type của album
}

export const AlbumCard: React.FC<AlbumCardProps> = ({ item }) => {
  const handlePress = () => {
    router.push(`/albums/${item.id}` as any);
  };

  return (
    <Pressable onPress={handlePress} style={styles.albumCardContainer}>
      {/* Vinyl Record */}
      <View style={styles.vinylWrapper}>
        {/* Vinyl Disk with Full Album Cover */}
        <View style={styles.vinylDisk}>
          {/* Album Cover - Full Size */}
          <Image
            source={{ uri: item.image }}
            style={styles.albumImage}
            resizeMode="cover"
          />

          {/* Vinyl Grooves Overlay */}
          <View style={styles.groovesOverlay}>
            <View
              style={[
                styles.groove,
                { width: 195, height: 195, opacity: 0.25 },
              ]}
            />
            <View
              style={[
                styles.groove,
                { width: 180, height: 180, opacity: 0.22 },
              ]}
            />
            <View
              style={[
                styles.groove,
                { width: 165, height: 165, opacity: 0.19 },
              ]}
            />
            <View
              style={[
                styles.groove,
                { width: 150, height: 150, opacity: 0.16 },
              ]}
            />
            <View
              style={[
                styles.groove,
                { width: 135, height: 135, opacity: 0.14 },
              ]}
            />
            <View
              style={[
                styles.groove,
                { width: 120, height: 120, opacity: 0.12 },
              ]}
            />
            <View
              style={[styles.groove, { width: 105, height: 105, opacity: 0.1 }]}
            />
            <View
              style={[styles.groove, { width: 90, height: 90, opacity: 0.08 }]}
            />
            <View
              style={[styles.groove, { width: 75, height: 75, opacity: 0.06 }]}
            />
          </View>
        </View>
      </View>

      {/* Album Info Below */}
      <View style={styles.textContainer}>
        <Text style={styles.albumTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.albumArtist} numberOfLines={1}>
          {item.artist}
        </Text>
      </View>
    </Pressable>
  );
};
