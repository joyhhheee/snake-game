let context: AudioContext | undefined;
const playing = new Set<OscillatorNode>();
export function silence() {
  for (const node of playing) {
    try {
      node.disconnect();
      node.stop();
    } catch {
      /* Already stopped */
    }
  }
  playing.clear();
}
export function unlock() {
  try {
    context ??= new AudioContext();
    if (context.state !== "running") void context.resume().catch(silence);
  } catch {
    silence();
  }
}
export function sound(kind: "eat" | "buy" | "loss") {
  const audio = context;
  if (!audio || audio.state !== "running") return;
  try {
    const loss = kind === "loss";
    const origin = audio.currentTime;
    for (const delay of kind === "buy" ? [0, 0.1] : [0]) {
      const node = audio.createOscillator(),
        gain = audio.createGain();
      const start = origin + delay,
        end = start + (loss ? 0.21 : 0.09);
      node.frequency.setValueAtTime(
        loss ? 210 : kind === "buy" ? 910 : 520,
        start,
      );
      node.frequency.exponentialRampToValueAtTime(
        loss ? 75 : kind === "buy" ? 620 : 860,
        end,
      );
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      node.connect(gain).connect(audio.destination);
      playing.add(node);
      node.onended = () => playing.delete(node);
      node.start(start);
      node.stop(end);
    }
  } catch {
    silence();
  }
}
