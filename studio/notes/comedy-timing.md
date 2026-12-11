# Comedy timing for Vietnamese folk jokes (truyện cười dân gian), teens and adults

In-house note, written 2026-12-11. None of the 16 repositories vetted that day covered joke craft, so this
fills the gap. Load it for: the 211 folk-joke films, comedy Shorts, any scene whose job is a laugh.

## 1. Shape of one joke
| Beat | Job | Screen time (40–55 s Short) |
|---|---|---|
| Hook | The premise as a picture or a question, before any explanation. Funniest image or the absurd claim first. | 0–1.5 s |
| Setup | Who wants what; the one fact the punchline will flip. State it once, plainly. | to ~35 % |
| Escalation | Rule of three: two normal steps, the third breaks the pattern. Each step slightly bigger. | to ~75 % |
| Pause | 0.4–0.8 s of nothing: no music, a held face. The audience finishes the thought. | the beat |
| Punchline | Shortest line in the piece, last word = the reveal word. | 1–3 s |
| Button | Reaction or a tag line, held 1–2 s, then cut. For a Short, end on a frame that loops into the hook. | last 2–4 s |

## 2. Camera and cutting
- Physical gags: wide and locked, so the whole body and the cause stay in frame. Do not cut during the gag.
- Verbal punchlines: medium on the speaker, then **cut to the listener's reaction**. The laugh lives in the reaction.
- Hold after the punchline: at least 1 s on the reaction before the next cut. Cutting early kills the laugh.
- Shot length: comedy runs longer than ads. Use `retention.py --max-shot 6`, not the default 2.5.
- Deadpan: a flat face and still camera make absurd content funnier. Don't push in on the joke.

## 3. Performance (3D rig)
- The character who doesn't get the joke plays it straight: small expressions, normal blink rate.
- The "take": freeze 6–10 frames, then a fast eye-and-head move toward the source (2–3 frames), then hold.
- Slow burn: the realising face builds over 1–2 s (brows up, then mouth), never a snap.
- Exaggeration belongs to cartoon styles. In the photoreal Blender pipeline, keep expressions at 0.4–0.7 intensity.

## 4. Sound
- Silence (or music duck to −20 dB) for the pause before the punchline.
- One small sting or prop sound on the punchline, never a laugh track.
- Earshot (`~/.cine3d/earshot-venv/bin/earshot make --sound ...`) for props: page turns, cups, doors, steps.

## 5. Audience and tone
- Teens and adults: wit, social irony, wordplay. Avoid talking down or baby voices; avoid mocking disability or region.
- Folk characters (Trạng Quỳnh, Xiển Bột, Ba Giai – Tú Xuất) win by wit against power. Keep that direction.
- Rude jokes in the source: keep the wit, cut the crude word. YouTube "made for kids" must stay **off** for this content.

## 6. Checks before render
1. Can the premise be read from the first 1.5 s with sound off? (hook)
2. Is the punchline's last word the reveal?
3. Is there a 0.4–0.8 s pause before it and a ≥ 1 s hold after it?
4. `python3 studio/vendor/edit-qa/retention.py analyze FILM.mp4 OUT --platform shorts --max-shot 6`: hook ≤ 1 s, no dead stretch inside the setup.
