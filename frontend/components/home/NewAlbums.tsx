import { COLORS } from "@/constants/Colors";
import { useFetchAlbums } from "@/hooks/useFetchAlbums";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
  ViewToken,
} from "react-native";

import { AlbumCard } from "./AlbumCart";
import SectionHeader from "./SectionHeader";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = 200;
const SPACING = 20;
const SIDE_CARD_SCALE = 0.7; // Smaller side cards for more prominence

// Chỉ giữ lại styles mà NewAlbums cần
const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 16,
    minHeight: 200,
    paddingVertical: 8,
  },
  loadingCard: {
    width: 160,
    height: 160,
    marginRight: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    opacity: 0.5,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  errorText: {
    color: COLORS.error,
    paddingHorizontal: 16,
    marginTop: 20,
    fontSize: 14,
  },
});

const NewAlbums: React.FC = () => {
  const { albums, isLoading, error: errorAlbums } = useFetchAlbums();
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);
  const currentScrollPosition = useRef(0);

  // Create infinite loop data by duplicating albums
  const infiniteAlbums = React.useMemo(() => {
    if (albums.length === 0) return [];
    // Duplicate 3 times for smooth infinite scroll
    return [...albums, ...albums, ...albums];
  }, [albums]);

  const ITEM_WIDTH = CARD_WIDTH + SPACING;

  // Auto scroll to first album of middle set (album #1 selected)
  React.useEffect(() => {
    if (albums.length > 0 && flatListRef.current) {
      setTimeout(() => {
        // Scroll to first album of middle set
        const middleOffset = albums.length * ITEM_WIDTH;
        flatListRef.current?.scrollToOffset({
          offset: middleOffset,
          animated: false, // No animation for initial positioning
        });
        // Set scrollX to match the actual scroll position
        scrollX.setValue(middleOffset);
        currentScrollPosition.current = middleOffset;
      }, 100);
    }
  }, [albums]);

  // Handle infinite scroll by resetting position when reaching edges
  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const totalWidth = albums.length * ITEM_WIDTH;
    
    // Update current scroll position
    currentScrollPosition.current = offsetX;

    // If scrolled past end of middle set, jump back to start of middle set
    if (offsetX >= totalWidth * 2) {
      const newOffset = offsetX - totalWidth;
      flatListRef.current?.scrollToOffset({
        offset: newOffset,
        animated: false,
      });
      // Update scrollX to match new position
      scrollX.setValue(newOffset);
      currentScrollPosition.current = newOffset;
    }
    // If scrolled before start of middle set, jump to end of middle set
    else if (offsetX <= 0) {
      const newOffset = offsetX + totalWidth;
      flatListRef.current?.scrollToOffset({
        offset: newOffset,
        animated: false,
      });
      // Update scrollX to match new position
      scrollX.setValue(newOffset);
      currentScrollPosition.current = newOffset;
    }
  };

  // Hàm render skeleton (loading)
  const renderLoading = () => (
    <FlatList
      data={Array(5).fill(0)}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(_, index) => index.toString()}
      renderItem={() => <View style={styles.loadingCard} />}
      contentContainerStyle={{ paddingHorizontal: 16 }}
    />
  );

  // Hàm render khi có data với scroll animation
  const renderList = () => (
    <Animated.FlatList
      ref={flatListRef}
      data={infiniteAlbums}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item, index) => `${item.id}-${index}`}
      snapToInterval={ITEM_WIDTH}
      decelerationRate="fast"
      contentContainerStyle={{
        paddingHorizontal: (SCREEN_WIDTH - CARD_WIDTH) / 2 - SPACING / 2,
      }}
      onScroll={Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        {
          useNativeDriver: true,
          listener: handleScroll,
        }
      )}
      scrollEventThrottle={16}
      renderItem={({ item, index }): React.ReactElement => {
        const inputRange = [
          (index - 1) * ITEM_WIDTH,
          index * ITEM_WIDTH,
          (index + 1) * ITEM_WIDTH,
        ];

        const scale = scrollX.interpolate({
          inputRange,
          outputRange: [SIDE_CARD_SCALE, 1, SIDE_CARD_SCALE],
          extrapolate: "clamp",
        });

        const opacity = scrollX.interpolate({
          inputRange,
          outputRange: [0.4, 1, 0.4], // Lower opacity for side cards
          extrapolate: "clamp",
        });

        return (
          <Animated.View
            style={{
              transform: [{ perspective: 1000 }, { scale }],
              opacity,
            }}
          >
            <AlbumCard item={item} />
          </Animated.View>
        );
      }}
    />
  );

  // Hàm render khi có lỗi
  const renderError = () => (
    <Text style={styles.errorText}>Lỗi khi tải albums: {errorAlbums}</Text>
  );

  return (
    <View style={styles.sectionContainer}>
      <SectionHeader title="New Albums" />
      {/* Logic render 3 trạng thái: Loading, Error, Success */}
      {isLoading ? renderLoading() : errorAlbums ? renderError() : renderList()}
    </View>
  );
};

export default NewAlbums;
