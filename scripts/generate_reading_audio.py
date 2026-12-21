"""Generate multi-voice MP3 clips (oliver, maisie) for all Quick-Fire Reading passages,
silly sentences, and question prompts:
- Bundles src/english/reading/passages.ts + audio.ts in memory via esbuild/Node (zero duplication).
- Outputs to public/audio/<voice>/reading/<fileName>
"""

import asyncio
import json
import pathlib
import subprocess
import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent.parent
AUDIO_ROOT = ROOT / "public" / "audio"

VOICES = [
    ("oliver", "en-GB-OliverNeural", "-6%", "+0Hz"),
    ("maisie", "en-GB-MaisieNeural", "-6%", "+0Hz"),
]
CONCURRENCY = 8
MAX_RETRIES = 3
MIN_VALID_BYTES = 1024


def load_specs() -> list[dict[str, str]]:
    js = r"""
import { build } from "esbuild";
const res = await build({
  stdin: {
    contents: `
      import { READING_PASSAGES } from "./src/english/reading/passages.ts";
      import { getAllReadingAudioSpecs } from "./src/english/reading/audio.ts";
      export const specs = getAllReadingAudioSpecs(READING_PASSAGES);
    `,
    resolveDir: process.cwd(),
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
});
const code = res.outputFiles[0].text;
const mod = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
console.log(JSON.stringify(mod.specs));
"""
    proc = subprocess.run(
        ["node", "--input-type=module", "-e", js],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        check=True,
    )
    specs = json.loads(proc.stdout)
    if not isinstance(specs, list) or not specs:
        raise RuntimeError("No audio specs returned from reading passages")
    return specs


async def synth(
    sem: asyncio.Semaphore,
    text: str,
    voice: str,
    rate: str,
    pitch: str,
    dest: pathlib.Path,
) -> tuple[bool, int]:
    if dest.exists() and dest.stat().st_size > MIN_VALID_BYTES:
        return (False, dest.stat().st_size)

    last_err: Exception | None = None
    for attempt in range(1, MAX_RETRIES + 2):
        try:
            buf = bytearray()
            async with sem:
                comm = edge_tts.Communicate(text, voice=voice, rate=rate, pitch=pitch)
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        buf.extend(chunk["data"])
            if len(buf) <= MIN_VALID_BYTES:
                raise RuntimeError(f"Generated audio too small ({len(buf)} bytes) for {dest.name}")
            # Write directly to avoid Windows/OneDrive rename locks (WinError 32).
            for w_try in range(4):
                try:
                    dest.write_bytes(buf)
                    return (True, len(buf))
                except PermissionError as pe:
                    last_err = pe
                    await asyncio.sleep(0.6 * (w_try + 1))
            raise last_err if last_err else RuntimeError(f"Write locked for {dest.name}")
        except Exception as exc:
            last_err = exc
            await asyncio.sleep(0.8 * attempt)

    raise RuntimeError(f"Failed {dest}: {last_err}")


async def main() -> None:
    specs = load_specs()
    print(f"Loaded {len(specs)} unique reading audio specs from passages.ts")
    sem = asyncio.Semaphore(CONCURRENCY)

    for voice_id, voice_name, rate, pitch in VOICES:
        out_dir = AUDIO_ROOT / voice_id / "reading"
        out_dir.mkdir(parents=True, exist_ok=True)

        tasks = [
            synth(sem, spec["text"], voice_name, rate, pitch, out_dir / spec["fileName"])
            for spec in specs
        ]
        results = await asyncio.gather(*tasks)
        generated = sum(1 for created, _ in results if created)

        mp3s = list(out_dir.glob("*.mp3"))
        total_kb = sum(p.stat().st_size for p in mp3s) / 1024
        print(f"[{voice_id}] reading: {len(mp3s)} files ({generated} new, {total_kb:.1f} KB total)")
        expected_files = {s["fileName"] for s in specs}
        actual_files = {p.name for p in mp3s}
        missing = sorted(expected_files - actual_files)
        if missing:
            raise SystemExit(f"Missing MP3s for {voice_id}: {missing}")
        tiny = [p.name for p in mp3s if p.stat().st_size <= MIN_VALID_BYTES]
        if tiny:
            raise SystemExit(f"Tiny MP3s for {voice_id}: {tiny}")


if __name__ == "__main__":
    asyncio.run(main())
