"""Generate multi-voice MP3 audio (oliver, maisie) for all 200 words and sentences."""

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
DATA_DIR = ROOT / "src" / "words" / "data"
AUDIO_ROOT = ROOT / "public" / "audio"

ENTRY_RE = re.compile(
    r'\{\s*id:\s*"([^"]+)",\s*word:\s*"([^"]+)",\s*year:\s*[3456],\s*sentence:\s*"([^"]+)"'
)


def load_entries() -> list[tuple[str, str, str]]:
    entries: list[tuple[str, str, str]] = []
    for fname in ("wordsYear3.ts", "wordsYear4.ts", "wordsYear5.ts", "wordsYear6.ts"):
        text = (DATA_DIR / fname).read_text(encoding="utf-8")
        found = ENTRY_RE.findall(text)
        if len(found) != 50:
            raise RuntimeError(f"Expected 50 entries in {fname}, found {len(found)}")
        entries.extend(found)
    if len(entries) != 200:
        raise RuntimeError(f"Expected 200 total entries, found {len(entries)}")
    return entries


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

    raise RuntimeError(f"Failed to generate {dest} after retries: {last_err}")


async def main() -> None:
    entries = load_entries()
    sem = asyncio.Semaphore(CONCURRENCY)

    total_generated = 0
    total_tasks = 0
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

        word_files = [p for p in words_dir.glob("*.mp3") if p.stat().st_size > MIN_VALID_BYTES]
        sent_files = [p for p in sentences_dir.glob("*.mp3") if p.stat().st_size > MIN_VALID_BYTES]

        print(
            f"[{voice_id}] {voice_name} (rate={rate}, pitch={pitch}): "
            f"new={generated}/{len(tasks)}, words={len(word_files)}/200, "
            f"sentences={len(sent_files)}/200, size={voice_bytes / (1024 * 1024):.2f} MB"
        )
        if len(word_files) != 200 or len(sent_files) != 200:
            sys.exit(1)

        total_generated += generated
        total_tasks += len(tasks)
        total_bytes += voice_bytes

    print(
        f"TOTAL: newly generated={total_generated}/{total_tasks}, "
        f"verified=1200/1200 MP3s, size={total_bytes / (1024 * 1024):.2f} MB"
    )


if __name__ == "__main__":
    asyncio.run(main())
