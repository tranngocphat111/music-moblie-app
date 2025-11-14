import { API_URL } from "@/constants/Api";

export interface SmartSearchResponse {
  success: boolean;
  response_text: string;
  action: {
    type: "PLAY_SONG" | "FIND_ARTIST" | "ADVICE";
    search_criteria: {
      song_title?: string;
      artist_name?: string;
      album_title?: string;
    } | null;
  };
  data: any[] | null;
  count: number;
  error?: string;
}

export const searchWithAI = async (
  query: string
): Promise<SmartSearchResponse> => {
  try {
    const response = await fetch(
      `${API_URL}/songs/smart-search?q=${encodeURIComponent(query)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: SmartSearchResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error searching with AI:", error);
    throw error;
  }
};

export const searchArtistsWithAI = async (
  query: string
): Promise<SmartSearchResponse> => {
  try {
    const response = await fetch(
      `${API_URL}/artists/smart-search?q=${encodeURIComponent(query)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: SmartSearchResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error searching artists with AI:", error);
    throw error;
  }
};
