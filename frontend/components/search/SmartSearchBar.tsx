import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/constants/Colors";

interface SmartSearchBarProps {
  onSearch: (query: string) => void;
  isLoading?: boolean;
}

const SmartSearchBar: React.FC<SmartSearchBarProps> = ({
  onSearch,
  isLoading = false,
}) => {
  const [query, setQuery] = useState("");

  const handleSearch = () => {
    if (query.trim()) {
      onSearch(query.trim());
    }
  };

  const exampleQueries = [
    "Nghe nhạc Sơn Tùng MTP",
    "Phát bài Chúng Ta Của Hiện Tại",
    "Tìm nghệ sĩ Đen Vâu",
    "Cho tôi nhạc buồn",
  ];

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <Ionicons
          name="sparkles"
          size={24}
          color={COLORS.accent}
          style={styles.aiIcon}
        />
        <TextInput
          style={styles.input}
          placeholder="Hỏi AI về âm nhạc..."
          placeholderTextColor={COLORS.secondaryText}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        {isLoading ? (
          <ActivityIndicator size="small" color={COLORS.accent} />
        ) : (
          <TouchableOpacity onPress={handleSearch} disabled={!query.trim()}>
            <Ionicons
              name="send"
              size={24}
              color={query.trim() ? COLORS.accent : COLORS.secondaryText}
            />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.examplesContainer}>
        <Text style={styles.examplesTitle}>💡 Ví dụ:</Text>
        <View style={styles.examplesGrid}>
          {exampleQueries.map((example, index) => (
            <TouchableOpacity
              key={index}
              style={styles.exampleChip}
              onPress={() => {
                setQuery(example);
                onSearch(example);
              }}
            >
              <Text style={styles.exampleText}>{example}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    backgroundColor: COLORS.background,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: COLORS.accent + "40",
  },
  aiIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: COLORS.primaryText,
    paddingVertical: 8,
  },
  examplesContainer: {
    marginTop: 16,
  },
  examplesTitle: {
    fontSize: 14,
    color: COLORS.secondaryText,
    marginBottom: 8,
    fontWeight: "600",
  },
  examplesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  exampleChip: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.secondaryBackground,
  },
  exampleText: {
    fontSize: 12,
    color: COLORS.primaryText,
  },
});

export default SmartSearchBar;
