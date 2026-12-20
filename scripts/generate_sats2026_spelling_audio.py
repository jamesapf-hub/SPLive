"""Generate multi-voice MP3 clips (oliver, maisie) for the 2026 KS2 GPS Paper 2 Spelling test."""

import asyncio
import pathlib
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

# Official 2026 GOV.UK KS2 GPS Paper 2 Spelling script (Open Government Licence v3.0)
ITEMS = [
    ("01", "rough", "I did a rough sketch before starting my painting."),
    ("02", "confusion", "The complicated map caused a lot of confusion."),
    ("03", "flour", "We used plain flour to make bread."),
    ("04", "impossible", "The joke was so funny that it was impossible not to laugh."),
    ("05", "pleasure", "It would be my pleasure to help you."),
    ("06", "crystal", "The water in the lake was crystal clear."),
    ("07", "machines", "Athletes sometimes train on running machines."),
    ("08", "confidently", "The goalkeeper confidently defended her goal during the match."),
    ("09", "knitting", "I've been knitting a jumper."),
    ("10", "differed", "The second experiment differed from the first."),
    ("11", "session", "The afternoon session will start at 2 o'clock."),
    ("12", "antique", "The silver necklace was a priceless antique."),
    ("13", "probably", "I will probably go to the museum on Saturday."),
    ("14", "suspicious", "The cat was suspicious of the new food."),
    ("15", "elegant", "The guide showed us around the elegant dining room."),
    ("16", "potential", "My football coach says that I have a lot of potential."),
    ("17", "examiner", "The examiner was strict but fair."),
    ("18", "registration", "The children were asked to be quiet during registration."),
    ("19", "hazardous", "The broken pavement was quite hazardous."),
    ("20", "fascinating", "Bats are fascinating animals."),
]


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
    sem = asyncio.Semaphore(CONCURRENCY)

    for voice_id, voice_name, rate, pitch in VOICES:
        out_dir = AUDIO_ROOT / voice_id / "sats-2026"
        out_dir.mkdir(parents=True, exist_ok=True)
        tasks = []
        for num, word, sentence in ITEMS:
            tasks.append(synth(sem, word, voice_name, rate, pitch, out_dir / f"sats26-{num}-word.mp3"))
            tasks.append(synth(sem, sentence, voice_name, rate, pitch, out_dir / f"sats26-{num}-sentence.mp3"))
        await asyncio.gather(*tasks)
        mp3s = sorted(out_dir.glob("*.mp3"))
        small = [p.name for p in mp3s if p.stat().st_size <= MIN_VALID_BYTES]
        total_kb = sum(p.stat().st_size for p in mp3s) / 1024
        print(f"[{voice_id}] Generated {len(mp3s)} MP3s in {out_dir.relative_to(ROOT)} ({total_kb:.1f} KB total)")
        if len(mp3s) != 40 or small:
            raise SystemExit(f"Unexpected count or tiny files for {voice_id}: count={len(mp3s)}, small={small}")


if __name__ == "__main__":
    asyncio.run(main())
