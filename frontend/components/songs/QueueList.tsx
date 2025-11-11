import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableHighlight,
  View,
} from "react-native";

const { width, height } = Dimensions.get("window");

type Song = any;

interface QueueListProps {
  queue: Song[];
  currentIndex: number | null;
  onSongPress: (song: Song, index: number) => void;
  onRemoveSong?: (index: number) => void;
  isActive?: boolean; // To know if queue page is active
}

export function QueueList({
  queue,
  currentIndex,
  onSongPress,
  onRemoveSong,
  isActive = true,
}: QueueListProps) {
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [scrollViewLayout, setScrollViewLayout] = useState({ height: 0 });
  const [selectedIndex, setSelectedIndex] = useState<number | null>(currentIndex);
  const itemPositions = useRef<number[]>([]);
  const itemHeight = 76; // songItem height: 56 (image) + 10*2 (padding) + 4*2 (margin) = 76
  const lastScrolledIndexRef = useRef<number | null>(null);

  // Sync selectedIndex with currentIndex from parent (but allow instant local updates)
  useEffect(() => {
    setSelectedIndex(currentIndex);
  }, [currentIndex]);

  // Auto-scroll to current song (similar to lyrics)
  useEffect(() => {
    if (
      selectedIndex !== null &&
      selectedIndex >= 0 &&
      selectedIndex < queue.length &&
      scrollViewRef.current &&
      isActive &&
      scrollViewLayout.height > 0 &&
      !isUserScrolling &&
      itemPositions.current[selectedIndex] !== undefined &&
      lastScrolledIndexRef.current !== selectedIndex // Prevent duplicate scroll
    ) {
      lastScrolledIndexRef.current = selectedIndex;
      
      // Use actual measured position
      const currentItemY = itemPositions.current[selectedIndex];

      // Center the current item in the middle of the viewport
      const targetScrollY = currentItemY - scrollViewLayout.height / 2 + itemHeight / 2;

      scrollViewRef.current?.scrollTo({
        y: Math.max(0, targetScrollY),
        animated: true,
      });
    }
  }, [
    selectedIndex,
    queue.length,
    isActive,
    scrollViewLayout.height,
    isUserScrolling,
  ]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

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

  const handleSongPress = (item: Song, index: number) => {
    // Instantly update local selected index (no delay, no duplicate highlight)
    setSelectedIndex(index);
    
    // Immediately update ref to prevent useEffect from scrolling again
    lastScrolledIndexRef.current = index;
    
    // Enable auto-scroll for smooth animation
    setIsUserScrolling(false);
    
    // Call parent handler
    onSongPress(item, index);
    
    // Scroll immediately with smooth animation
    if (scrollViewRef.current && itemPositions.current[index] !== undefined && scrollViewLayout.height > 0) {
      requestAnimationFrame(() => {
        const currentItemY = itemPositions.current[index];
        const targetScrollY = currentItemY - scrollViewLayout.height / 2 + itemHeight / 2;
        
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, targetScrollY),
          animated: true,
        });
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Waitlist</Text>
        <Text style={styles.headerSubtitle}>
          {queue.length} Songs
        </Text>
      </View>

      {queue.length > 0 ? (
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onLayout={(event) => {
            const { height } = event.nativeEvent.layout;
            setScrollViewLayout({ height });
          }}
          onScrollBeginDrag={handleScrollBeginDrag}
          onScrollEndDrag={handleScrollEndDrag}
        >
          {queue.map((item, index) => {
            // Use local selectedIndex for instant highlight without delay
            const isCurrentSong = index === selectedIndex;

            return (
              <TouchableHighlight
                key={`${item.song_id}-${index}`}
                style={[
                  styles.songItem,
                  isCurrentSong && styles.currentSongItem,
                ]}
                onPress={() => handleSongPress(item, index)}
                activeOpacity={0.6}
                underlayColor="rgba(255, 255, 255, 0.2)"
                onLayout={(event) => {
                  // Measure actual position of each item (like lyrics)
                  itemPositions.current[index] = event.nativeEvent.layout.y;
                }}
              >
                <View style={styles.songItemContent}>
                  <View style={styles.songInfo}>
                    <Image
                      source={{ uri: item.image_url }}
                      style={styles.songImage}
                    />
                    <View style={styles.songTextContainer}>
                      <Text
                        style={[
                          styles.songTitle,
                          isCurrentSong && styles.currentSongText,
                        ]}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>
                      <Text style={styles.songArtist} numberOfLines={1}>
                        {item.artist?.name || "Unknown Artist"}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.rightSection}>
                    {isCurrentSong && (
                      <Ionicons
                        name="volume-medium"
                        size={20}
                        color="#fff"
                        style={styles.playingIcon}
                      />
                    )}
                  </View>
                </View>
              </TouchableHighlight>
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes-outline" size={60} color="rgba(255, 255, 255, 0.3)" />
          <Text style={styles.emptyText}>Chưa có bài hát trong danh sách chờ</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: width,
    backgroundColor: "transparent",
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: height * 0.024,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: width > 400 ? 20 : 18,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 8,
    textAlign: "center",
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.6)",
    textAlign: "center",
  },
  scrollView: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 8,
    paddingBottom: 40,
  },
  songItem: {
    marginHorizontal: 8,
    marginVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "transparent",
  },
  songItemContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  currentSongItem: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
  },
  songInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  songImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: "#333",
  },
  songTextContainer: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  songTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 4,
  },
  currentSongText: {
    color: "#fff",
  },
  songArtist: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.6)",
  },
  rightSection: {
    marginLeft: 8,
    minWidth: 30,
    alignItems: "center",
  },
  playingIcon: {
    marginRight: 0,
  },
  removeButton: {
    padding: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 16,
    color: "rgba(255, 255, 255, 0.5)",
    marginTop: 16,
    textAlign: "center",
  },
});
