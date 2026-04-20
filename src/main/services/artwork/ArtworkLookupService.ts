import type { Track } from '../../../shared/types';

interface ItunesSong {
  artworkUrl100?: string;
}

interface ItunesSearchResponse {
  results?: ItunesSong[];
}

interface DeezerTrack {
  album?: {
    cover_xl?: string;
    cover_big?: string;
    cover_medium?: string;
    cover?: string;
  };
}

interface DeezerSearchResponse {
  data?: DeezerTrack[];
}

const REQUEST_TIMEOUT_MS = 8000;

export class ArtworkLookupService {
  public async findArtwork(track: Track): Promise<Buffer | undefined> {
    const searchTerms = this.buildSearchTerms(track);
    if (searchTerms.length === 0) {
      return undefined;
    }

    for (const term of searchTerms) {
      const fromItunes = await this.findFromItunes(term);
      if (fromItunes) {
        return fromItunes;
      }

      const fromDeezer = await this.findFromDeezer(term);
      if (fromDeezer) {
        return fromDeezer;
      }
    }

    return undefined;
  }

  private buildSearchTerms(track: Track): string[] {
    const terms = new Set<string>();
    const cleanTitle = this.cleanTitle(track.title);
    const cleanArtist = this.cleanTitle(track.artist);

    if (cleanTitle && cleanArtist && cleanArtist !== 'unknown artist') {
      terms.add(`${cleanArtist} ${cleanTitle}`);
      terms.add(`${cleanTitle} ${cleanArtist}`);
    }
    if (cleanTitle) {
      terms.add(cleanTitle);
    }

    return [...terms].filter((term) => term.length >= 2);
  }

  private cleanTitle(value: string): string {
    return value
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/\[[^\]]+\]/g, ' ')
      .replace(/\([^)]+\)/g, ' ')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private async findFromItunes(term: string): Promise<Buffer | undefined> {
    const url = `https://itunes.apple.com/search?entity=song&limit=3&term=${encodeURIComponent(term)}`;
    const payload = await this.fetchJson<ItunesSearchResponse>(url);
    const candidates = payload?.results ?? [];
    for (const candidate of candidates) {
      const artworkUrl = candidate.artworkUrl100?.replace('100x100bb.jpg', '600x600bb.jpg');
      if (!artworkUrl) {
        continue;
      }
      const image = await this.fetchImage(artworkUrl);
      if (image) {
        return image;
      }
    }
    return undefined;
  }

  private async findFromDeezer(term: string): Promise<Buffer | undefined> {
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(term)}&limit=3`;
    const payload = await this.fetchJson<DeezerSearchResponse>(url);
    const candidates = payload?.data ?? [];
    for (const candidate of candidates) {
      const artworkUrl =
        candidate.album?.cover_xl ?? candidate.album?.cover_big ?? candidate.album?.cover_medium ?? candidate.album?.cover;
      if (!artworkUrl) {
        continue;
      }
      const image = await this.fetchImage(artworkUrl);
      if (image) {
        return image;
      }
    }
    return undefined;
  }

  private async fetchJson<T>(url: string): Promise<T | undefined> {
    try {
      const response = await this.fetchWithTimeout(url);
      if (!response.ok) {
        return undefined;
      }
      return (await response.json()) as T;
    } catch (error) {
      console.warn(`[artwork-lookup] JSON request failed: ${url}`, error);
      return undefined;
    }
  }

  private async fetchImage(url: string): Promise<Buffer | undefined> {
    try {
      const response = await this.fetchWithTimeout(url);
      if (!response.ok) {
        return undefined;
      }
      const arrayBuffer = await response.arrayBuffer();
      return Buffer.from(arrayBuffer);
    } catch (error) {
      console.warn(`[artwork-lookup] Image request failed: ${url}`, error);
      return undefined;
    }
  }

  private async fetchWithTimeout(url: string): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'music-player/1.0',
          Accept: '*/*',
        },
      });
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
