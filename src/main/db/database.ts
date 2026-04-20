import Database from 'better-sqlite3';
import { createHash } from 'node:crypto';
import type { PlaybackState, Playlist, PlaylistDetails, QueueState, Track } from '../../shared/types';
import { toLocalMediaUrl } from '../utils/localMediaUrl';
import { SCHEMA_SQL } from './schema';

type DbTrackRow = Omit<Track, 'artworkPath'> & { artwork_path: string | null };
type DbPlaylistRow = Playlist;

export class AppDatabase {
  private readonly db: Database.Database;

  public constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.exec(SCHEMA_SQL);
  }

  public upsertTrack(track: Track): void {
    const stmt = this.db.prepare(`
      INSERT INTO tracks (id, path, title, artist, album, duration, codec, bitrate, mtime, hash, artwork_path)
      VALUES (@id, @path, @title, @artist, @album, @duration, @codec, @bitrate, @mtime, @hash, @artwork_path)
      ON CONFLICT(path) DO UPDATE SET
        id=excluded.id,
        title=excluded.title,
        artist=excluded.artist,
        album=excluded.album,
        duration=excluded.duration,
        codec=excluded.codec,
        bitrate=excluded.bitrate,
        mtime=excluded.mtime,
        hash=excluded.hash,
        artwork_path=excluded.artwork_path
    `);
    stmt.run({
      ...track,
      artwork_path: track.artworkPath ?? null,
    });
  }

  public getTrackById(trackId: string): Track | null {
    const stmt = this.db.prepare('SELECT * FROM tracks WHERE id = ? LIMIT 1');
    const row = stmt.get(trackId) as DbTrackRow | undefined;
    return row ? this.mapTrackRow(row) : null;
  }

  public getTracks(): Track[] {
    const stmt = this.db.prepare('SELECT * FROM tracks ORDER BY artist, album, title');
    const rows = stmt.all() as DbTrackRow[];
    return rows.map((row) => this.mapTrackRow(row));
  }

  public createPlaylist(name: string): Playlist {
    const id = createHash('sha1').update(`${name}:${Date.now()}:${Math.random()}`).digest('hex');
    const createdAt = Date.now();
    this.db.prepare('INSERT INTO playlists (id, name, created_at) VALUES (?, ?, ?)').run(id, name, createdAt);
    return { id, name, created_at: createdAt };
  }

  public renamePlaylist(playlistId: string, name: string): void {
    this.db.prepare('UPDATE playlists SET name = ? WHERE id = ?').run(name, playlistId);
  }

  public deletePlaylist(playlistId: string): void {
    const tx = this.db.transaction(() => {
      this.db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ?').run(playlistId);
      this.db.prepare('DELETE FROM playlists WHERE id = ?').run(playlistId);
    });
    tx();
  }

  public getPlaylists(): Playlist[] {
    const rows = this.db.prepare('SELECT id, name, created_at FROM playlists ORDER BY created_at DESC').all() as DbPlaylistRow[];
    return rows.map((row) => ({ ...row }));
  }

  public getPlaylistTrackIds(playlistId: string): string[] {
    const rows = this.db
      .prepare('SELECT track_id FROM playlist_tracks WHERE playlist_id = ? ORDER BY position ASC')
      .all(playlistId) as Array<{ track_id: string }>;
    return rows.map((row) => row.track_id);
  }

  public addTrackToPlaylist(playlistId: string, trackId: string): void {
    const exists = this.db
      .prepare('SELECT 1 as ok FROM playlist_tracks WHERE playlist_id = ? AND track_id = ? LIMIT 1')
      .get(playlistId, trackId) as { ok: number } | undefined;
    if (exists) {
      return;
    }

    const row = this.db
      .prepare('SELECT COALESCE(MAX(position), -1) as max_position FROM playlist_tracks WHERE playlist_id = ?')
      .get(playlistId) as { max_position: number };
    const position = row.max_position + 1;
    this.db.prepare('INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)').run(playlistId, trackId, position);
  }

  public removeTrackFromPlaylist(playlistId: string, trackId: string): void {
    const tx = this.db.transaction(() => {
      this.db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?').run(playlistId, trackId);
      const rows = this.db
        .prepare('SELECT track_id FROM playlist_tracks WHERE playlist_id = ? ORDER BY position ASC')
        .all(playlistId) as Array<{ track_id: string }>;
      const update = this.db.prepare('UPDATE playlist_tracks SET position = ? WHERE playlist_id = ? AND track_id = ?');
      rows.forEach((row, index) => update.run(index, playlistId, row.track_id));
    });
    tx();
  }

  public saveSetting(key: string, value: string): void {
    const stmt = this.db.prepare(`
      INSERT INTO settings (key, value)
      VALUES (?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `);
    stmt.run(key, value);
  }

  public getSetting(key: string): string | null {
    const stmt = this.db.prepare('SELECT value FROM settings WHERE key = ? LIMIT 1');
    const row = stmt.get(key) as { value: string } | undefined;
    return row?.value ?? null;
  }

  public getAllSettings(): Record<string, string> {
    const rows = this.db.prepare('SELECT key, value FROM settings').all() as Array<{ key: string; value: string }>;
    return rows.reduce<Record<string, string>>((acc, item) => {
      acc[item.key] = item.value;
      return acc;
    }, {});
  }

  public saveQueueState(state: QueueState): void {
    this.saveSetting('queueState', JSON.stringify(state));
  }

  public getQueueState(): QueueState | null {
    const raw = this.getSetting('queueState');
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as QueueState;
      if (!Array.isArray(parsed.queue) || !Array.isArray(parsed.history)) {
        return null;
      }
      if (typeof parsed.currentIndex !== 'number' || typeof parsed.shuffle !== 'boolean' || typeof parsed.repeat !== 'string') {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public savePlaybackState(state: PlaybackState): void {
    this.saveSetting('playbackState', JSON.stringify(state));
  }

  public getPlaybackState(): PlaybackState | null {
    const raw = this.getSetting('playbackState');
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as PlaybackState;
      if (
        typeof parsed.volume !== 'number' ||
        typeof parsed.progressSeconds !== 'number' ||
        typeof parsed.isPlaying !== 'boolean' ||
        !(typeof parsed.currentTrackId === 'string' || parsed.currentTrackId === null) ||
        !(typeof parsed.sourcePath === 'string' || parsed.sourcePath === null) ||
        !(typeof parsed.sourceUrl === 'string' || parsed.sourceUrl === null)
      ) {
        return null;
      }
      return {
        ...parsed,
        isPlaying: false,
      };
    } catch {
      return null;
    }
  }

  public insertHistory(trackId: string, progressSeconds: number): void {
    const stmt = this.db.prepare(`
      INSERT INTO history (track_id, played_at, progress_seconds)
      VALUES (?, ?, ?)
    `);
    stmt.run(trackId, Date.now(), progressSeconds);
  }

  public getRecentHistory(limit: number = 50): Array<{ trackId: string; playedAt: number; progressSeconds: number }> {
    const rows = this.db
      .prepare('SELECT DISTINCT track_id, MAX(played_at) as played_at, progress_seconds FROM history GROUP BY track_id ORDER BY played_at DESC LIMIT ?')
      .all(limit) as Array<{ track_id: string; played_at: number; progress_seconds: number }>;
    return rows.map((row) => ({
      trackId: row.track_id,
      playedAt: row.played_at,
      progressSeconds: row.progress_seconds,
    }));
  }

  public clearHistory(): void {
    this.db.prepare('DELETE FROM history').run();
  }

  public close(): void {
    this.db.close();
  }

  public getPlaylistDetails(): PlaylistDetails[] {
    return this.getPlaylists().map((playlist) => ({
      ...playlist,
      trackIds: this.getPlaylistTrackIds(playlist.id),
    }));
  }

  private mapTrackRow(row: DbTrackRow): Track {
    return {
      id: row.id,
      path: row.path,
      fileUrl: toLocalMediaUrl(row.path),
      title: row.title,
      artist: row.artist,
      album: row.album,
      duration: row.duration,
      codec: row.codec,
      bitrate: row.bitrate,
      mtime: row.mtime,
      hash: row.hash,
      artworkPath: row.artwork_path ?? undefined,
      artworkUrl: row.artwork_path ? toLocalMediaUrl(row.artwork_path) : undefined,
    };
  }
}
