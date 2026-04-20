import { createHash } from 'node:crypto';
import { mkdir, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import ffmpegStatic from 'ffmpeg-static';

export class FfmpegService {
  public constructor(private readonly cacheDir: string) {}

  public async transcodeToMp3(inputPath: string): Promise<string> {
    if (!ffmpegStatic) {
      throw new Error('ffmpeg-static path is not available');
    }
    const ffmpegPath = ffmpegStatic;

    await mkdir(this.cacheDir, { recursive: true });
    const fileHash = createHash('sha1').update(inputPath).digest('hex');
    const outputPath = join(this.cacheDir, `${fileHash}.mp3`);

    try {
      await access(outputPath, constants.F_OK);
      return outputPath;
    } catch {
      // Continue with transcode.
    }

    await new Promise<void>((resolve, reject) => {
      const proc = spawn(ffmpegPath, ['-y', '-i', inputPath, '-vn', '-acodec', 'libmp3lame', '-q:a', '2', outputPath], {
        stdio: 'ignore',
      });

      proc.once('error', reject);
      proc.once('close', (code) => {
        if (code === 0) {
          resolve();
          return;
        }
        reject(new Error(`FFmpeg exited with code ${code ?? -1}`));
      });
    });

    return outputPath;
  }
}
