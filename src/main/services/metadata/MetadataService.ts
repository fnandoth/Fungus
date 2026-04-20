import { stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { parseFile } from 'music-metadata';
import type { Track } from '../../../shared/types';

export interface ParsedMetadata {
  track: Track;
  picture?: Buffer;
}

export class MetadataService {
  public async parseTrack(filePath: string): Promise<ParsedMetadata> {
    const [metadata, fileStat] = await Promise.all([parseFile(filePath, { duration: true }), stat(filePath)]);
    const common = metadata.common;
    const format = metadata.format;
    const hash = createHash('sha1').update(`${filePath}:${fileStat.mtimeMs}:${fileStat.size}`).digest('hex');
    const id = createHash('sha1').update(filePath).digest('hex');

    return {
      track: {
        id,
        path: filePath,
        title: common.title ?? this.fileNameFromPath(filePath),
        artist: common.artist ?? 'Unknown Artist',
        album: common.album ?? 'Unknown Album',
        duration: format.duration ?? 0,
        codec: format.codec ?? 'unknown',
        bitrate: format.bitrate ?? 0,
        mtime: Math.floor(fileStat.mtimeMs),
        hash,
      },
      picture: common.picture?.[0]?.data ? Buffer.from(common.picture[0].data) : undefined,
    };
  }

  private fileNameFromPath(filePath: string): string {
    const parts = filePath.split('\\');
    return parts[parts.length - 1] ?? filePath;
  }
}
