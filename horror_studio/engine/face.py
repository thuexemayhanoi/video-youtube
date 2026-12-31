"""Neural face: one still portrait in, an acting face out.

Runs the LivePortrait networks (MIT, see liveportrait/LICENSE) on a plain CPU.
The InsightFace detector the original ships with is non-commercial, so it is
not used: the face is found with LivePortrait's own landmark network instead.
"""

import math
from pathlib import Path

import cv2
import numpy as np
import torch
import torch.nn.functional as F

from .liveportrait.appearance_feature_extractor import AppearanceFeatureExtractor
from .liveportrait.motion_extractor import MotionExtractor
from .liveportrait.spade_generator import SPADEDecoder
from .liveportrait.stitching_retargeting_network import StitchingRetargetingNetwork
from .liveportrait.warping_network import WarpingNetwork

SIZE = 512
KP = 21
STARE = 0.58  # height over width of an eye that stares in terror


class _Flat3d(torch.nn.Module):
    """A 3-D convolution carried out as a 2-D one over stacked depth slices. Same
    numbers; but the matrix unit of the CPU only has a fast path for 2-D."""

    def __init__(self, c):
        super().__init__()
        o, i, k, h, w = c.weight.shape
        self.k, self.p = k, c.padding[0]
        self.c = torch.nn.Conv2d(i * k, o, (h, w), padding=c.padding[1:])
        self.c.weight = torch.nn.Parameter(c.weight.detach().reshape(o, i * k, h, w).clone(), False)
        self.c.bias = torch.nn.Parameter(c.bias.detach().clone(), False)

    def forward(self, x):
        b, c, d, h, w = x.shape
        x = F.pad(x, (0, 0, 0, 0, self.p, self.p))
        y = torch.stack([x[:, :, i:i + d] for i in range(self.k)], 2).permute(0, 3, 1, 2, 4, 5).reshape(b * d, c * self.k, h, w)
        y = self.c(y)
        return y.reshape(b, d, -1, y.shape[-2], y.shape[-1]).transpose(1, 2)


def _flatten3d(m):
    for n, c in m.named_children():
        if isinstance(c, torch.nn.Conv3d) and c.kernel_size[0] > 1 and tuple(c.stride) == (1, 1, 1):
            setattr(m, n, _Flat3d(c))
        else:
            _flatten3d(c)


class _Field(torch.nn.Module):
    def __init__(self, d):
        super().__init__()
        self.d = d

    def forward(self, x):
        p = self.d.hourglass(x)
        b, _, d, h, w = p.shape
        return self.d.mask(p).softmax(1), self.d.occlusion(p.reshape(b, -1, h, w)).sigmoid()


class _Paint(torch.nn.Module):
    def __init__(self, W, G):
        super().__init__()
        self.W, self.G = W, G

    def forward(self, x, o):
        return self.G(feature=self.W.fourth(self.W.third(x)) * o)


def _strip(sd):
    return {k.replace("module.", ""): v for k, v in sd.items()}


def _degrees(x):
    if x.ndim > 1 and x.shape[1] == 66:
        return (x.softmax(1) * torch.arange(66.0)).sum(1, keepdim=True) * 3 - 97.5
    return x


def rotation(pitch, yaw, roll):
    """Batched, degrees in, transposed matrix out (LivePortrait convention)."""
    x, y, z = (torch.as_tensor(a, dtype=torch.float32).reshape(-1) * math.pi / 180 for a in (pitch, yaw, roll))
    o, i = torch.zeros_like(x), torch.ones_like(x)
    m = lambda *v: torch.stack(v, 1).reshape(-1, 3, 3)
    rx = m(i, o, o, o, x.cos(), -x.sin(), o, x.sin(), x.cos())
    ry = m(y.cos(), o, y.sin(), o, i, o, -y.sin(), o, y.cos())
    rz = m(z.cos(), -z.sin(), o, z.sin(), z.cos(), o, o, o, i)
    return (rz @ ry @ rx).transpose(1, 2)


class Networks:
    def __init__(self, models, bf16=None):
        root = Path(models) / "lp" / "liveportrait"
        load = lambda n: _strip(torch.load(root / "base_models" / f"{n}.pth", map_location="cpu", weights_only=True))
        self.F = AppearanceFeatureExtractor(image_channel=3, block_expansion=64, num_down_blocks=2, max_features=512,
                                            reshape_channel=32, reshape_depth=16, num_resblocks=6)
        self.M = MotionExtractor(num_kp=KP, backbone="convnextv2_tiny")
        self.W = WarpingNetwork(num_kp=KP, block_expansion=64, max_features=512, num_down_blocks=2, reshape_channel=32,
                                estimate_occlusion_map=True, dense_motion_params=dict(
                                    block_expansion=32, max_features=1024, num_blocks=5, reshape_depth=16, compress=4))
        self.G = SPADEDecoder(upscale=2, block_expansion=64, max_features=512, num_down_blocks=2)
        for net, name in ((self.F, "appearance_feature_extractor"), (self.M, "motion_extractor"),
                          (self.W, "warping_module"), (self.G, "spade_generator")):
            net.load_state_dict(load(name))
            net.eval()
        sd = torch.load(root / "retargeting_models" / "stitching_retargeting_module.pth", map_location="cpu", weights_only=True)
        self.S = {}
        for key, name, size, hidden, out in (("stitch", "retarget_shoulder", 126, [128, 128, 64], 65),
                                             ("lip", "retarget_mouth", 65, [128, 128, 64], 63),
                                             ("eye", "retarget_eye", 66, [256, 256, 128, 128, 64], 63)):
            net = StitchingRetargetingNetwork(size, hidden, out)
            net.load_state_dict(_strip(sd[name]))
            self.S[key] = net.eval()
        info = Path("/proc/cpuinfo").read_text() if Path("/proc/cpuinfo").exists() else ""
        self.bf16 = ("amx_bf16" in info or "avx512_bf16" in info) if bf16 is None else bf16
        self._compile()
        import onnxruntime as ort

        o = ort.SessionOptions()
        o.log_severity_level = 3
        self.lm = ort.InferenceSession(str(root / "landmark.onnx"), o, providers=["CPUExecutionProvider"])

    @torch.inference_mode()
    def kp(self, rgb256):
        x = torch.from_numpy(rgb256.astype(np.float32) / 255).permute(2, 0, 1)[None]
        k = self.M(x)
        return dict(pitch=_degrees(k["pitch"]), yaw=_degrees(k["yaw"]), roll=_degrees(k["roll"]), t=k["t"],
                    scale=k["scale"], exp=k["exp"].reshape(1, KP, 3), kp=k["kp"].reshape(1, KP, 3))

    def _compile(self):
        """Hand the two heavy halves to OpenVINO (Apache-2.0); 4x faster here."""
        import sys

        sys.modules.setdefault("openvino_telemetry", None)  # the converter would report its use over the internet
        import openvino as ov
        from torch.nn.utils import remove_spectral_norm

        for m in list(self.G.modules()):
            if hasattr(m, "weight_orig"):
                remove_spectral_norm(m)
        for q in (*self.W.parameters(), *self.G.parameters()):
            q.requires_grad_(False)
        _flatten3d(self.W.dense_motion_network)
        z = torch.zeros
        core = ov.Core()
        cfg = {"INFERENCE_PRECISION_HINT": "bf16" if self.bf16 else "f32", "PERFORMANCE_HINT": "LATENCY"}
        dev = "GPU" if "GPU" in core.available_devices else "CPU"
        make = lambda m, *x: core.compile_model(ov.convert_model(torch.export.export(m.eval(), x)), dev, cfg)
        self.field = make(_Field(self.W.dense_motion_network), z(1, 110, 16, 64, 64))
        self.paint = make(_Paint(self.W, self.G), z(1, 512, 64, 64), z(1, 1, 64, 64))
        self.device = f"{dev}/{cfg['INFERENCE_PRECISION_HINT']}"

    @torch.inference_mode()
    def moves(self, feature, xs, xd):
        """Where every place of the volume would come from, point by point."""
        return self.W.dense_motion_network.create_sparse_motions(self._small(feature), xd, xs)

    def _small(self, feature):
        d = self.W.dense_motion_network
        return F.relu(d.norm(d.compress(feature)))

    @torch.inference_mode()
    def blend(self, feature, xs, xd, move):
        """Which point each place listens to, and what is hidden: the slower half."""
        d = self.W.dense_motion_network
        bent = d.create_deformed_feature(self._small(feature), move)
        heat = d.create_heatmap_representations(bent, xd, xs)
        x = torch.cat([heat, bent], 2).reshape(1, 110, 16, 64, 64)
        return [torch.from_numpy(q.copy()) for q in self.field([x.contiguous().numpy()]).to_tuple()]

    @torch.inference_mode()
    def decode(self, feature, move, mask, occ):
        """One frame, 512 x 512."""
        grid = (move.permute(0, 1, 5, 2, 3, 4) * mask[:, :, None]).sum(1).permute(0, 2, 3, 4, 1)
        w = F.grid_sample(feature, grid, align_corners=False).reshape(1, 512, 64, 64)
        y = self.paint([w.contiguous().numpy(), occ.numpy()])[0]
        return y[0].transpose(1, 2, 0).clip(0, 1), occ[0, 0].numpy()

    def landmarks(self, rgb, box, rounds=4):
        """203 points. `box` = rough (cx, cy, half) of the head, refined by itself."""
        m = np.array([[224 / (2 * box[2]), 0, 112 - box[0] * 224 / (2 * box[2])],
                      [0, 224 / (2 * box[2]), 112 - box[1] * 224 / (2 * box[2])]])
        for _ in range(rounds):
            crop = cv2.warpAffine(rgb, m, (224, 224), flags=cv2.INTER_LINEAR)
            out = self.lm.run(None, {"input": (crop.astype(np.float32) / 255).transpose(2, 0, 1)[None]})
            p = out[2].reshape(-1, 2) * 224
            inv = cv2.invertAffineTransform(m)
            pts = p @ inv[:, :2].T + inv[:, 2]
            m = crop_matrix(pts, 224, 1.5, -0.1)
        return pts


def crop_matrix(pts, size, scale, vy):
    """Square crop levelled on the eyes-to-mouth line, image -> crop."""
    eyes = (pts[[0, 6, 12, 18]].mean(0) + pts[[24, 30, 36, 42]].mean(0)) / 2
    uy = (pts[48] + pts[66]) / 2 - eyes
    uy = uy / max(np.linalg.norm(uy), 1e-6)
    ux = np.array([uy[1], -uy[0]])
    r = np.stack([ux, uy])
    q = (pts - pts.mean(0)) @ r.T
    side = float((q.max(0) - q.min(0)).max()) * scale
    c = pts.mean(0) + ((q.max(0) + q.min(0)) / 2) @ r + uy * vy * side
    s = size / side
    return np.hstack([s * r, (size / 2 - s * r @ c)[:, None]])


# Which implicit points carry which part of the face (LivePortrait's own editor).
def shape(c):
    """Acting controls -> expression offsets (n, 21, 3). Every value is a track."""
    n = len(next(iter(c.values())))
    d = np.zeros((n, KP, 3), np.float32)
    g = lambda k: np.asarray(c.get(k, 0.0), np.float32) * np.ones(n, np.float32)

    def add(p, a, v):
        d[:, p, a] += v

    aa, ee, oo = g("open"), g("wide"), g("round")
    add(19, 1, aa * 0.001), add(19, 2, aa * 0.0001), add(17, 1, aa * -0.0001)
    add(20, 2, ee * -0.001), add(20, 1, ee * -0.001), add(14, 1, ee * -0.001)
    add(14, 1, oo * 0.001), add(3, 1, oo * -0.0005), add(7, 1, oo * -0.0005), add(17, 2, oo * -0.0005)
    pout = g("pout")
    add(19, 0, pout * 0.001)
    b = g("blink")
    for p, k in ((11, -0.001), (13, 0.0003), (15, -0.001), (16, 0.0003)):
        add(p, 1, b * k)
    gx, gy = g("gaze_x"), g("gaze_y")
    add(11, 0, np.where(gx > 0, gx * 0.0007, gx * 0.001)), add(15, 0, np.where(gx > 0, gx * 0.001, gx * 0.0007))
    add(11, 1, gy * -0.001), add(15, 1, gy * -0.001)
    lid = -gy / 2
    for p, k in ((11, -0.001), (13, 0.0003), (15, -0.001), (16, 0.0003)):
        add(p, 1, lid * k)
    br = g("brow")
    up, dn = np.maximum(br, 0), np.minimum(br, 0)
    add(1, 1, up * 0.001 + dn * 0.0003), add(2, 1, up * -0.001 + dn * -0.0003)
    add(1, 0, dn * -0.001), add(2, 0, dn * 0.001)
    low = g("stern")  # the whole brow pressed down over the eyes
    add(1, 1, low * -0.001), add(2, 1, low * 0.001)
    sm = g("smile")
    for p, a, k in ((20, 1, -0.01), (14, 1, -0.02), (17, 1, 0.0065), (17, 2, 0.003), (13, 1, -0.00275),
                    (16, 1, -0.00275), (3, 1, -0.0035), (7, 1, -0.0035)):
        add(p, a, sm * k)
    return d


class Portrait:
    """A still image prepared once; `render` then plays any performance on it."""

    def __init__(self, nets, rgb, box):
        self.n, self.rgb = nets, rgb
        self.pts = nets.landmarks(rgb, box)
        self.M = crop_matrix(self.pts, SIZE, 2.3, -0.125)
        self.inv = cv2.invertAffineTransform(self.M)
        self.zoom = 1 / np.linalg.norm(self.M[0, :2])  # crop pixel size in plate pixels
        crop = cv2.warpAffine(rgb, self.M, (SIZE, SIZE), flags=cv2.INTER_AREA if self.zoom > 1 else cv2.INTER_CUBIC,
                              borderMode=cv2.BORDER_REPLICATE)
        self.crop = crop
        x = cv2.resize(crop, (256, 256), interpolation=cv2.INTER_AREA)
        self.src = nets.kp(x)
        with torch.inference_mode():
            self.feature = nets.F(torch.from_numpy(x.astype(np.float32) / 255).permute(2, 0, 1)[None])
        s = self.src
        self.R = rotation(s["pitch"], s["yaw"], s["roll"])
        self.xs = s["scale"][..., None] * (s["kp"] @ self.R + s["exp"])
        self.xs[:, :, :2] += s["t"][:, None, :2]
        lm = self.pts @ self.M[:, :2].T + self.M[:, 2]
        d = lambda a, b: np.linalg.norm(lm[a] - lm[b])
        self.eye_ratio = np.array([d(6, 18) / d(0, 12), d(30, 42) / d(24, 36)], np.float32)
        self.lip_ratio = np.float32(d(90, 102) / d(48, 66))
        self.lm = lm

    @torch.inference_mode()
    def points(self, perf):
        """perf: exp (n,21,3) extra, pitch/yaw/roll degrees extra, tx/ty, scale, eye/lip optional targets."""
        n = len(perf["exp"])
        t = lambda k, z=0.0: torch.as_tensor(np.broadcast_to(np.asarray(perf.get(k, z), np.float32), (n,)).copy())
        s = self.src
        R = rotation(s["pitch"] + t("pitch"), s["yaw"] + t("yaw"), s["roll"] + t("roll"))
        exp = s["exp"] + torch.as_tensor(np.asarray(perf["exp"], np.float32))
        xd = (s["scale"] * t("scale", 1.0)[:, None])[..., None] * (s["kp"] @ R + exp)
        xd[:, :, 0] += s["t"][:, 0:1] + t("tx")[:, None]
        xd[:, :, 1] += s["t"][:, 1:2] + t("ty")[:, None]
        xs = self.xs.expand(n, -1, -1)
        if "lid" in perf:  # 0 = as in the still, 1 = shut, -0.4 = staring, whatever eyes the still has
            lid = t("lid")
            tgt = torch.as_tensor(self.eye_ratio)[None] * 1.0
            wide = tgt.mean() + (-lid).clamp(min=0) / 0.4 * (max(STARE, float(tgt.mean()) + 0.06) - tgt.mean())
            cond = torch.cat([tgt.expand(n, 2), torch.where(lid > 0, tgt.mean() * (1 - lid), wide)[:, None]], 1)
            base = torch.cat([tgt.expand(n, 2), tgt.mean().expand(n, 1)], 1)
            eye = lambda c: self.n.S["eye"](torch.cat([xs.reshape(n, -1), c], 1)).reshape(n, KP, 3)
            xd = xd + eye(cond) - eye(base)
        out = self.n.S["stitch"](torch.cat([xs.reshape(n, -1), xd.reshape(n, -1)], 1))
        zero = self.n.S["stitch"](torch.cat([xs.reshape(n, -1), xs.reshape(n, -1)], 1))
        out = out - zero
        xd = xd + out[:, :63].reshape(n, KP, 3)
        xd[:, :, :2] += out[:, 63:65][:, None]
        return xd

    def render(self, perf, every=2):
        """The points move anew in every frame. Which point rules which place changes
        slowly: it is asked for in every second frame and blended in between."""
        xd = self.points(perf).split(1)
        n, ask = len(xd), {}
        at = sorted({*range(0, n, every), n - 1})
        move = lambda i: self.n.moves(self.feature, self.xs, xd[i])

        def rule(i):
            if i not in ask:
                ask[i] = self.n.blend(self.feature, self.xs, xd[i], move(i))
            return ask[i]

        for i in range(n):
            a = max(k for k in at if k <= i)
            b = min(k for k in at if k >= i)
            for k in [k for k in ask if k < a]:
                del ask[k]
            u = (i - a) / max(1, b - a)
            mask, occ = rule(i) if a == b else [p * (1 - u) + q * u for p, q in zip(rule(a), rule(b))]
            yield self.n.decode(self.feature, move(i), mask, occ)
