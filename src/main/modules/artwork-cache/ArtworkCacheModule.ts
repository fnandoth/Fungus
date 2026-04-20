import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export class ArtworkCacheModule {
  public constructor(private readonly artworkDir: string) {}

  public async cacheArtwork(trackId: string, imageBuffer?: Buffer): Promise<string | undefined> {
    if (!imageBuffer) {
      return undefined;
    }

    await mkdir(this.artworkDir, { recursive: true });
    const suffix = createHash('sha1').update(trackId).digest('hex').slice(0, 8);
    const outputPath = join(this.artworkDir, `${trackId}-${suffix}.jpg`);
    await writeFile(outputPath, imageBuffer);
    return outputPath;
  }
}
