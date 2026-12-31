"""Written action -> eye, head and brow keys. Times are fractions of the shot. Yaw and gaze_x count towards
the camera. One still allows about 6 degrees towards the camera and 18 away; beyond that the face doubles."""

LIMIT = dict(yaw=(-18, 6), pitch=(-12, 20), gaze_x=(-16, 16), gaze_y=(-14, 10))
BEATS = {
    "hold": {},
    "listen": dict(yaw=[(0, 0), (.25, 0), (.45, -5), (1, -6)], gaze_x=[(0, 0), (.18, 0), (.26, -11), (.6, -11), (.72, -4), (1, -9)], lid=[(0, 0), (.3, -.18), (1, -.14)], pitch=[(0, 0), (.45, -1.5), (1, -1.5)]),
    "look_down": dict(pitch=[(0, 0), (.35, 13), (1, 14)], gaze_y=[(0, 0), (.2, -11), (1, -10)], lid=[(0, 0), (.35, .22), (1, .24)]),
    "look_up": dict(pitch=[(0, 13), (.25, 13), (.6, -4), (1, -5)], gaze_y=[(0, -10), (.2, -10), (.4, 6), (1, 4)], lid=[(0, .2), (.4, -.2), (1, -.22)]),
    "slow_turn": dict(yaw=[(0, 3), (.2, 3), (.85, -15), (1, -15.5)], gaze_x=[(0, 2), (.12, 2), (.3, -13), (.8, -9), (1, -8)], lid=[(0, 0), (.4, -.2), (1, -.25)]),
    "turn_back": dict(yaw=[(0, -15), (.25, -15), (.55, 2), (1, 3)], gaze_x=[(0, -8), (.18, -8), (.35, 8), (1, 3)]),
    "flinch": dict(pitch=[(0, 0), (.40, 0), (.44, -7), (.60, -3), (1, -2)], yaw=[(0, 0), (.40, 0), (.45, -8), (1, -7)], lid=[(0, .26), (.40, .26), (.42, .9), (.47, -.10), (1, -.05)], brow=[(0, 0), (.41, 0), (.46, 5), (1, 3)], open=[(0, -34), (.41, -34), (.47, 14), (1, 0)], shake=[(0, .1), (.42, .1), (.5, 1.2), (1, .7)]),
    "freeze": dict(yaw=[(0, 0), (1, 0)], lid=[(0, -.1), (.3, -.28), (1, -.30)], shake=[(0, .2), (1, .7)], brow=[(0, 0), (.4, 3), (1, 4)]),
    "nod": dict(pitch=[(0, 0), (.3, 8), (.5, -1), (.7, 5), (1, 0)]),
    "shake_head": dict(yaw=[(0, 0), (.25, -9), (.45, 4), (.65, -7), (.85, 1), (1, 0)]),
    "eyes_to_camera": dict(gaze_x=[(0, -9), (.35, -9), (.45, 6), (1, 6)], yaw=[(0, -5), (.4, -5), (.75, 4), (1, 4.5)], lid=[(0, 0), (.5, -.15), (1, -.2)]),
    "realise": dict(gaze_x=[(0, 0), (.3, -4), (.5, 3), (1, 0)], pitch=[(0, 2), (.5, 1), (1, -3)], lid=[(0, .05), (.5, -.1), (.8, -.32), (1, -.34)], brow=[(0, -4), (.5, 1), (.85, 6), (1, 6)], open=[(0, 0), (.55, 0), (.85, 16), (1, 18)], shake=[(0, .1), (.6, .2), (1, .8)]),
    "wrong_smile": dict(smile=[(0, 0), (.35, 0), (.9, .75), (1, .8)], lid=[(0, -.1), (1, -.12)], gaze_x=[(0, 5), (1, 5)]),
}


def keys(name, seconds, scale=1.0):
    if name not in BEATS:
        raise ValueError(f"unknown beat {name}: use {', '.join(BEATS)}")
    out = {}
    for k, v in BEATS[name].items():
        lo, hi = LIMIT.get(k, (-99, 99))
        out[k] = [(a * seconds, min(hi, max(lo, b * scale))) for a, b in v]
    return out
