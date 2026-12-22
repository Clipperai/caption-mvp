# Caption MVP

**Captions that pop. Reels that stop thumbs.**

Auto captions for short-form video, right in the browser. Drop a reel, get word-timed captions, style them, and export — no sign-up, no watermark.

- **Live (latest):** https://clipperai.github.io/caption-mvp/
- **Live (Netlify):** https://sensational-platypus-33346e.netlify.app

## Features

- **Gemini transcribe + analyze** — timed captions plus hook, fillers, silences, and a tip
- **Groq Whisper** — fast word timestamps with your own Groq key (`whisper-large-v3-turbo`)
- **Whisper tiny in-browser** — no key needed (Transformers.js)
- **Import** — paste a transcript, or import SRT / VTT / TXT
- **5 caption styles** — Bold Pop, Karaoke, Minimal, Boxed, Neon, with live preview
- **Timeline editor** — cue blocks, click-to-seek, playhead, active-cue highlight, cue search
- **Export** — SRT, VTT, ASS (karaoke timing), burned-in WebM, burned-in MP4 (FFmpeg.wasm)
- **MP4 to audio converter** — extract audio for transcription
- **Your keys, your browser** — Gemini and Groq keys live in `localStorage` only

## How it works

1. **Drop a video** — the player appears after upload (9:16 stage, fullscreen supported).
2. **Words, timed** — Gemini, Groq Whisper, or in-browser Whisper generates word-timed lines.
3. **Style + export** — pick a style, edit cues on the timeline, export subtitles or burned-in video.

## Tech

- `index.html` + `styles.css` + `script.js` — no build step
- `netlify/functions/gemini.js` — Gemini proxy; key from the user (per-request) or `GEMINI_API_KEY` env, never stored or logged
- FFmpeg.wasm + libass for ASS burn-in; Transformers.js for Whisper tiny
- Videos stay in your browser — no upload to our server

## Run locally

Open `index.html`, or serve the folder with any static server. For the Gemini function, deploy to Netlify and set `GEMINI_API_KEY`, or paste your own key in Settings.

## Privacy

Your video, transcript, and API keys stay in your browser. Keys are sent only to the provider you choose (Gemini / Groq) for transcription.

---

© 2026 CaptionMVP. All rights reserved.
