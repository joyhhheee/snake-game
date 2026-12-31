import { profile } from "../src/ports/profile";

export const record = profile(() => ({
  getItem(key) {
    const value: unknown = wx.getStorageSync(key);
    if (value === "") return null;
    if (typeof value !== "string") throw Error("未知存档");
    return value;
  },
  setItem(key, value) {
    wx.setStorageSync(key, value);
  },
}));

let audio: WechatMinigame.InnerAudioContext | undefined;
export function stop() {
  try {
    audio?.stop();
  } catch {
    audio = undefined;
  }
}
export function bite() {
  if (record.data.muted) return;
  try {
    if (!audio) {
      audio = wx.createInnerAudioContext();
      audio.onError(() => {
        audio?.destroy();
        audio = undefined;
      });
      audio.src = "bite.wav";
    }
    audio.play();
  } catch {
    audio = undefined;
  }
}
