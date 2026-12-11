# Office Block (teabreak)

A first-person stress-buster in the browser (PC + phone): an Indian tech-park office on a busy street,
a chai tapri, colleagues venting about the manager (Hindi voice clips), a working lift, punch/slap
physics with ragdolls, and cat memes on every monitor.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Open the printed URL (use the Network URL on your phone, same Wi-Fi).

## Build / deploy

`npm run build` writes `dist/`. Vercel runs this automatically (see `vercel.json`).

## Layout

- `index.html` - page shell (HUD markup); `src/main.js` boots the game
- `src/core/` - engine, builders, physics, audio, input, combat
- `src/world/` - the city: zones, props, people, street life, lift
- `src/player/` - first-person player, hands, chai/cigarette, throwing
- `src/data/` - dialogue and voice clip tables
- `public/voice/` - pre-generated Hindi voice clips (AI4Bharat Indic-TTS)
