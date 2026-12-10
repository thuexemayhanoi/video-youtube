# Toon Universe screenplay format (screenplay.json)

One JSON object per episode. The engine animates it automatically: timing comes from the synthesized
voices, cameras are chosen per line, characters lip-sync, walk, gesture and emote. Write for the ear and
for simple, readable staging: 2–4 characters talking in one place per scene.

```
{ "id": "SF-02", "style": "<preset slug>", "title": "<English title, exactly as given>",
  "logline": "...", "thumb": {"line": "<distinctive words from one dramatic line of the LEAD character>", "text": "THREE TO SIX|WORD HOOK!"},
  "cast":  [ <character>, ... ],      // 3–6 characters
  "sets":  [ <set>, ... ],            // 3–7 locations
  "scenes": [ <scene>, ... ] }        // 9–13 scenes
```
- `thumb.text` is the YouTube thumbnail + 2.5 s intro title: 3–6 punchy words (not the full title unless it is ≤ 6 words),
  `|` marks the line break, all caps, one clear emotion or question (e.g. "THE MOON|IS MISSING!"). `thumb.line` picks a close-up
  line of the lead with a strong emotion (surprised/panic/angry/happy).

## character
```
{ "id": "SEV", "name": "Sev", "kind": "human|robot|object|creature", "voice": "<kokoro voice>", "speed": 0.9–1.1,
  "fx": "robot|small|big|ghost|radio|vintage" (optional voice effect),
  "pal": { ...colours (hex) }, "h": <height px>, "w": <width px>, ...kind fields }
```
- **human**: pal {skin, shade, top, bottom, hair, accent, eye(optional iris colour)}; h 230–300, w 110–160;
  head: round|long|square; hair: beanie|bun|tuft|curly|bowl|long|cap|none; extra: mustache|glasses|tie|apron|vest|none;
  build: "tall" for realistic proportions (use it for every human in cel-anime-80s), h 300–340 when tall.
- **robot**: pal {body, shade, face(dark), accent}; head: box|square; extra: antenna|visor; h 280–340, w 140–170.
- **object** (living object / animal with face and rubber-hose arms, legs, white gloves, big shoes):
  body: donut|umbrella|shoe|sandwich|hat|cloud|clock|ghost|cat|dog|mouse|moon|fridge|tv|radio|teapot|star|blob;
  pal {body, shade, accent, limb(optional), shoe(optional)}; clock may set pal.dir "back" (hands run backwards);
  cloud/ghost/moon/star float (no legs). h 220–340, w 180–300. Max ONE object per scene that is taller than 320.
- **creature**: small mop-like pet blob, pal {body, shade, accent}; h 80–110, w 100–130; does not speak much.
- Voices (Kokoro): American female af_alloy af_aoede af_bella af_heart af_jessica af_kore af_nicole af_nova af_river af_sarah af_sky;
  American male am_adam am_echo am_eric am_fenrir am_liam am_michael am_onyx am_puck am_santa;
  British female bf_alice bf_emma bf_isabella bf_lily; British male bm_daniel bm_fable bm_george bm_lewis.
  Every speaking character gets a different voice.

## set
`{ "id": "kitchen", "type": "<type>", "pal": [wall/sky, darker, accent, deep] (hex), "time": "day|dawn|dusk|night", ... }`
Types: livingroom bedroom kitchen bathroom street rooftop bus office lab spaceship park cafe store alien classroom space
diner moon mars desert ocean beach underwater sky arcade library museum train platform neoncity suburb stage countryside garage saturn.
Options: `"device": true` (kitchen/lab: a glowing machine that produces props via `device` beats), `"sign": "TEXT"`
(diner, arcade, platform, stage), `"base": true` (moon/mars habitat), `"neon": true` (desert), `"house": true` (sky islands).

## scene
`{ "id": "s01", "set": "<set id>", "cast": [ids on stage, max 4 + 1 creature], "music": "<cue>", "chapter": "Short Chapter Title", "beats": [...] }`
Music cues: theme comedy tension calm chase sad weird finale none. A beat may switch cue mid-scene with `"music": "<cue>"`.

## beats
- `{"type":"line","who":ID,"emo":E,"text":"...", "act":A(optional gesture while talking), "shot":"wide|two|cu"(optional), "on":ID(optional camera target), "off":true(optional: voice from offstage/phone)}`
- `{"type":"action","who":ID,"act":A,"dur":0.8–3,"sfx":S(optional),"prop":P(optional for hold/sip/brush/stamp/wear)}`
- `{"type":"insert","prop":P,"label":"ON-SCREEN TEXT","dur":2–3,"sfx":S}` close-up of an object with a caption
- `{"type":"tag","text":"06:59  LOCATION  ·  INFO","dur":2.5–3.5}` typed caption box (time/place cards)
- `{"type":"pause","dur":0.6–2,"shot":"cu","on":ID,"silent":true(optional comedic silence)}` reaction beat
- `{"type":"device","out":P,"dur":2–2.6,"sfx":"device"}` (only in a set with device:true)
- `{"type":"title","text":"FULL TITLE IN CAPS","dur":3.6,"music":"theme"}` exactly once, after a 20–40 s cold open
- `{"type":"end","dur":6}` exactly once, as the last beat of the last scene
Emotions E: neutral happy sad angry deadpan panic surprised smug confused tender.
Acts A: point armsup shrug facepalm wave think cross hold wear sip brush stamp jitter sleep wake nod turn shake jump hop enter_l enter_r exit_l exit_r.
Props P: mug coffee soup horse box paper letter stamp toothbrush tie mint phone book plant toaster lamp burger cake gift key bag ball bottle laptop clock sign star heart rocket gadget camera umbrella flower pizza.
SFX S: blip boot squeak steps sting device slurp buzz brush horn stamp boing snore pop whoosh ding tick thump crash creak rumble heartbeat click.

## Length and craft (hard requirements)
- **1,550–1,750 words of dialogue across 160–210 line beats** (this lands at 12–13 minutes; never above 1,850 words — the film must stay under 15 minutes). Lines are short and speakable: 4–22 words.
- 9–13 scenes, each with a clear objective, a turn and a button (a closing joke or image). Use tags for time/place jumps.
- A cold open with a strong hook (20–40 s), then the title beat. A midpoint reversal, a low point, and an earned ending that pays off the setup.
- Running gags that escalate (3+ callbacks). Specific, visual comedy that the engine can show: gestures, inserts, device beats, entrances/exits, pauses.
- 20+ action/insert/pause/tag beats in total so the film breathes; use sfx on actions.
- Original characters and story. No real people, brands, songs, catchphrases or existing franchises. Family-friendly for a general audience
  (not aimed at young children): no violence beyond slapstick, no profanity, no romance beyond warmth.
- Characters enter with enter_l/enter_r before they are on stage if they arrive mid-scene; list them in the scene cast.
- Every `who`, `on` and scene `cast` id must exist in cast; every scene `set` must exist in sets.
