"""Generate multi-voice MP3 clips (oliver, maisie):
- 40 clips per voice for 2025 KS2 GPS Paper 2 Spelling (public/audio/<voice>/sats-2025/)
- 40 clips per voice for 2024 KS2 GPS Paper 2 Spelling (public/audio/<voice>/sats-2024/)
- 40 clips per voice for 2025 & 2024 Year 1 Phonics real words (public/audio/<voice>/phonics/)
"""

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

SATS_2025 = [
    ("01", "knight", "There was a brave knight in the story."),
    ("02", "through", "The children walked home through the park."),
    ("03", "rewarded", "We were rewarded for our hard work."),
    ("04", "adventure", "I enjoy reading adventure stories."),
    ("05", "developed", "After a few days, the seeds developed shoots."),
    ("06", "explosion", "There was an explosion of colour during the firework display."),
    ("07", "passed", "They passed a bridge on their way to school."),
    ("08", "scene", "There was a funny scene in the school play."),
    ("09", "affordable", "The new phone is lightweight and affordable."),
    ("10", "suggestion", "It was a good suggestion to move to a quieter room."),
    ("11", "angrily", "My sister stomped angrily up the stairs."),
    ("12", "alteration", "There was an alteration to the bus timetable."),
    ("13", "reindeer", "Cold environments are the preferred habitats for reindeer."),
    ("14", "residential", "I am looking forward to going on a residential trip next year."),
    ("15", "anchor", "The ship was held in place by an anchor."),
    ("16", "plaque", "Brushing your teeth helps to remove plaque."),
    ("17", "jealousy", "I hid my jealousy when my friend won the contest."),
    ("18", "flourish", "The plants will flourish on the sunny windowsill."),
    ("19", "disappointed", "Ava was disappointed to miss the school trip."),
    ("20", "receiving", "I look forward to receiving your reply."),
]

SATS_2024 = [
    ("01", "young", "Our dogs are young and full of energy."),
    ("02", "island", "The swans nested on an island in the lake."),
    ("03", "famous", "We met a famous writer."),
    ("04", "texture", "The linen fabric had a rough texture."),
    ("05", "social", "It is important to stay safe on social media."),
    ("06", "replacing", "The school is replacing its minibus."),
    ("07", "symbol", "This bracelet is a symbol of our friendship."),
    ("08", "increase", "Working hard will increase our chance of success."),
    ("09", "examination", "The dentist gave my teeth a thorough examination."),
    ("10", "frequently", "We go to the beach frequently in summer."),
    ("11", "veins", "Your veins carry blood to your heart."),
    ("12", "league", "We were delighted when our team won the league."),
    ("13", "chaos", "There was chaos because of the snow."),
    ("14", "queue", "We waited in the queue to buy tickets."),
    ("15", "solution", "I have a solution to your problem."),
    ("16", "reluctance", "It was with some reluctance that Jon went upstairs to start his homework."),
    ("17", "memorable", "Sports day last year was a memorable event."),
    ("18", "persuasion", "After some persuasion, Dad agreed that we could stay up late."),
    ("19", "referring", "Is this the book you were referring to?"),
    ("20", "nutritious", "The cook served a nutritious meal."),
]

PHONICS_REAL_WORDS = [
    # 2025 real words (20)
    "quiz", "sell", "form", "shark", "snip", "clang", "bunk", "boils",
    "pie", "found", "boom", "shake", "spelt", "floats", "scrub", "scribe",
    "delay", "statue", "counter", "grateful",
    # 2024 real words (20)
    "shin", "fang", "sort", "chill", "fled", "speck", "ramp", "corns",
    "bar", "sneak", "curl", "doze", "plank", "shrimp", "split", "stripe",
    "relay", "ending", "dolphin", "crackers",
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
        d25 = AUDIO_ROOT / voice_id / "sats-2025"
        d24 = AUDIO_ROOT / voice_id / "sats-2024"
        dph = AUDIO_ROOT / voice_id / "phonics"
        for d in (d25, d24, dph):
            d.mkdir(parents=True, exist_ok=True)

        tasks = []
        for num, word, sentence in SATS_2025:
            tasks.append(synth(sem, word, voice_name, rate, pitch, d25 / f"sats25-{num}-word.mp3"))
            tasks.append(synth(sem, sentence, voice_name, rate, pitch, d25 / f"sats25-{num}-sentence.mp3"))
        for num, word, sentence in SATS_2024:
            tasks.append(synth(sem, word, voice_name, rate, pitch, d24 / f"sats24-{num}-word.mp3"))
            tasks.append(synth(sem, sentence, voice_name, rate, pitch, d24 / f"sats24-{num}-sentence.mp3"))
        for word in PHONICS_REAL_WORDS:
            tasks.append(synth(sem, word, voice_name, rate, pitch, dph / f"{word}.mp3"))

        await asyncio.gather(*tasks)

        c25 = list(d25.glob("*.mp3"))
        c24 = list(d24.glob("*.mp3"))
        cph = list(dph.glob("*.mp3"))
        total_kb = sum(p.stat().st_size for p in c25 + c24 + cph) / 1024
        print(
            f"[{voice_id}] sats-2025: {len(c25)}, sats-2024: {len(c24)}, "
            f"phonics: {len(cph)} ({total_kb:.1f} KB total)"
        )
        if len(c25) != 40 or len(c24) != 40 or len(cph) != 40:
            raise SystemExit(f"Unexpected MP3 count for {voice_id}!")
        tiny = [p.name for p in c25 + c24 + cph if p.stat().st_size <= MIN_VALID_BYTES]
        if tiny:
            raise SystemExit(f"Tiny MP3s for {voice_id}: {tiny}")


if __name__ == "__main__":
    asyncio.run(main())
