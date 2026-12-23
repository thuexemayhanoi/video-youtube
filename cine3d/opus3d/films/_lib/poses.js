// Tư thế + biểu cảm (kế thừa khung Lô 1–2), bổ sung cử chỉ nói và biểu cảm mạnh
import { ADULT_FACES as AF, AP } from '../../engine/kit/adult.js';
import { clamp, lerp } from '../../engine/util.js';
const JOY = { brow: .1, raise: .35, lid: .14, smile: .85, open: .22 };
const SAD = { brow: .55, raise: .35, lid: .38, smile: -.45, open: .04, browL: .2, browR: .2 };
const sm2 = x => x * x * (3 - 2 * x);
const SCARED = { brow: .55, raise: .95, lid: -.08, smile: -.45, open: .5 };
const AMUSED = { brow: .1, raise: .25, lid: .32, smile: .55, open: .04, browL: .2, browR: 0 };
export const FACE = { ...AF, joy: JOY, sad: SAD, neutral: AF.neutral, scared: SCARED, amused: AMUSED, shock: AF.stunned, sleep: { ...AF.neutral, lid: 1 } };

export const addP = (p, l, k = 1) => { const o = { ...p }; for (const [j, v] of Object.entries(l)) o[j] = Array.isArray(v) ? (p[j] || [0, 0, 0]).map((x, i) => x + (v[i] ?? 0) * k) : (p[j] ?? 0) + v * k; return o; };

// tư thế: hàm (t, ctx) → phần pose (cộng lên đứng/đi). ctx: {lt, u, talk}
export const POSES = {
  stand: () => ({}),
  clasp: () => AP.clasp,
  offer: (t) => ({ ...AP.offerR, shR: [.75 + .05 * Math.sin(t * 1.3), -.15, .25] }),
  point: () => ({ shR: [1.35, 0, .25], elR: [.12], wrR: [0, 0, 0], curlR: .7, head: [-.05, 0, 0] }),
  bowl: () => ({ ikL: [.075, -.12, .27], ikR: [-.075, -.12, .27], poleL: [.6, -1, -.2], poleR: [-.6, -1, -.2], curlL: .3, curlR: .3, head: [.12, 0, 0] }),
  basket: () => ({ shL: [.25, 0, .2], elL: [1.2], wrL: [0, .2, 0], curlL: .8 }),
  carry: () => ({ shR: [.05, 0, .12], elR: [.15], curlR: .9, spine: [0, 0, .04] }),
  sweep: (t) => { const s = Math.sin(t * 3.2); return { spine: [.22, .15 * s, 0], ikL: [.12 + .1 * s, -.32, .3], ikR: [-.05 + .1 * s, -.5, .4], curlL: .8, curlR: .8 }; },
  scoop: (t) => { const s = Math.sin(t * 2.2); return { spine: [.55, .1 * s, 0], chest: [.15, 0, 0], ikL: [.15 + .05 * s, -.42, .36], ikR: [-.15 + .05 * s, -.42, .36], head: [-.2, 0, 0] }; },
  dive: () => ({}),
  pour: (t) => ({ spine: [.35, 0, 0], ikL: [.15, -.25, .38], ikR: [-.1, -.3, .38], head: [.15, 0, 0] }),
  runbasket: () => ({ shL: [.25, 0, .2], elL: [1.2], curlL: .8 }),
  cry: (t) => ({ spine: [.18, 0, 0], head: [.38 + .03 * Math.sin(t * 7), 0, 0], ikL: [.055, .2, .17], ikR: [-.055, .2, .17], poleL: [1, -.6, 0], poleR: [-1, -.6, 0], curlL: .5, curlR: .5 }),
  look: () => ({ spine: [.25, 0, 0], head: [.2, 0, 0] }),
  bow: (t, c) => { const k = Math.sin(clamp(c.u * 2.2) * Math.PI) * .9; return { ...AP.clasp, spine: [.45 * k, 0, 0], head: [.2 * k, 0, 0] }; },
  kneel: (t) => ({ rootY: -.42, spine: [.2, 0, 0], ikL: [.12, -.25, .38 + .05 * Math.sin(t * 2)], ikR: [-.12, -.25, .38 + .05 * Math.sin(t * 2 + 1)], head: [.2, 0, 0] }),
  sit: () => ({ rootY: -.44, spine: [.06, 0, 0], ikL: [.1, -.25, .22], ikR: [-.1, -.25, .22] }),
  scatter: (t) => { const s = clamp(Math.sin(t * 2.5)); return { shR: [.5 + .7 * s, 0, .3 + .5 * s], elR: [.6 - .4 * s], curlR: .6 - .5 * s, spine: [.1, 0, 0] }; },
  sort: (t) => ({ rootY: -.42, spine: [.35, 0, 0], ikL: [.12 + .06 * Math.sin(t * 3), -.3, .42], ikR: [-.12 + .06 * Math.sin(t * 3.4 + 1), -.3, .42], head: [.3, 0, 0] }),
  climb: (t) => ({ ikL: [.12, .38, .22], ikR: [-.12, .3 + .04 * Math.sin(t * 2), .22], poleL: [1, 0, -.5], poleR: [-1, 0, -.5], spine: [.08, 0, 0], head: [-.1, 0, 0] }),
  pound: (t) => { const s = Math.max(0, Math.sin(t * 4)); return { spine: [.22 - .08 * s, 0, 0], ikL: [.035, -.14 + .22 * s, .32], ikR: [-.035, -.07 + .22 * s, .32], poleL: [.8, -1, 0], poleR: [-.8, -1, 0], curlL: .95, curlR: .95, head: [.2, 0, 0] }; },
  chop: (t) => { const s = Math.max(0, Math.sin(t * 6)); return { spine: [.25, 0, 0], shR: [.6 + 1.2 * s, 0, .3], elR: [.4 + .6 * s], curlR: .9 }; },
  hang: (t) => ({ ikL: [.2, .38, .3], ikR: [-.2, .38, .3], head: [-.2, 0, 0] }),
  sleeve: () => ({ shR: [1.0, 0, .35], elR: [.3], curlR: .2, shL: [.2, 0, .1] }),
  rest: () => ({ ikL: [.1, .05, .1], ikR: [-.12, .05, .12] }),
  tryshoe: (t) => ({ spine: [.3, 0, 0], head: [.35, 0, 0], ikL: [.12, -.3, .3], ikR: [-.12, -.32, .28], stepR: [.18, .08, .3] }),
  holdshoe: () => ({ shR: [.85, 0, .25], elR: [.9], wrR: [0, -1.2, 0], curlR: .5 }),
  holdbetel: () => ({ shR: [.6, 0, .25], elR: [1.3], wrR: [0, -1.0, 0], curlR: .5, head: [.15, 0, 0] }),
  weave: (t) => ({ rootY: -.42, spine: [.12, 0, 0], ikL: [.25 + .15 * Math.sin(t * 2.4), -.2, .35], ikR: [-.2 + .15 * Math.sin(t * 2.4), -.2, .35] }),
  cook: (t) => ({ rootY: -.42, spine: [.25, 0, 0], ikR: [-.05 + .05 * Math.sin(t * 3), -.22, .4], shL: [.3, 0, .1], elL: [.9] }),
  bag: () => ({ shL: [.15, 0, .2], elL: [.6], curlL: .85, head: [-.35, 0, 0], neck: [-.15, 0, 0] }),
  ksit: () => ({ rootY: -.29, spine: [.05, 0, 0], ikL: [.1, -.25, .22], ikR: [-.1, -.25, .22] }),
  brush: (t) => ({ rootY: -.29, spine: [.22, 0, 0], head: [.3, 0, 0], ikL: [.12, -.3, .3], ikR: [-.08 + .02 * Math.sin(t * 2.3), -.33, .36 + .02 * Math.sin(t * 3.1)], poleR: [-1, -.4, 0], curlR: .85, curlL: .4 }),
  write: (t) => ({ rootY: -.29, spine: [.28, 0, 0], head: [.38, 0, 0], ikL: [.12, -.3, .3], ikR: [-.06 + .05 * Math.sin(t * 4.1), -.35, .38 + .04 * Math.sin(t * 2.7)], poleR: [-1, -.4, 0], curlR: .85, curlL: .4 }),
  sleepdesk: (t) => ({ rootY: -.29, spine: [.62 + .02 * Math.sin(t * 1.6), 0, 0], chest: [.1, 0, 0], head: [.35, 0, .25], ikL: [.12, -.18, .34], ikR: [-.12, -.18, .34], curlL: .5, curlR: .5 }),
  laugh: (t) => ({ spine: [.12 + .06 * Math.sin(t * 11), 0, 0], head: [-.15 + .06 * Math.sin(t * 11), 0, 0], ikL: [.06, -.22, .2], poleL: [1, -.6, 0], shR: [.35, 0, .3], elR: [1.1], curlR: .6 }),
  sneak: (t) => ({ spine: [.32, 0, 0], head: [-.25, 0, 0], ikL: [.12, -.05, .22], ikR: [-.12, -.05, .24], curlL: .5, curlR: .5 }),
  hush: () => ({ ikR: [-.01, .25, .16], poleR: [-1, -.7, 0], curlR: .75, head: [.05, 0, 0] }),
  wobble: (t) => ({ head: [0, .15 * Math.sin(t * 2.2), .3 * Math.sin(t * 3.0)], spine: [0, 0, .07 * Math.sin(t * 3.0)], shL: [1.2 + .3 * Math.sin(t * 3), 0, .9], elL: [.6], shR: [1.2 - .3 * Math.sin(t * 3), 0, .9], elR: [.6], curlL: .2, curlR: .2 }),
  scared: (t) => ({ ikL: [.07, .22 + .01 * Math.sin(t * 23), .19], ikR: [-.07, .22 + .01 * Math.sin(t * 21), .19], poleL: [1, -.5, 0], poleR: [-1, -.5, 0], curlL: .3, curlR: .3, spine: [-.08, 0, 0], head: [-.1, 0, 0] }),
  run: () => ({ shL: [.5, 0, .3], elL: [1.2], shR: [.5, 0, .3], elR: [1.2], curlL: .7, curlR: .7 }),
  satchel: () => ({ shL: [.12, 0, .18], elL: [.5], curlL: .85 }),
  pick: (t, c) => { const k = Math.sin(clamp((c.u - .1) * 1.6) * Math.PI) * .8 + .2; return { spine: [.75 * k, 0, 0], head: [-.2 * k, 0, 0], ikR: [-.08, -.42 - .08 * k, .36], ikL: [.12, -.2, .2], curlR: .6 }; },
  holdBa: () => ({ shR: [.75, 0, .18], elR: [1.35], wrR: [0, -1.1, 0], curlR: .35, head: [.12, 0, 0] }),
  hide: () => ({ ikR: [0, .24, .15], poleR: [-1, -.7, 0], curlR: .6, spine: [.1, .45, 0], head: [.15, .45, 0] }),
  akimbo: () => ({ ikL: [.21, -.36, .02], ikR: [-.21, -.36, .02], poleL: [1, .2, -.6], poleR: [-1, .2, -.6], curlL: .7, curlR: .7, spine: [-.06, 0, 0], head: [-.08, 0, 0] }),
  holdBrush: () => ({ ikL: [.035, -.04, .26], ikR: [-.035, -.02, .27], poleL: [1, -1, 0], poleR: [-1, -1, 0], curlL: .7, curlR: .85 }),
  offerBrush: () => ({ ikL: [.05, -.08, .36], ikR: [-.05, -.06, .37], poleL: [1, -1, 0], poleR: [-1, -1, 0], curlL: .7, curlR: .85, spine: [.12, 0, 0] }),
  offerBetel: (t) => ({ ...AP.offerR, shR: [.75 + .04 * Math.sin(t * 1.3), -.15, .25], spine: [.1, 0, 0] }),
  staff: () => ({ shR: [.18, 0, .14], elR: [.55], wrR: [0, 0, 0], curlR: .95 }),
  staffUp: (t) => ({ shR: [1.7 + .1 * Math.sin(t * 5), 0, .35], elR: [.6], curlR: .95, spine: [-.08, 0, 0] }),
  // ngồi (thầy trên sập, quan trên ghế/sập): cộng lên tư thế ngồi của mô hình seated
  seatRest: () => AP.seatRest,
  teach: (t) => ({ ...AP.seatRest, shR: [.75 + .12 * Math.sin(t * 1.4), -.1, .35], elR: [.8 + .2 * Math.sin(t * 1.1)], wrR: [0, -.6, 0], curlR: .9 }),
  doze: (t) => ({ ...AP.seatRest, spine: [.28, 0, .08], chest: [.08, 0, 0], head: [.5 + .05 * Math.sin(t * 1.3), 0, .2] }),
  stretch: (t) => ({ shL: [2.7, 0, .35], elL: [.3], shR: [2.7, 0, .35], elR: [.3], spine: [-.15, 0, 0], head: [-.3, 0, 0], curlL: .5, curlR: .5 }),
  ruler: (t) => ({ ...AP.seatRest, shR: [1.85 + .12 * Math.sin(t * 4), 0, .4], elR: [.55], curlR: .95, spine: [-.05, 0, 0] }),
  chew: (t) => ({ ...AP.seatRest, head: [.02 * Math.sin(t * 4.5), 0, 0] }),
  pointS: () => ({ ...AP.seatRest, shR: [1.3, 0, .25], elR: [.15], curlR: .7, head: [-.05, 0, 0] }),
  stopS: () => ({ ...AP.seatRest, shR: [1.25, -.3, .3], elR: [1.0], wrR: [-.9, 0, 0], curlR: .05 }),
  laughS: (t) => ({ spine: [-.12 + .05 * Math.sin(t * 10), 0, 0], head: [-.22 + .05 * Math.sin(t * 10), 0, 0], ikL: [.06, -.26, .22], poleL: [1, -.6, 0], shR: [.5, 0, .45], elR: [1.0], curlR: .5 }),
  sew: (t) => ({ rootY: -.44, spine: [.25, 0, 0], head: [.35, 0, 0], ikL: [.06, -.28, .3], ikR: [-.02 + .04 * Math.sin(t * 3), -.24 + .05 * Math.max(0, Math.sin(t * 3)), .32], curlL: .5, curlR: .8 }),
  ride: (t) => ({ rootY: -.48, spine: [.3, 0, 0], head: [-.15, 0, 0], ikL: [.14, -.2, .36], ikR: [-.14, -.2, .36], curlL: .9, curlR: .9 }),
  bigBag: () => ({ spine: [.35, 0, 0], head: [-.2, 0, 0], shL: [1.8, 0, .4], elL: [1.6], shR: [1.8, 0, .4], elR: [1.6], curlL: .9, curlR: .9 }),
  ksitA: () => ({ rootY: -.44, spine: [.06, 0, 0], ikL: [.1, -.25, .22], ikR: [-.1, -.25, .22] }),
  axeUp: (t) => ({ shL: [2.5, 0, .2], elL: [.5], shR: [2.5, 0, .2], elR: [.5], curlL: .9, curlR: .9, spine: [-.12, 0, 0], head: [-.05, 0, 0] }),
  axeRest: () => ({ shR: [.4, 0, .35], elR: [2.0], wrR: [0, 0, 0], curlR: .9 }),
  fight: (t) => { const s = Math.sin(t * 4.5); return { shR: [1.6 + 1.0 * s, 0, .35], elR: [.4 + .3 * s], curlR: .9, shL: [.8, 0, .4], elL: [1.0], spine: [.1 * s, .25 * s, 0], stepR: [.15, 0, .25] }; },
  strike: (t, c) => { const k = sm2(clamp((c.u - .2) / .25)); return { shR: [2.6 - 2.2 * k, 0, .25], elR: [.4], shL: [2.6 - 2.2 * k, 0, .25], elL: [.4], curlL: .9, curlR: .9, spine: [-.15 + .55 * k, 0, 0], head: [.1 * k, 0, 0] }; },
  aim: (t) => ({ shL: [1.5, .35, .1], elL: [.05], wrL: [0, 0, 0], curlL: .9, shR: [1.45, -.5, .2], elR: [2.3], curlR: .7, head: [-.12, .35, 0], spine: [-.05, .3, 0] }),
  carryWood: () => ({ shR: [.35, 0, .4], elR: [2.1], curlR: .9 }),
  carryHead: () => ({ shR: [.25, 0, .3], elR: [.3], curlR: .9 }),
  play: (t) => ({ rootY: -.44, spine: [.12, 0, 0], head: [.25, .15, 0], shL: [.9, .4, .3], elL: [1.3], curlL: .6, shR: [.5, -.2, .2], elR: [1.5 + .15 * Math.sin(t * 9)], wrR: [0, 0, .2 * Math.sin(t * 9)], curlR: .4 }),
  danRest: () => ({ rootY: -.44, spine: [.06, 0, 0], shL: [.6, .3, .2], elL: [1.2], curlL: .5, ikR: [-.1, -.25, .22] }),
  offerDan: () => ({ ikL: [.06, -.06, .36], ikR: [-.06, -.04, .37], poleL: [1, -1, 0], poleR: [-1, -1, 0], curlL: .7, curlR: .7, spine: [.1, 0, 0] }),
  offerPot: () => ({ ikL: [.07, -.12, .34], ikR: [-.07, -.12, .34], poleL: [1, -1, 0], poleR: [-1, -1, 0], curlL: .6, curlR: .6, spine: [.08, 0, 0] }),
  rope: (t) => ({ ikL: [.05, .02, .26], ikR: [-.05, .06, .27], poleL: [1, -.6, 0], poleR: [-1, -.6, 0], curlL: .9, curlR: .9, head: [.1, 0, 0] }),
  pointUp: () => ({ shR: [1.9, 0, .3], elR: [.1], curlR: .7, head: [-.1, 0, 0] }),
  push: (t) => ({ spine: [.45, 0, 0], ikL: [.12, .0, .42 + .04 * Math.sin(t * 3)], ikR: [-.12, .0, .42 + .04 * Math.sin(t * 3)], curlL: .2, curlR: .2, stepR: [.25, 0, .4] }),
  grab: (t, c) => { const k = Math.sin(clamp((c.u - .2) * 2) * Math.PI); return { spine: [.45 * k, 0, 0], ikL: [.15, -.3 - .1 * k, .4], ikR: [-.15, -.3 - .1 * k, .4], head: [.25, 0, 0] }; },
};
// tay cầm gì theo tư thế: [đạo cụ, tay, offset]
export const HOLD = {
  axeUp: ['axe', 'R', { p: [0, -.03, .02], r: [0, 0, 0] }], axeRest: ['axe', 'R', { p: [0, -.03, .02], r: [-.3, 0, 0] }], fight: ['axe', 'R', { p: [0, -.03, .02] }], strike: ['axe', 'R', { p: [0, -.03, .02] }], chop: ['axe', 'R', { p: [0, -.03, .02], r: [Math.PI / 2, 0, 0] }],
  aim: ['bow', 'L', { p: [0, -.02, .03], r: [0, Math.PI / 2, 0] }], carryWood: ['wood', 'R', { p: [0, .02, .02], r: [0, Math.PI / 2, 0] }], carryHead: ['snakeHead', 'R', { p: [0, -.22, .05] }],
  offerDan: ['dan', 'R', { p: [0, -.05, .06], r: [0, 0, 1.4] }], offerPot: ['pot', 'R', { p: [.06, -.06, .06] }],
  brush: ['brush', 'R', { p: [0, -.03, .02], r: [.4, 0, 0] }], write: ['brush', 'R', { p: [0, -.03, .02], r: [.4, 0, 0] }], holdBrush: ['brush', 'R', { p: [0, -.02, .03], r: [1.2, 0, 0] }], offerBrush: ['brush', 'R', { p: [0, -.02, .03], r: [1.4, 0, 0] }],
  ruler: ['ruler', 'R', { p: [0, -.02, .02], r: [-.3, 0, 0] }], teach: ['ruler', 'R', { p: [0, -.02, .02], r: [-.3, 0, 0] }],
  staff: ['staff', 'R', { p: [0, -.03, .02] }], staffUp: ['staff', 'R', { p: [0, -.03, .02] }], satchel: ['bag', 'L', { p: [0, -.16, .03], s: .7 }], holdBa: ['ba', 'R', { p: [0, -.02, .05] }],
  basket: ['basket', 'L', { p: [0, -.22, .05] }], runbasket: ['basket', 'L', { p: [0, -.22, .05] }],
  carry: ['bucket', 'R', { p: [0, -.2, .03] }],  holdshoe: ['shoe', 'R', { p: [0, -.06, .06], r: [-1.5, 0, 0] }],
  tryshoe: null, offerBetel: ['tray', 'R', { p: [0, -.04, .08], r: [Math.PI / 2, 0, 0] }], holdbetel: ['tray', 'R', { p: [0, -.04, .06], r: [Math.PI / 2, 0, 0] }],
  bag: ['bag', 'L', { p: [0, -.2, .04] }],
};

Object.assign(FACE, {
  vui: { brow: .05, raise: .3, lid: .1, smile: .85, open: .1 }, cuoi: { brow: .1, raise: .45, lid: .42, smile: 1, open: .4 }, buon: { brow: .75, raise: .3, lid: .34, smile: -.55, open: .02 },
  khoc: { brow: .95, raise: .45, lid: .62, smile: -.8, open: .22 }, gian: { brow: -.95, raise: -.35, lid: .22, smile: -.7, open: .12 }, so: { brow: .7, raise: .95, lid: -.15, smile: -.5, open: .4 },
  ngac: { brow: .25, raise: 1.1, lid: -.15, smile: -.05, open: .5 }, hien: { brow: .12, raise: .15, lid: .2, smile: .4, open: 0 }, ranh: { brow: -.35, raise: .1, lid: .28, smile: .7, open: 0, browL: .5, browR: -.2 },
  to: { brow: .15, raise: .6, lid: .02, smile: .2, open: .12 }, nghi: { brow: -.2, raise: .2, lid: .3, smile: -.15, open: 0, browL: .45 }, lo: { brow: .8, raise: .45, lid: .15, smile: -.35, open: .06 },
  ngu: { ...AF.neutral, lid: 1, smile: .15 }, doc: { brow: -.7, raise: .05, lid: .3, smile: .55, open: 0, browR: .3 }, nghiem: { brow: -.35, raise: -.05, lid: .22, smile: -.15, open: 0 }, thuong: { brow: 0, raise: .05, lid: .16, smile: .15, open: 0 },
});
const sn = Math.sin;
// cử chỉ khi nói (không có tư thế riêng): e = độ mở miệng 0..1
export const TALK = [
  (t, e) => ({ shR: [.55 + .1 * sn(t * 2.1), -.05, .22], elR: [1.05 + .28 * sn(t * 2.6)], wrR: [-.1, -1.0, .1], curlR: .15, shL: [.12, 0, .12], elL: [.5] }),
  (t, e) => ({ shR: [.6 + .12 * sn(t * 1.9), .1, .28], elR: [1.1 + .2 * sn(t * 2.3)], wrR: [-.1, -.9, 0], curlR: .15, shL: [.6 + .12 * sn(t * 1.9 + .6), .1, .28], elL: [1.1 + .2 * sn(t * 2.3 + .5)], wrL: [-.1, -.9, 0], curlL: .15 }),
  (t, e) => ({ shR: [.8 + .1 * sn(t * 3), 0, .12], elR: [1.35 + .18 * sn(t * 3.2)], wrR: [.1, 0, 0], curlR: .75, shL: [.1, 0, .12], elL: [.4] }),
  (t, e) => ({ ikR: [-.02, .06 + .015 * sn(t * 2), .17], poleR: [-1, -.5, 0], curlR: .2, shL: [.2, 0, .14], elL: [.6 + .1 * sn(t * 2)] }),
  (t, e) => ({ shL: [.62 + .1 * sn(t * 2.2), -.02, .22], elL: [1.0 + .25 * sn(t * 2.5)], wrL: [-.1, -1.0, .1], curlL: .15, shR: [.1, 0, .12], elR: [.5] }),
];
Object.assign(POSES, {
  chaptay: () => AP.clasp, voi: (t) => ({ shR: [2.5, 0, .35 + .25 * sn(t * 6)], elR: [.35], curlR: .1 }), omnguc: (t) => ({ ikR: [-.03, .05, .17], ikL: [.05, .02, .18], poleR: [-1, -.6, 0], poleL: [1, -.6, 0], curlL: .3, curlR: .3, spine: [.12, 0, 0], head: [.12, 0, 0] }),
  chongnanh: (t) => ({ ikL: [.21, -.2, .07], ikR: [-.21, -.2, .07], poleL: [1, 0, -.4], poleR: [-1, 0, -.4], curlL: .8, curlR: .8, spine: [-.05, 0, 0], head: [-.06, 0, 0] }), giotay: (t) => ({ shR: [2.75, 0, .2], elR: [.2], curlR: .85, spine: [-.08, 0, 0], head: [-.08, 0, 0] }),
  haitay: (t) => ({ shR: [2.5 + .1 * sn(t * 5), 0, .35], elR: [.3], shL: [2.5 + .1 * sn(t * 5 + 1), 0, .35], elL: [.3], curlL: .1, curlR: .1, head: [-.12, 0, 0] }), gai: (t) => ({ ikR: [-.09, .3, .06 + .01 * sn(t * 14)], poleR: [-1, .2, 0], curlR: .5, head: [.1, 0, .12] }),
  omdau: (t) => ({ ikL: [.12, .32, .07], ikR: [-.12, .32, .07], poleL: [1, .1, 0], poleR: [-1, .1, 0], head: [.25 + .04 * sn(t * 5), .06 * sn(t * 3), 0], spine: [.15, 0, 0], curlL: .4, curlR: .4 }), quyviet: (t, c) => { const k = .5 + .5 * sn((c.lt ?? t) * 1.6 - 1.2); return { rootY: -.44, spine: [.2 + .75 * k, 0, 0], head: [.2, 0, 0], ikL: [.1, -.25, .34], ikR: [-.1, -.25, .34] }; },
  cuoi: (t) => ({ spine: [-.1 + .05 * sn(t * 9), 0, 0], head: [-.16 + .05 * sn(t * 9), 0, 0], ikL: [.06, -.2, .2], poleL: [1, -.6, 0], shR: [.45, 0, .4], elR: [1.1], curlR: .5 }), khoc: (t) => ({ spine: [.2 + .02 * sn(t * 8), 0, 0], head: [.34 + .03 * sn(t * 7), 0, 0], ikL: [.055, .2, .17], ikR: [-.055, .2, .17], poleL: [1, -.6, 0], poleR: [-1, -.6, 0], curlL: .5, curlR: .5 }),
  run: (t) => ({ spine: [.14 + .015 * sn(t * 22), 0, .012 * sn(t * 26)], head: [.06, .03 * sn(t * 24), 0], ikL: [.07, .04, .2], ikR: [-.07, .04, .2], poleL: [1, -.7, 0], poleR: [-1, -.7, 0], curlL: .7, curlR: .7 }), chay: () => ({}), chi: (t) => ({ shR: [1.45, .15, .1], elR: [.1], curlR: .55, wrR: [0, 0, 0] }), chitroi: () => ({ shR: [2.3, 0, .15], elR: [.1], curlR: .55, head: [-.32, 0, 0] }),
  cui: () => ({ spine: [.75, 0, 0], head: [.1, 0, 0], ikL: [.12, -.3, .42], ikR: [-.12, -.34, .42] }), vac: () => ({ shR: [2.4, 0, .3], elR: [2.0], curlR: .9, spine: [.12, 0, -.05] }), dua: () => ({ ikL: [.07, -.08, .36], ikR: [-.07, -.08, .36], poleL: [1, -1, 0], poleR: [-1, -1, 0], curlL: .35, curlR: .35, spine: [.1, 0, 0], head: [.08, 0, 0] }),
  be: () => ({ ikL: [.09, -.14, .26], ikR: [-.09, -.14, .26], poleL: [1, -1, 0], poleR: [-1, -1, 0], curlL: .4, curlR: .4 }), nghi: (t) => ({ ikR: [-.015, .17, .17], poleR: [-1, -.8, 0], curlR: .7, ikL: [-.02, -.1, .2], poleL: [1, -.6, 0], curlL: .6, head: [.1, .06 * sn(t * .7), .05] }), danh: (t) => { const s = Math.max(0, sn(t * 5)); return { shR: [2.6 - 1.9 * s, 0, .2], elR: [.5], curlR: .95, spine: [-.05 + .35 * s, 0, 0] }; },
  cay: (t) => ({ spine: [.35, .06 * sn(t * 2), 0], ikL: [.13, -.22, .4], ikR: [-.13, -.22, .4], curlL: .9, curlR: .9, head: [-.05, 0, 0] }), cuoc: (t) => { const s = .5 + .5 * sn(t * 3); return { shR: [2.3 - 1.5 * s, .1, .1], shL: [2.0 - 1.3 * s, .25, 0], elR: [.5], elL: [.7], curlR: .95, curlL: .95, spine: [-.05 + .5 * s, 0, 0] }; }, giat: (t) => ({ rootY: -.42, spine: [.4 + .06 * sn(t * 5), 0, 0], ikL: [.1, -.3, .4 + .05 * sn(t * 5)], ikR: [-.1, -.3, .4 - .05 * sn(t * 5)], head: [.15, 0, 0] }),
  quat: (t) => ({ ikR: [-.1 + .07 * sn(t * 5), .05, .28], poleR: [-1, -.6, 0], curlR: .8 }), bat: (t) => ({ ikL: [.06, .04, .22], ikR: [-.05, .08 + .05 * Math.max(0, sn(t * 4)), .2], poleL: [1, -.8, 0], poleR: [-1, -.7, 0], curlL: .4, curlR: .7, head: [.12, 0, 0] }), doc: () => ({ ikL: [.1, .0, .27], ikR: [-.1, .0, .27], poleL: [1, -1, 0], poleR: [-1, -1, 0], curlL: .6, curlR: .6, head: [.28, 0, 0] }), mua: (t) => ({ shR: [1.6 + .7 * sn(t * 2), 0, .5], elR: [.5 + .3 * sn(t * 2 + 1)], shL: [1.6 - .7 * sn(t * 2), 0, .5], elL: [.5 - .3 * sn(t * 2 + 1)], curlL: .1, curlR: .1, spine: [0, .2 * sn(t), .06 * sn(t * 2)], wrR: [.4 * sn(t * 3), 0, 0], wrL: [-.4 * sn(t * 3), 0, 0] }),
  cheo: (t) => { const s = sn(t * 1.9); return { spine: [.15 + .2 * s, 0, 0], ikL: [.1, -.05 - .06 * s, .3 + .1 * s], ikR: [-.08, .02 - .06 * s, .3 + .1 * s], curlL: .95, curlR: .95 }; }, trongdanh: (t) => ({ shR: [1.0 + .5 * sn(t * 7), 0, .15], elR: [1.0], shL: [1.0 - .5 * sn(t * 7), 0, .15], elL: [1.0], curlL: .9, curlR: .9 }), ghe: () => ({ shR: [1.2, 0, .6], elR: [1.5], spine: [.12, 0, .1], head: [.05, 0, .12] }),
});
