import type { PlaylistDetails } from '../../../shared/types';
import { AppDatabase } from '../../db/database';

export class PlaylistModule {
  public constructor(private readonly db: AppDatabase) {}

  public getAll(): PlaylistDetails[] {
    return this.db.getPlaylistDetails();
  }

  public create(name: string): PlaylistDetails {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Playlist name is required');
    }
    const playlist = this.db.createPlaylist(trimmedName);
    return {
      ...playlist,
      trackIds: [],
    };
  }

  public rename(playlistId: string, name: string): PlaylistDetails {
    const trimmedName = name.trim();
    if (!trimmedName) {
      throw new Error('Playlist name is required');
    }
    this.db.renamePlaylist(playlistId, trimmedName);
    const playlist = this.getAll().find((item) => item.id === playlistId);
    if (!playlist) {
      throw new Error(`Playlist ${playlistId} not found`);
    }
    return playlist;
  }

  public delete(playlistId: string): void {
    this.db.deletePlaylist(playlistId);
  }

  public addTrack(playlistId: string, trackId: string): PlaylistDetails {
    this.db.addTrackToPlaylist(playlistId, trackId);
    const playlist = this.getAll().find((item) => item.id === playlistId);
    if (!playlist) {
      throw new Error(`Playlist ${playlistId} not found`);
    }
    return playlist;
  }

  public removeTrack(playlistId: string, trackId: string): PlaylistDetails {
    this.db.removeTrackFromPlaylist(playlistId, trackId);
    const playlist = this.getAll().find((item) => item.id === playlistId);
    if (!playlist) {
      throw new Error(`Playlist ${playlistId} not found`);
    }
    return playlist;
  }
}
