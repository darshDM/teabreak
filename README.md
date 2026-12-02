# Office Block (teabreak)

A first-person 3D office game in the browser: a four-floor office on an Indian residential street,
a chai tapri, colleagues venting about the manager (with Hindi voice clips), a working lift,
punch/slap physics with ragdolls, and cat memes on every monitor.

- `index.html` - the whole game (Three.js r128 + cannon.js from cdnjs)
- `voice/` - pre-generated Hindi voice clips (AI4Bharat Indic-TTS)
- `vercel.json` - static hosting config (long cache for voice clips)

No build step: serve the folder as static files.
