"""Generate multi-voice MP3 audio (oliver, maisie) for the 50 Year 2 CEW words."""

import asyncio
import pathlib
import re
import sys
import edge_tts

VOICES = [
    ("oliver", "en-GB-OliverNeural", "-6%", "+0Hz"),
    ("maisie", "en-GB-MaisieNeural", "-6%", "+0Hz"),
]
CONCURRENCY = 8
MAX_RETRIES = 3
MIN_VALID_BYTES = 500

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "src" / "words" / "data" / "wordsYear2.ts"
AUDIO_ROOT = ROOT / "public" / "audio"

ENTRY_RE = re.compile(
    r'\{\s*id:\s*"([^"]+)",\s*word:\s*"([^"]+)",\s*year:\s*2,\s*sentence:\s*"([^"]+)"'
)


def load_entries() -> list[tuple[str, str, str]]:
    text = DATA_FILE.read_text(encoding="utf-8")
    found = ENTRY_RE.findall(text)
    if len(found) != 50:
        raise RuntimeError(f"Expected 50 entries in {DATA_FILE.name}, found {len(found)}")
    return found


async def synth_one(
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

    raise RuntimeError(f"Failed to generate {dest} after retries: {last_err}")


async def main() -> None:
    entries = load_entries()
    sem = asyncio.Semaphore(CONCURRENCY)

    total_new = 0
    total_bytes = 0
    for voice_id, voice_name, rate, pitch in VOICES:
        words_dir = AUDIO_ROOT / voice_id / "words"
        sentences_dir = AUDIO_ROOT / voice_id / "sentences"
        words_dir.mkdir(parents=True, exist_ok=True)
        sentences_dir.mkdir(parents=True, exist_ok=True)

        tasks = []
        for entry_id, word, sentence in entries:
            slug = entry_id.strip().lower()
            full_sentence = sentence.replace("_____", word)
            tasks.append(synth_one(sem, word, voice_name, rate, pitch, words_dir / f"{slug}.mp3"))
            tasks.append(synth_one(sem, full_sentence, voice_name, rate, pitch, sentences_dir / f"{slug}.mp3"))

        results = await asyncio.gather(*tasks)
        generated = sum(1 for created, _ in results if created)
        voice_bytes = sum(size for _, size in results)
        print(f"[{voice_id}] new={generated}/100, size={voice_bytes / 1024:.1f} KB")
        total_new += generated
        total_bytes += voice_bytes

    print(f"TOTAL Year 2 CEW: new={total_new}/300, size={total_bytes / (1024 * 1024):.2f} MB")
    if total_bytes <= 0:
        sys.exit(1)


if __name__ == "__main__":
    asyncio.run(main())
