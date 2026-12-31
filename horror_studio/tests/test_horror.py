#!/usr/bin/env python3
"""Module tests: no models, no network, no AI pictures. python tests/test_horror.py  (about a minute)
Several tests plant a fault on purpose and fail if it is not found."""

import copy
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

os.environ["HS_QUALITY"] = "test"
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import cv2
import numpy as np

import horror
from audio import mix, speech_en
from engine import act, beats, stage
from engine.cfg import FPS, H, W
from fx import haunt, look, room
from fx.weather import Weather, safe_bolts
from qa import final, measure, rules


def picture(seed=1):
    r = np.random.default_rng(seed)
    y = np.linspace(.15, .6, H, dtype=np.float32)[:, None, None]
    im = np.repeat(np.repeat(y, W, 1), 3, 2) * np.float32([1, .85, .7])
    im = im + cv2.resize(r.random((H // 6, W // 6, 3), np.float32), (W, H)) * .25
    cv2.rectangle(im, (int(.4 * W), int(.2 * H)), (int(.6 * W), int(.9 * H)), (.5, .35, .2), -1)
    return im.clip(0, 1).astype(np.float32)


def small_film(folder):
    (folder / "a").mkdir(exist_ok=True)
    cv2.imwrite(str(folder / "a" / "p.png"), (picture()[..., ::-1] * 255).astype(np.uint8))
    lamp = [dict(at=[.5, .2], reach=.6, kind="bulb", seed=4)]
    f = dict(id="T", title="t", cast={}, sets=dict(r=dict(plate="a/p.png", look="lamp", light=dict(ambient=[.3, .3, .35], lamps=lamp), things=dict(d=dict(type="door", quad=[[.4, .2], [.6, .2], [.6, .9], [.4, .9]])))),
             shots=[dict(id="A1", kind="room", set="r", secs=1.2, cam="push", haunts=[dict(ref="d", angle=[[.2, 0], [1, 40]])], sfx=[dict(type="door_creak", at=.2, dur=.8), dict(type="lamp", kind="bulb", seed=4, bed=True)]),
                    dict(id="A2", kind="room", set="r", secs=1.0, cam="slide_r", weather=dict(rain=.5, fog=.4), sfx=[dict(type="knock", at=.1, dur=.8)])],
             music=[dict(type="drone", **{"from": "A1", "to": "A2"}), dict(type="stinger", dur=1, gain=6, **{"from": "A2"})])
    (folder / "film.json").write_text(json.dumps(f))
    return folder / "film.json"


class Voice(unittest.TestCase):
    def test_lips_close_on_m_b_p_and_open_on_ah(self):
        with tempfile.TemporaryDirectory() as d:
            ev = speech_en.synth("Mom, the lamp.", Path(d) / "x")
        n = int((ev[-1][0] + .5) * FPS)
        m = act.mouth([tuple(e) for e in ev], n, 0, ev[-1][0])
        at = [e[0] for e in ev if e[1] == "m"][0]
        self.assertGreater(m["closed"][int(at * FPS):int(at * FPS) + 4].max(), .6)
        ah = [e[0] for e in ev if "0" in e[1]][0]
        self.assertGreater(m["open"][int(ah * FPS):int(ah * FPS) + 5].max(), .3)

    def test_american_not_vietnamese(self):
        self.assertGreater(speech_en.lips("w")[1], .8)
        self.assertGreater(speech_en.lips("tS")[1], .4)


class Acting(unittest.TestCase):
    def test_every_mood_and_beat_stays_inside_what_one_still_allows(self):
        for mood in act.MOODS:
            for b in beats.BEATS:
                p = act.perform(dict(mood=mood, beats=beats.keys(b, 3)), 90, seed=3)["perf"]
                self.assertTrue(np.isfinite(p["exp"]).all())
                self.assertGreaterEqual(p["yaw"].min(), -20.01, f"{mood}/{b}")
                self.assertLessEqual(p["yaw"].max(), 7.01, f"{mood}/{b}")

    def test_the_other_one_does_not_blink(self):
        self.assertEqual(act.perform(dict(mood="hollow"), 300, seed=1)["log"]["blinks"], [])
        self.assertGreater(len(act.perform(dict(mood="uneasy"), 300, seed=1)["log"]["blinks"]), 0)

    def test_fear_trembles_more_than_calm(self):
        j = lambda m: np.abs(np.diff(act.perform(dict(mood=m), 150, seed=2)["perf"]["yaw"], 2)).mean()
        self.assertGreater(j("terror"), 2 * j("calm"))

    def test_fear_opens_the_eyes_and_the_mouth_and_spares_the_brow(self):
        run = lambda m, b="hold": act.perform(dict(mood=m, beats=beats.keys(b, 3)), 90, seed=2)
        lid = {m: float(np.median(run(m)["perf"]["lid"])) for m in act.MOODS}
        self.assertLess(lid["terror"], -0.3)
        self.assertLess(lid["terror"], lid["fear"])
        self.assertLess(lid["fear"], lid["calm"] - 0.2)
        self.assertGreater(run("terror")["ctl"]["open"].min(), 15)
        for m in act.MOODS:
            for b in beats.BEATS:
                c = run(m, b)["ctl"]
                self.assertLessEqual((np.maximum(c["brow"], 0) + np.maximum(-c["stern"], 0)).max(), act.BROW_LIFT + 0.01, f"{m}/{b}")

    def test_a_calm_face_in_a_terror_shot_is_found(self):
        ok = dict(picture=dict(frames=90, frozen=0, unreadable=0, flicker=1), flash=dict(worst_second=0))
        sh = dict(kind="actor", actor=dict(mood="terror", beat="hold"))
        self.assertEqual(measure.verdict(sh, dict(ok, face=dict(eye_open=.32, eye_vs_still=1.02))), ["flat_fear"])
        self.assertEqual(measure.verdict(sh, dict(ok, face=dict(eye_open=.44, eye_vs_still=1.4))), [])


class Framing(unittest.TestCase):
    def test_a_cut_off_head_never_floats(self):
        from types import SimpleNamespace as N
        from engine.shot import Framing as F
        a = np.zeros((700, 735), np.float32)
        a[0:, 100:600] = 1
        for size in stage.SIZES.values():
            f = F(N(a=a, h=700, w=735, face_h=390, eyes=np.array([260., 220.])), face=size, x=.54, y=.41)
            self.assertLess(f.o[1], 0)
            self.assertGreater(f.o[1] + 700 * f.s, H)


class Room(unittest.TestCase):
    def test_flicker_is_never_a_strobe(self):
        for kind in ("bulb", "dying", "candle", "tv", "steady"):
            for seed in range(12):
                f = room.flicker(kind, 300, seed)
                small = [np.full((180, 320, 3), int(np.clip(120 * v, 0, 255)), np.uint8) for v in f]
                self.assertLessEqual(measure.flashes(small, FPS)["worst_second"], 3, f"{kind} {seed}")

    def test_planted_strobe_is_found(self):
        s = [np.full((180, 320, 3), 200 if i // 3 % 2 else 20, np.uint8) for i in range(60)]
        self.assertGreater(measure.flashes(s, FPS)["worst_second"], 3)

    def test_camera_moves_and_limits(self):
        for m in room.MOVES:
            self.assertEqual(room.camera(30, m, 1).shape, (30, 3))
        with self.assertRaises(ValueError):
            room.camera(30, "push", 4)

    def test_near_moves_more_than_far(self):
        d = np.zeros((H, W), np.float32)
        d[H // 2:] = 1
        c = room.Cam(cv2.GaussianBlur(d, (0, 0), 3))
        x = np.repeat(np.repeat(np.arange(W, dtype=np.float32)[None], H, 0)[..., None], 3, 2)
        a, b = c.view(x, tx=0)[0], c.view(x, tx=.03)[0]
        s = np.abs(a - b)[:, W // 2, 0]
        self.assertGreater(s[int(.9 * H)], 1.8 * s[int(.1 * H)])

    def test_lightning_limit(self):
        with self.assertRaises(ValueError):
            safe_bolts([1, 1.2, 1.4, 1.6])

    def test_rain_only_outdoors(self):
        im, w = picture(), np.zeros((H, W), np.float32)
        w[:, W // 2:] = 1
        o = Weather(dict(rain=.8), 1).apply(im, 5, None, w)
        self.assertLess(np.abs(o - im)[:, :W // 2 - 4].max(), 1e-5)
        self.assertGreater(np.abs(o - im)[:, W // 2 + 4:].max(), .02)

    def test_dark_keeps_detail(self):
        g = look.grade(picture() * .12, 0, "night")
        self.assertGreater(np.percentile(g, 95), 12)
        self.assertGreater(g.std(), 2)


class Haunt(unittest.TestCase):
    Q = [[.40, .20], [.60, .26], [.60, .84], [.40, .90]]

    def test_shut_door_is_the_picture(self):
        im = picture()
        d = haunt.Door(dict(quad=self.Q, angle=0), im)
        np.testing.assert_array_equal(d.draw(im, 0), im)
        self.assertLess(np.abs(d.corners(0) - haunt.px(self.Q)).max(), .6)

    def test_hinge_stays_and_free_edge_goes(self):
        for hinge, fixed, free in (("left", (0, 3), (1, 2)), ("right", (1, 2), (0, 3))):
            d = haunt.Door(dict(quad=self.Q, hinge=hinge), picture())
            m = np.abs(d.corners(35) - d.corners(0)).max(1)
            self.assertLess(m[list(fixed)].max(), .6, hinge)
            self.assertGreater(m[list(free)].min(), 4, hinge)

    def test_open_door_shows_the_dark(self):
        im = picture()
        o = haunt.Door(dict(quad=self.Q, angle=80), im).draw(im, 0)
        self.assertLess(o[int(.5 * H), int(.56 * W)].mean(), .08)

    def test_thing_moves_and_fills_its_hole(self):
        im = picture()
        t = haunt.Thing(dict(poly=[[.55, .4], [.65, .4], [.65, .6], [.55, .6]], move=dict(dx=[[0, 0], [1, .3]])), im)
        self.assertLess(np.abs(t.draw(im, 0) - im).mean(), .02)
        self.assertGreater(np.abs(t.draw(im, 1) - im).max(), .08)
        self.assertTrue(np.isfinite(t.draw(im, 1)).all())

    def test_figure_walks_and_never_freezes(self):
        a = np.zeros((300, 100, 4), np.float32)
        cv2.ellipse(a, (50, 150), (30, 145), 0, 0, 360, (.5, .4, .3, 1), -1)
        im = picture()
        for g in ("stand", "walk", "jerk", "sway", "glide"):
            f = haunt.Figure(dict(feet=[.5, .9], tall=.5, gait=g, path=dict(x=[[0, .45], [1, .5]]) if g == "glide" else {}), im, a)
            self.assertGreater(np.abs(f.draw(im, .2) - f.draw(im, .9)).mean(), 1e-5, g)


class Sound(unittest.TestCase):
    def test_buzz_follows_the_lamp(self):
        x = np.abs(mix.lamp_buzz(150, "dying", 9, np.random.default_rng(1))[:, 0])
        e = x[: len(x) // 1600 * 1600].reshape(-1, 1600).mean(1)
        self.assertGreater(np.corrcoef(e, room.flicker("dying", 150, 9)[: len(e)])[0, 1], .6)


class Film(unittest.TestCase):
    def test_end_to_end(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            film = horror.read(small_film(d))
            self.assertEqual(rules.check(film, d)["errors"], [])
            clips, rep = [], []
            for s in film["shots"]:
                f, m = horror.shoot(film, s, d / "none", d / "work")
                clips.append(f), rep.append(m)
            again = horror.shoot(film, film["shots"][0], d / "none", d / "work")[1]
            self.assertTrue(again["reused"])
            out, snd, clear = horror.join(film, clips, [], d / "o.mp4", d / "work")
            r = final.check(film, out, snd, clear, rep)
            self.assertEqual([e for e in r["errors"] if "missing" not in e], [])
            self.assertEqual(r["film"]["fps"], "30/1")
            self.assertEqual(r["status"], "READY-FOR-REVIEW")

    def test_planted_faults_are_found(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            base = json.loads(small_film(d).read_text())
            for change, word in ((lambda f: f["shots"][0].update(set="x"), "unknown set"), (lambda f: f["shots"][0].update(secs=40), "0.8 to 14"), (lambda f: f["sets"]["r"].update(plate="no.png"), "missing picture"),
                                 (lambda f: f["shots"][1].update(id="A1"), "used twice"), (lambda f: f["shots"][1].update(weather=dict(bolts=[.1, .2, .3, .4])), "epilepsy"), (lambda f: f["shots"][0]["sfx"].append(dict(type="scream")), "unknown sound")):
                f = copy.deepcopy(base)
                change(f)
                (d / "film.json").write_text(json.dumps(f))
                self.assertTrue(any(word in e for e in rules.check(horror.read(d / "film.json"), d)["errors"]), word)

    def test_dark_shot_is_repaired(self):
        with tempfile.TemporaryDirectory() as d:
            d = Path(d)
            film = horror.read(small_film(d))
            s = dict(film["shots"][0], light=dict(gain=.12), haunts=[], secs=.8, frames=24)
            m = horror.shoot(film, s, d / "none", d / "work", takes=6)[1]
            self.assertIn("too_dark", m["takes"][0])
            self.assertGreater(len(m["takes"]), 1)

    def test_plan_gives_every_shot_to_one_machine(self):
        r = np.random.default_rng(1)
        film = dict(shots=[dict(id=f"S{i:03d}", kind=str(r.choice(["actor", "room", "card"], p=[.45, .5, .05])), frames=int(r.integers(60, 260))) for i in range(110)])
        p = horror.plan(film, 8)
        ids = [i for q in p for i in q["ids"].split(",")]
        self.assertEqual(sorted(ids), sorted(s["id"] for s in film["shots"]))
        t = [q["minutes"] for q in p]
        self.assertLess(max(t) / min(t), 1.25)

    @unittest.skipUnless((ROOT / "films" / "HF01" / "film.json").exists(), "the private pilot is not on this machine")
    def test_pilot_is_ready_but_for_its_pictures(self):
        film = horror.read(ROOT / "films" / "HF01" / "film.json")
        r = rules.check(film, ROOT / "films" / "HF01")
        self.assertEqual([e for e in r["errors"] if not e.startswith("missing picture")], [])
        self.assertTrue(480 <= r["data"]["seconds"] <= 900)


class Neighbours(unittest.TestCase):
    def test_nothing_old_was_touched(self):
        repo = ROOT.parent
        if subprocess.run(["git", "-C", str(repo), "rev-parse", "origin/main"], capture_output=True).returncode:
            self.skipTest("no origin/main here")
        t = subprocess.run(["git", "-C", str(repo), "diff", "--name-status", "origin/main", "--"], capture_output=True, text=True).stdout.splitlines()
        odd = [x for x in t if x.split("\t")[0] != "A" and x.split("\t")[1] not in ("studio/AGENTS.md",)]
        self.assertEqual(odd, [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
