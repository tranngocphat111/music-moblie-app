import { COLORS } from "@/constants/Colors";
import { useFetchArtists } from "@/hooks/useFetchArtists";
import React, { useRef } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ArtistCard } from "./ArtistCard";
import SectionHeader from "./SectionHeader";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = 160;
const SPACING = 16;
const SIDE_CARD_SCALE = 0.75;

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 16,
    minHeight: 200,
    paddingVertical: 8,
  },
  loadingCard: {
    width: 160,
    height: 200,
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

const SPTunesWeekly: React.FC = () => {
  const { artists, loading, error } = useFetchArtists();
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);

  // Create infinite loop data
  const infiniteArtists = React.useMemo(() => {
    if (artists.length === 0) return [];
    return [...artists, ...artists, ...artists];
  }, [artists]);

  const ITEM_WIDTH = CARD_WIDTH + SPACING;

  // Auto scroll to first artist of middle set
  React.useEffect(() => {
    if (artists.length > 0 && flatListRef.current) {
      setTimeout(() => {
        const middleOffset = artists.length * ITEM_WIDTH;
        flatListRef.current?.scrollToOffset({
          offset: middleOffset,
          animated: false,
        });
      }, 100);
    }
  }, [artists]);

  // Handle infinite scroll
  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const totalWidth = artists.length * ITEM_WIDTH;

    if (offsetX >= totalWidth * 2) {
      flatListRef.current?.scrollToOffset({
        offset: offsetX - totalWidth,
        animated: false,
      });
    } else if (offsetX <= 0) {
      flatListRef.current?.scrollToOffset({
        offset: offsetX + totalWidth,
        animated: false,
      });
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
    />
  );

  // Hàm render khi có data với 3D perspective
  const renderList = () => (
    <Animated.FlatList
      ref={flatListRef}
      data={infiniteArtists}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyExtractor={(item, index) => `${item.artist_id}-${index}`}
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
          outputRange: [0.5, 1, 0.5],
          extrapolate: "clamp",
        });

        // 3D perspective - rotate on Y axis like cards laying down

        // Rotate on Z axis to tilt from bottom
        const rotateZ = scrollX.interpolate({
          inputRange,
          outputRange: ["10deg", "0deg", "-10deg"],
          extrapolate: "clamp",
        });

        return (
          <Animated.View
            style={{
              transform: [{ perspective: 1000 }, { scale }, { rotateZ }],
              opacity,
            }}
          >
            <ArtistCard item={item} />
          </Animated.View>
        );
      }}
    />
  );

  // Render error function
  const renderError = () => (
    <Text style={styles.errorText}>Error loading artists: {error}</Text>
  );

  return (
    <View style={styles.sectionContainer}>
      <SectionHeader title="Popular Artists" />
      {loading ? renderLoading() : error ? renderError() : renderList()}
    </View>
  );
};

export default SPTunesWeekly;
