import { create } from 'zustand';
import {
  localDb,
  getCurrentUserId,
  createAlbum as createAlbumLocal,
  addPhoto as addPhotoLocal,
  deleteAlbum as deleteAlbumLocal,
  deletePhoto as deletePhotoLocal
} from '../lib/localDataService';
import type { Album, Photo } from '../types';

interface AlbumWithDetails extends Album {
  photo_count: number;
  photos: Photo[];
}

interface AlbumState {
  albums: AlbumWithDetails[];
  currentAlbum: AlbumWithDetails | null;
  loading: boolean;
  error: string | null;

  fetchAlbums: (familyId: string) => Promise<void>;
  createAlbum: (familyId: string, name: string, description?: string) => Promise<void>;
  fetchAlbumPhotos: (albumId: string) => Promise<void>;
  addPhoto: (albumId: string, url: string, caption?: string) => Promise<void>;
  deleteAlbum: (albumId: string) => Promise<void>;
  deletePhoto: (photoId: string) => Promise<void>;
  clearError: () => void;
}

export const useAlbumStore = create<AlbumState>((set, get) => ({
  albums: [],
  currentAlbum: null,
  loading: false,
  error: null,

  fetchAlbums: async (familyId) => {
    try {
      set({ loading: true, error: null });

      const { data: albums } = await localDb
        .from('albums')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false });

      const albumsWithDetails: AlbumWithDetails[] = [];

      for (const album of albums || []) {
        const { data: photos } = await localDb
          .from('photos')
          .select('*')
          .eq('album_id', album.id as string);

        albumsWithDetails.push({
          ...album,
          id: album.id as string,
          family_id: album.family_id as string,
          user_id: album.user_id as string,
          name: album.name as string,
          description: album.description as string | undefined,
          cover_url: album.cover_url as string | undefined,
          created_at: album.created_at as string,
          updated_at: album.updated_at as string,
          photo_count: photos?.length || 0,
          photos: (photos || []) as Photo[]
        });
      }

      set({ albums: albumsWithDetails, loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch albums';
      set({ error: message, loading: false });
    }
  },

  createAlbum: async (familyId, name, description) => {
    try {
      set({ loading: true, error: null });

      const userId = getCurrentUserId();
      createAlbumLocal(familyId, userId, name, description);

      const { fetchAlbums } = get();
      await fetchAlbums(familyId);

      set({ loading: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create album';
      set({ error: message, loading: false });
      throw err;
    }
  },

  fetchAlbumPhotos: async (albumId) => {
    try {
      set({ loading: true });

      const { data: album } = await localDb
        .from('albums')
        .select('*')
        .eq('id', albumId)
        .maybeSingle();

      if (!album) {
        set({ currentAlbum: null, loading: false });
        return;
      }

      const { data: photos } = await localDb
        .from('photos')
        .select('*')
        .eq('album_id', albumId)
        .order('created_at', { ascending: false });

      set({
        currentAlbum: {
          ...album,
          photos: (photos || []) as Photo[],
          photo_count: photos?.length || 0
        },
        loading: false
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch photos';
      set({ error: message, loading: false });
    }
  },

  addPhoto: async (albumId, url, caption) => {
    try {
      const userId = getCurrentUserId();

      addPhotoLocal(albumId, userId, url, caption);

      const { fetchAlbumPhotos } = get();
      await fetchAlbumPhotos(albumId);
    } catch (err) {
      console.error('Failed to add photo:', err);
    }
  },

  deleteAlbum: async (albumId) => {
    try {
      deleteAlbumLocal(albumId);

      set(state => ({
        albums: state.albums.filter(a => a.id !== albumId),
        currentAlbum: state.currentAlbum?.id === albumId ? null : state.currentAlbum
      }));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete album';
      set({ error: message });
    }
  },

  deletePhoto: async (photoId) => {
    try {
      deletePhotoLocal(photoId);

      set(state => {
        if (!state.currentAlbum) return state;
        return {
          currentAlbum: {
            ...state.currentAlbum,
            photos: state.currentAlbum.photos.filter(p => p.id !== photoId),
            photo_count: state.currentAlbum.photo_count - 1
          }
        };
      });
    } catch (err) {
      console.error('Failed to delete photo:', err);
    }
  },

  clearError: () => set({ error: null })
}));
