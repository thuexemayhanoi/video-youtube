# Pilot — "2:17" (Manga Panels ✦) — treatment

Purpose: prove the free CPU image generator (stable-diffusion.cpp + FLUX.2 [klein] 4B, Apache-2.0) can carry a
Manga Panels film: one character that stays the same across every panel, one spot-colour prop, screentone print.
Not for upload. Teaser-length, English lettering, music + foley, no voice. Premise borrowed from Master Matrix MG-02
("The Train Station That Only Appears at 2:17 AM"), original characters.

## Three structures
1. **Countdown grid** — static frame, the clock panel ticks 2:14 → 2:17 while panels around it fill; the station
   inks in on the last tick. Clear, but the character only appears at the end: weak test of consistency.
2. **Chase** — Rin runs through the city to make 2:17; panels per beat, burst split on the sprint. Strong motion,
   but needs many street backgrounds (more images, more drift risk).
3. **The ticket** — a single sound effect on an empty page (the clock's tick), the platform inks in, Rin breaks the
   frame running in, anticipation triptych (ready → eye → red ticket in hand), the train's light whites the page out,
   then the quiet panel: Rin alone, ticket still in hand, train gone. "To be continued" box.

**Choice: 3.** Rin appears in 5 of 8 drawings (half-body, full-body run, eye close-up, hand close-up, back view):
the best consistency test for the fewest images; the red ticket tests the spot-colour rule.

## Shots (≈45 s, 150 BPM, 0.4 s/beat)
| # | t (s) | Shot | Image | Move |
|---|---|---|---|---|
| 1 | 0–3.2 | Empty page, one SFX "カチ" tick ×2, beat silence | — (code) | single sound effect on an empty page |
| 2 | 3.2–8 | Clock panel (code-drawn) 2:16 → 2:17; page shakes | — (code) | static frame, panel changes |
| 3 | 8–14 | Platform inks in panel by panel, lamp flicker, narration box "It only exists for one minute." | station_bg | empty panel → filled; slow push |
| 4 | 14–19 | Rin bursts in, breaks the frame (halo), speed lines, SFX ダッ | rin_run | break the frame |
| 5 | 19–26 | Anticipation triptych: Rin half-body (ready) → eye 21:9 → hand + red ticket | rin_ref, rin_eye, rin_hand | three panels on beats, impact frame |
| 6 | 26–33 | Train light from the dark: white-out wedges, focus lines, SFX ゴォォ | train | push into the light, impact frame |
| 7 | 33–41 | Quiet panel (間): Rin from behind on the empty platform, ticket in hand; 1 s real silence | rin_back | hard cut, held, no lettering |
| 8 | 41–46 | Box "TO BE CONTINUED", small colophon | — | end card |

## Images (8, all FLUX.2 klein 4B on CPU)
rin_ref (char, half-body, green) · ticket_ref (prop, green) · station_bg (full frame) · rin_run (green, ref rin_ref) ·
rin_eye (full frame, ref rin_ref) · rin_hand (full frame, refs rin_ref + ticket_ref) · train (full frame) ·
rin_back (green, ref rin_ref).
