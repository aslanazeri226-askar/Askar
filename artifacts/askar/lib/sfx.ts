import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

let clickPlayer: AudioPlayer | null = null;
let okPlayer: AudioPlayer | null = null;
let errPlayer: AudioPlayer | null = null;

function getClickPlayer(): AudioPlayer {
  if (!clickPlayer) {
    try {
      clickPlayer = createAudioPlayer(require("../assets/sounds/click.wav"));
      clickPlayer.volume = 0.6;
    } catch {
      // ignore
    }
  }
  return clickPlayer as AudioPlayer;
}

function playSound(player: AudioPlayer | null, volume = 0.6) {
  if (!player) return;
  try {
    player.seekTo(0);
    player.volume = volume;
    player.play();
  } catch {
    // ignore
  }
}

export function tap() {
  playSound(getClickPlayer(), 0.5);
  if (Platform.OS !== "web") {
    Haptics.selectionAsync().catch(() => {});
  }
}

export function success() {
  if (!okPlayer) {
    try {
      okPlayer = createAudioPlayer(require("../assets/sounds/click.wav"));
      okPlayer.volume = 0.7;
    } catch {
      // ignore
    }
  }
  playSound(okPlayer, 0.7);
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
}

export function warn() {
  playSound(getClickPlayer(), 0.5);
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }
}

export function error() {
  if (!errPlayer) {
    try {
      errPlayer = createAudioPlayer(require("../assets/sounds/click.wav"));
      errPlayer.volume = 0.4;
    } catch {
      // ignore
    }
  }
  playSound(errPlayer, 0.4);
  if (Platform.OS !== "web") {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  }
}

export function impact() {
  playSound(getClickPlayer(), 0.7);
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }
}

export function heavy() {
  playSound(getClickPlayer(), 0.9);
  if (Platform.OS !== "web") {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  }
}
