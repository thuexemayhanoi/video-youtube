// Render profiles (Cine3D V2). A profile decides HOW MUCH work the renderer spends per frame; the look (looks.js) still decides
// how the film looks. HIGH is exactly the v1 renderer (reference). Numbers come from the knob study in docs/V2.md
// (cost = render + read-back on SwiftShader 4 vCPU, quality = SSIM against HIGH on the five bench scenes):
//   GTAO half resolution: photoreal 2.44 -> 1.76 s/frame, SSIM 0.999 · + 8 samples: 1.50 s, SSIM 0.998
//   MSAA 4 -> 0: -9..-18 %, SSIM 0.993..0.999 (aliased outlines on cel)   · SwiftShader has no 2x MSAA (2 == 4)
//   shadow map /2: 0..-9 %, SSIM 0.992..1.0  · depth of field off: -15..-24 %, SSIM 0.95..0.98 (kept: it is part of the looks)
// Chosen: BALANCED keeps every look element and only drops work that does not show (AO resolution/samples, fewer DOF taps);
// FAST is for previews and drafts; CINEMATIC spends more for trailers, posters and thumbnails.
// maxrate (Mbit/s, VBV, bufsize 2x) caps per-frame film grain, which x264 otherwise spends up to 72 Mbit/s on (claymation crf 18):
// at 12-20 Mbit/s the picture under the grain keeps SSIM 0.987-0.989 (grain-filtered compare); YouTube re-encodes the grain anyway.
// Bench clips, cap 16 vs uncapped (gblur 2 SSIM): stylized 0.994, photoreal 0.989, claymation 0.973 -> render_v2 doubles the
// cap for claymation (32 Mbit/s: 0.983).
// HIGH stays uncapped like v1 (0 = no cap); mind the 2 GiB release-asset limit for long HIGH films (the workflow splits bigger files).
export const PROFILES = {
  FAST:      { id: 'FAST',      msaa: 0, shadowScale: .5, dofTaps: .5,  aoScale: .5, aoSamples: 6,  jpeg: 88, crf: 20, maxrate: 10 },
  BALANCED:  { id: 'BALANCED',  msaa: 4, shadowScale: 1,  dofTaps: .75, aoScale: .5, aoSamples: 8,  jpeg: 92, crf: 18, maxrate: 16 },
  HIGH:      { id: 'HIGH',      msaa: 4, shadowScale: 1,  dofTaps: 1,   aoScale: 1,  aoSamples: 12, jpeg: 92, crf: 18, maxrate: 0 },
  CINEMATIC: { id: 'CINEMATIC', msaa: 4, shadowScale: 2,  dofTaps: 1.5, aoScale: 1,  aoSamples: 16, jpeg: 95, crf: 16, maxrate: 40 },
};

// unknown or missing name -> HIGH, so an old caller (tools/render.mjs without ?profile=) renders exactly as before
export const profileOf = name => PROFILES[String(name || '').toUpperCase()] || PROFILES.HIGH;
