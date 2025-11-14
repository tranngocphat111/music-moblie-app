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
  Animated,
  Easing,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const { width, height } = Dimensions.get("window");

type Song = any;

interface QueueListProps {
  queue: Song[];
  currentIndex: number | null;
  onSongPress: (song: Song, index: number) => void;
  onRemoveSong?: (index: number) => void;
  isActive?: boolean; // To know if queue page is active
}

// Animated Equalizer Bars
const AnimatedEqualizer = React.memo(() => {
  const bar1Anim = useRef(new Animated.Value(0.4)).current;
  const bar2Anim = useRef(new Animated.Value(0.8)).current;
  const bar3Anim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const createBarAnimation = (animValue: Animated.Value, duration: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(animValue, {
            toValue: 1,
            duration: duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(animValue, {
            toValue: 0.3,
            duration: duration,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      );
    };

    createBarAnimation(bar1Anim, 400).start();
    createBarAnimation(bar2Anim, 350).start();
    createBarAnimation(bar3Anim, 450).start();
  }, []);

  return (
    <View style={styles.playingIndicator}>
      <Animated.View 
        style={[
          styles.bar, 
          styles.bar1,
          { 
            height: bar1Anim.interpolate({
              inputRange: [0.3, 1],
              outputRange: [8, 18],
            })
          }
        ]} 
      />
      <Animated.View 
        style={[
          styles.bar, 
          styles.bar2,
          { 
            height: bar2Anim.interpolate({
              inputRange: [0.3, 1],
              outputRange: [12, 20],
            })
          }
        ]} 
      />
      <Animated.View 
        style={[
          styles.bar, 
          styles.bar3,
          { 
            height: bar3Anim.interpolate({
              inputRange: [0.3, 1],
              outputRange: [6, 16],
            })
          }
        ]} 
      />
    </View>
  );
});

// Animated Queue Item Component
const AnimatedQueueItem = React.memo(({ 
  item, 
  index, 
  isCurrentSong, 
  onPress, 
  onLayout 
}: any) => {
  // Start with opacity 1 and no slide offset - items visible immediately (no entrance animation)
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isCurrentSong) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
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
  }, [isCurrentSong]);

  return (
    <View
      onLayout={onLayout}
    >
      <TouchableHighlight
        style={[
          styles.songItem,
          isCurrentSong && styles.currentSongItem,
        ]}
        onPress={onPress}
        activeOpacity={0.7}
        underlayColor="rgba(255, 255, 255, 0.1)"
      >
        <View style={styles.songItemWrapper}>
          {isCurrentSong && (
            <LinearGradient
              colors={["rgba(29, 185, 84, 0.3)", "rgba(29, 185, 84, 0.1)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.currentGradient}
            />
          )}
          
          <View style={styles.songItemContent}>
            <View style={styles.indexContainer}>
              <Text style={[
                styles.indexText,
                isCurrentSong && styles.currentIndexText
              ]}>
                {index + 1}
              </Text>
            </View>

            <View style={styles.songInfo}>
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: item.image_url }}
                  style={styles.songImage}
                />
                {isCurrentSong && (
                  <Animated.View 
                    style={[
                      styles.playingBadge,
                      { transform: [{ scale: pulseAnim }] }
                    ]}
                  >
                    <Ionicons name="volume-high" size={12} color="#1DB954" />
                  </Animated.View>
                )}
              </View>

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

            {isCurrentSong && <AnimatedEqualizer />}
          </View>
        </View>
      </TouchableHighlight>
    </View>
  );
});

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
  const itemHeight = 88;
  const lastScrolledIndexRef = useRef<number | null>(null);
  
  const headerFadeAnim = useRef(new Animated.Value(0)).current;

  // Header animation
  useEffect(() => {
    Animated.timing(headerFadeAnim, {
      toValue: 1,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  // Sync selectedIndex with currentIndex from parent (but allow instant local updates)
  useEffect(() => {
    setSelectedIndex(currentIndex);
  }, [currentIndex]);

  // Auto-scroll to current song (only when song changes, not on initial load)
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
      lastScrolledIndexRef.current !== selectedIndex && // Prevent duplicate scroll
      lastScrolledIndexRef.current !== null // Only scroll if we've scrolled before (not initial load)
    ) {
      lastScrolledIndexRef.current = selectedIndex;
      
      // Use actual measured position
      const currentItemY = itemPositions.current[selectedIndex];

      // Scroll to show current item, but don't center it completely (keep it more visible)
      const targetScrollY = currentItemY - scrollViewLayout.height / 3; // Show in upper third instead of center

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
    
    // Mark that we've scrolled before (enables auto-scroll on future changes)
    if (lastScrolledIndexRef.current === null) {
      lastScrolledIndexRef.current = index;
    }
    
    // Enable auto-scroll for smooth animation
    setIsUserScrolling(false);
    
    // Call parent handler
    onSongPress(item, index);
    
    // Scroll immediately with smooth animation (less aggressive scroll)
    if (scrollViewRef.current && itemPositions.current[index] !== undefined && scrollViewLayout.height > 0) {
      requestAnimationFrame(() => {
        const currentItemY = itemPositions.current[index];
        // Show in upper third instead of center to keep more items visible
        const targetScrollY = currentItemY - scrollViewLayout.height / 3;
        
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, targetScrollY),
          animated: true,
        });
      });
    }
  };

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.header, { opacity: headerFadeAnim }]}>
        <Ionicons name="list" size={28} color="#1DB954" style={styles.headerIcon} />
        <Text style={styles.headerTitle}>Queue</Text>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>{queue.length}</Text>
        </View>
      </Animated.View>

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
            const isCurrentSong = index === selectedIndex;

            return (
              <AnimatedQueueItem
                key={`${item.song_id}-${index}`}
                item={item}
                index={index}
                isCurrentSong={isCurrentSong}
                onPress={() => handleSongPress(item, index)}
                onLayout={(event: any) => {
                  itemPositions.current[index] = event.nativeEvent.layout.y;
                }}
              />
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes-outline" size={64} color="rgba(255, 255, 255, 0.3)" />
          <Text style={styles.emptyText}>No songs in queue</Text>
          <Text style={styles.emptySubText}>Add songs to start listening</Text>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 10,
  },
  headerIcon: {
    marginRight: -5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.5,
  },
  headerBadge: {
    backgroundColor: "#1DB954",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    minWidth: 32,
    alignItems: "center",
  },
  headerBadgeText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#000000",
  },
  scrollView: {
    flex: 1,
  },
  listContent: {
    paddingVertical: 4,
    paddingBottom: 40,
  },
  songItem: {
    marginHorizontal: 12,
    marginVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  currentSongItem: {
    backgroundColor: "rgba(29, 185, 84, 0.15)",
    borderColor: "rgba(29, 185, 84, 0.3)",
    borderWidth: 1.5,
  },
  songItemWrapper: {
    position: "relative",
  },
  currentGradient: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  songItemContent: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 12,
  },
  indexContainer: {
    width: 24,
    alignItems: "center",
  },
  indexText: {
    fontSize: 14,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.5)",
  },
  currentIndexText: {
    color: "#1DB954",
    fontWeight: "700",
    fontSize: 15,
  },
  songInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  imageWrapper: {
    position: "relative",
  },
  songImage: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: "#333",
  },
  playingBadge: {
    position: "absolute",
    bottom: -4,
    right: -4,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  songTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  songTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  currentSongText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  songArtist: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.6)",
  },
  playingIndicator: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 3,
    height: 20,
    paddingHorizontal: 4,
  },
  bar: {
    width: 3,
    backgroundColor: "#1DB954",
    borderRadius: 2,
  },
  bar1: {
    height: 14,
  },
  bar2: {
    height: 20,
  },
  bar3: {
    height: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.6)",
    marginTop: 20,
    textAlign: "center",
  },
  emptySubText: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.4)",
    marginTop: 8,
    textAlign: "center",
  },
});
