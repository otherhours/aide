import { AudioPlayer, type AudioPlayerStatus } from "app-aideuikit";

export type { AudioPlayerStatus };

export function createAudioPlayer(): AudioPlayer {
  return new AudioPlayer();
}
