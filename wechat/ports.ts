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

type Cue = "bite" | "loss" | "buy";
const channels = new Map<Cue, WechatMinigame.InnerAudioContext>();
function discard(cue: Cue, node: WechatMinigame.InnerAudioContext) {
  if (channels.get(cue) !== node) return;
  channels.delete(cue);
  try {
    node.destroy();
  } catch {
    /* platform already disposed */
  }
}
export function stop() {
  for (const [cue, node] of channels) {
    try {
      node.stop();
    } catch {
      discard(cue, node);
    }
  }
}
export function sound(cue: Cue) {
  if (record.data.muted) return;
  try {
    let node = channels.get(cue);
    if (!node) {
      const fresh = wx.createInnerAudioContext();
      channels.set(cue, fresh);
      fresh.onError(() => discard(cue, fresh));
      fresh.src = cue + ".wav";
      node = fresh;
    } else node.stop();
    if (channels.get(cue) === node) node.play();
  } catch {
    const node = channels.get(cue);
    if (node) discard(cue, node);
  }
}
