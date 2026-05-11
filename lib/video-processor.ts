import * as path from "path";
import * as fs from "fs";
import * as os from "os";
import { execSync } from "child_process";

export interface VideoInfo {
  durationSec: number;
  width: number;
  height: number;
  aspectRatio: string;
  fps: number;
  audioPath: string | null;
  framePaths: string[];
  tempDir: string;
}

function getAspectRatio(width: number, height: number): string {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(width, height);
  const r = `${width / d}:${height / d}`;
  // Normalise common ratios
  if (width === height) return "1:1";
  if ((width / height).toFixed(2) === "0.56") return "9:16";
  if ((width / height).toFixed(2) === "1.78") return "16:9";
  if ((width / height).toFixed(2) === "1.33") return "4:3";
  return r;
}

function ffmpegPath(): string {
  // Try common locations
  const candidates = [
    "/usr/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
    "ffmpeg",
  ];
  for (const c of candidates) {
    try {
      execSync(`${c} -version`, { stdio: "ignore" });
      return c;
    } catch {}
  }
  return "ffmpeg"; // fallback
}

export async function processVideo(videoPath: string): Promise<VideoInfo> {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "qc-"));
  const ff = ffmpegPath();

  let durationSec = 0;
  let width = 0;
  let height = 0;

  // Get video info using ffprobe
  try {
    const probe = execSync(
      `ffprobe -v quiet -print_format json -show_streams -show_format "${videoPath}"`,
      { encoding: "utf-8", timeout: 30000 }
    );
    const info = JSON.parse(probe);
    const videoStream = info.streams?.find((s: any) => s.codec_type === "video");
    durationSec = parseFloat(info.format?.duration || "0");
    width = videoStream?.width || 0;
    height = videoStream?.height || 0;
  } catch (e) {
    console.error("ffprobe failed:", e);
  }

  const aspectRatio = width && height ? getAspectRatio(width, height) : "unknown";

  // Extract audio as MP3
  let audioPath: string | null = null;
  try {
    audioPath = path.join(tempDir, "audio.mp3");
    execSync(`${ff} -i "${videoPath}" -vn -acodec libmp3lame -ar 16000 -ac 1 -q:a 9 "${audioPath}" -y`, {
      stdio: "pipe",
      timeout: 60000,
    });
    if (!fs.existsSync(audioPath) || fs.statSync(audioPath).size < 100) {
      audioPath = null;
    }
  } catch (e) {
    console.error("Audio extraction failed:", e);
    audioPath = null;
  }

  // Extract 3 frames (start, middle, end)
  const framePaths: string[] = [];
  const timestamps = durationSec > 0
    ? [
        Math.max(1, durationSec * 0.1),
        durationSec * 0.5,
        Math.min(durationSec - 1, durationSec * 0.85),
      ]
    : [1, 5, 10];

  for (let i = 0; i < timestamps.length; i++) {
    const framePath = path.join(tempDir, `frame_${i}.jpg`);
    try {
      execSync(
        `${ff} -ss ${timestamps[i]} -i "${videoPath}" -vframes 1 -q:v 5 -vf "scale=640:-1" "${framePath}" -y`,
        { stdio: "pipe", timeout: 30000 }
      );
      if (fs.existsSync(framePath) && fs.statSync(framePath).size > 100) {
        framePaths.push(framePath);
      }
    } catch (e) {
      // skip this frame
    }
  }

  return { durationSec, width, height, aspectRatio, fps: 30, audioPath, framePaths, tempDir };
}

export function cleanupTemp(tempDir: string) {
  try {
    fs.rmSync(tempDir, { recursive: true, force: true });
  } catch {}
}

export function getFileSizeMB(filePath: string): number {
  try {
    return parseFloat((fs.statSync(filePath).size / (1024 * 1024)).toFixed(2));
  } catch {
    return 0;
  }
}
