import { constants } from "node:fs";
import { build } from "esbuild";
import { mkdir, copyFile, writeFile } from "node:fs/promises";
const out = "release/wechat";
await mkdir(out + "/game", { recursive: true });
await copyFile(
  "wechat/project.config.json",
  out + "/project.config.json",
  constants.COPYFILE_EXCL,
).catch((error) => {
  if (error.code !== "EEXIST") throw error;
});
await copyFile("wechat/game.json", out + "/game/game.json");
await build({
  entryPoints: ["wechat/game.ts"],
  bundle: true,
  platform: "neutral",
  format: "iife",
  target: "es2018",
  outfile: out + "/game/game.js",
});
// Original one-shot effects, mono PCM 16 kHz. Single continuous sweeps.
for (const [name, samples, start, end] of [
  ["bite", 1280, 525, 925],
  ["loss", 3200, 245, 68],
  ["buy", 1600, 1150, 1480],
]) {
  const seconds = samples / 16000;
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) {
    const t = i / samples;
    wav.writeInt16LE(
      2500 *
        Math.sin(
          2 * Math.PI * seconds * (start * t + ((end - start) * t * t) / 2),
        ) *
        (1 - t) ** 2,
      44 + 2 * i,
    );
  }
  await writeFile(out + "/game/" + name + ".wav", wav);
}
