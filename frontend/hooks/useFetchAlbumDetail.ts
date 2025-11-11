import { API_URL } from "@/constants/Api";
import { Song } from "@/types";
import axios from "axios";
import { useEffect, useState } from "react";

interface AlbumDetail {
  album_id: number;
  title: string;
  artist: string;
  image_url: string;
  description?: string;
  release_date: string;
  songs: Song[];
}

export const useFetchAlbumDetail = (albumId: string | string[] | undefined) => {
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAlbumDetail = async () => {
      if (!albumId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Fetch all songs
        const songsResponse = await axios.get<Song[]>(`${API_URL}/songs`);
        const allSongs = songsResponse.data;

        // Filter songs by album_id
        const albumSongs = allSongs.filter(
          (song) => song.album && song.album.album_id === Number(albumId)
        );

        if (albumSongs.length === 0) {
          throw new Error("Album not found");
        }

        // Get album info from first song
        const firstSong = albumSongs[0];
        const albumInfo = firstSong.album;

        // Fetch artist data to get album description
        let albumDescription = albumInfo.description || "";
        try {
          const artistResponse = await axios.get(
            `${API_URL}/artists/${firstSong.artist.artist_id}`
          );
          const artistData = artistResponse.data;

          // Find album in artist's albums to get description
          const artistAlbum = artistData.albums?.find(
            (a: any) => a.album_id === Number(albumId)
          );
          if (artistAlbum?.description) {
            albumDescription = artistAlbum.description;
          }
        } catch (artistErr) {
          console.log("Could not fetch artist data for album description");
        }

        const albumDetail: AlbumDetail = {
          album_id: albumInfo.album_id,
          title: albumInfo.title,
          artist: firstSong.artist.name,
          image_url: firstSong.image_url,
          description: albumDescription,
          release_date: albumInfo.release_date,
          songs: albumSongs,
        };

        setAlbum(albumDetail);
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "An error occurred while fetching album details"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAlbumDetail();
  }, [albumId]);

  return {
    album,
    loading,
    error,
  };
};
