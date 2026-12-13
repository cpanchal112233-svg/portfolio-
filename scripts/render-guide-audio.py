"""Render the presenter's spoken lines to mp3 and word timings."""

import asyncio
import json
from pathlib import Path

import edge_tts

VOICE = "en-GB-RyanNeural"
RATE = "-4%"
PITCH = "-2Hz"

LINES = {
    "about": (
        "Hello, I'm Chintan. I build full-stack and mobile products, from the data model "
        "through to a live deploy. I'm based in London. I have a master's in computer science "
        "from the University of East London, and I'm an AWS Certified Cloud Practitioner. "
        "I'll walk you through the work."
    ),
    "projects": (
        "These are the products I've shipped. TARU is my health companion, built with Flutter "
        "and Firebase. ServeNow runs field-service booking, dispatch, and invoicing. "
        "SmartClinic handles clinic booking, portals, and queues. StudioFlow is a client portal, "
        "with Next.js, NestJS, and Supabase. RetailOS covers commerce and loyalty. "
        "And Uncode World is my studio."
    ),
    "skills": (
        "This is the toolkit I ship with. React, Next.js, and TypeScript on the front end. "
        "Flutter and Firebase for mobile. Node, Prisma, PostgreSQL, and Laravel on the server. "
        "AWS and Vercel to put it live. I design the interface, as well as the code."
    ),
    "experience": (
        "I'm a graphic designer at UK Digi Tech, working between marketing and engineering. "
        "Before that, I helped run The Study Room tuition centre, and as an intern I built an "
        "ERP-style system there with Laravel and MySQL. I studied at the University of East London, "
        "and I did my engineering degree in Ahmedabad."
    ),
    "resume": (
        "The CV has the same facts, ready to download. It's print-ready A4, and the links stay "
        "clickable. Take the PDF, or open the HTML version."
    ),
    "contact": (
        "If you'd like to work together, email is the fastest way to reach me. I'm on London time. "
        "You'll also find me on GitHub, LinkedIn, and Uncode World."
    ),
}

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "public" / "audio"
CAPTIONS = ROOT / "src" / "guide" / "captions.json"
TICKS = 10_000_000


async def render(section: str, text: str) -> dict:
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH, boundary="WordBoundary")
    audio = bytearray()
    words = []
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio += chunk["data"]
        elif chunk["type"] == "WordBoundary":
            start = chunk["offset"] / TICKS
            end = (chunk["offset"] + chunk["duration"]) / TICKS
            words.append({"text": chunk["text"], "start": round(start, 3), "end": round(end, 3)})
    if not audio or not words:
        raise RuntimeError(f"No audio for {section}")
    (AUDIO / f"{section}.mp3").write_bytes(audio)
    return {"text": text, "words": words}


async def main() -> None:
    AUDIO.mkdir(parents=True, exist_ok=True)
    CAPTIONS.parent.mkdir(parents=True, exist_ok=True)
    payload = {}
    for section, text in LINES.items():
        payload[section] = await render(section, text)
        print(section, len(payload[section]["words"]), "words", payload[section]["words"][-1]["end"], "s")
    CAPTIONS.write_text(json.dumps(payload, indent=2) + "\n")


if __name__ == "__main__":
    asyncio.run(main())
