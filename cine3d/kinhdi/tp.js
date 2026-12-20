// TP001–TP030 · trang phục theo thời kỳ (hệ lớp áo của kinhdi/lib/human.js). OUTFIT cũng được nv.js dùng lại:
// mỗi nhân vật NV mặc một OUTFIT (TPxxx hoặc biến thể có tên) → trang phục là tài sản dùng chung, không dựng lại.
import * as THREE from 'three';
import { makeHuman, dress, pose, idlePose, setExpr, stageFloor, backdrop, restOf } from './lib/human.js';

// lớp dùng chung
const shirt = (c = '#e9e5dc', o = {}) => ({ t: 'top', c, d: .006, collar: 'shirt', len: 'hip', ...o });
const pants = (c, o = {}) => ({ t: 'pants', c, ...o });
const shoes = (c = '#2a211b', type = 'shoe', o = {}) => ({ t: 'shoes', c, type, ...o });
const jacket = (c, o = {}) => ({ t: 'coat', c, len: 'hip', d: .018, s: .035, flare: .02, ...o });

export const OUTFIT = {
  // ----------------------------------------------------------------------------------------- TP001–TP030
  TP001: [shirt('#bdb7a8'), { t: 'top', c: '#6a645a', d: .012, collar: 'turtle', pat: 'knit' }, pants('#3c3c40', { loose: .1, d: .012 }),
    { t: 'coat', c: '#77735e', len: 'hip', d: .026, s: .06, flare: .08, collar: 'stand', buttons: false, hood: true, belt: '#4a4536' }, { t: 'gloves', c: '#5d4a3a', cuff: true }, shoes('#3d2c20', 'boot')],
  TP002: [{ t: 'top', c: '#6d7076', d: .007, collar: 'crew', pat: 'knit' }, pants('#4a4b50', { loose: .08 }), { t: 'socks', c: '#8d8578', high: true, pat: 'knit' }],
  TP003: [shirt('#e6e1d4'), { t: 'tie', c: '#8a2b25' }, { t: 'top', c: '#8b7a58', d: .011, collar: 'none', open: 'v', vgap: .36, sleeves: 'none', len: 'waist', pat: 'knit' },
    jacket('#6c6252', { double: false, pat: 'herring' }), pants('#6c6252', { loose: .06 }), shoes('#3a2a1e')],
  TP004: [shirt('#c9c6b6'), { t: 'top', c: '#1f2a3d', d: .016, collar: 'stand', len: 'hip', buttons: { n: 5, metal: true, c: '#b8923e', top: .17, gap: .07 }, pocket: '#1f2a3d' }, pants('#1f2a3d'),
    { t: 'pants', c: '#1f2a3d', len: 'long', belt: { c: '#2a1d14', buckle: '#b8923e' }, d: .0072 }, { t: 'hat', type: 'peaked', c: '#1d2638', badge: '#c9a44e' }, shoes('#121212')],
  TP005: [{ t: 'socks', c: '#3a302c', high: true }, { t: 'coat', c: '#7a5a40', len: 'knee', flare: .1, d: .022, s: .03, collar: 'lapel', btnN: 4, belt: null }, { t: 'headscarf', c: '#8b7f72' }, shoes('#2b2420', 'boot')],
  TP006: [shirt('#cfc3a6', { pat: 'tweed' }), pants('#3e3a33', { loose: .07, d: .01 }), { t: 'vest', c: '#4b3f31', pat: 'knit', btnC: '#c9b89a' }, { t: 'hat', type: 'felt', c: '#3b3631' }, shoes('#3a291b', 'boot')],
  TP007: [{ t: 'top', c: '#2e2a2b', d: .008, collar: 'stand', len: 'hip' }, { t: 'skirt', c: '#2e2a2b', len: 'ankle', flare: .45 }, { t: 'apron', c: '#ebe7dc', bib: true, len: 'long' }, { t: 'scarf', c: '#5b4f45', shawl: true, tail: false }, shoes('#161412')],
  TP008: [shirt('#e9e6dd'), { t: 'tie', c: '#5a2f2a' }, jacket('#5d6064', { double: true, btnN: 3, pat: 'pinstripe' }), pants('#5d6064', { loose: .07 }),
    { t: 'coat', c: '#a08e69', len: 'knee', open: true, d: .034, s: .07, flare: .14, belt: '#8a7a58', double: true, btnN: 3 }, { t: 'hat', type: 'fedora', c: '#3f3a33' }, shoes('#2a1e16')],
  TP009: [shirt('#c7d2da'), { t: 'tie', c: '#3b2b22', thin: true }, jacket('#6b5a44', { pat: 'tweed', btnN: 2 }), pants('#3e3c39', { loose: .06 }), shoes('#24201c')],
  TP010: [shirt('#ede7da', { sleeves: 'long' }), { t: 'tie', c: '#121212', bow: true }, pants('#2f2b28', { braces: '#7a2a24', loose: .07 }), { t: 'vest', c: '#5a4a38', pat: 'stripe', pat2: '#8d7a5e', btnC: '#d6c8a8' },
    { t: 'hat', type: 'boater', c: '#d9c48c', tilt: -.12 }, shoes('#1a1512')],
  TP011: [{ t: 'top', c: '#ebe5d8', d: .007, collar: 'stand', len: 'hip', pat: 'dots', pat2: '#d8d0c0' }, { t: 'skirt', c: '#4c423a', len: 'ankle', flare: .5 }, { t: 'apron', c: '#d6cdb9', len: 'long' }, shoes('#1d1814')],
  TP012: [shirt('#dfe0dc'), { t: 'tie', c: '#3a3d42', thin: true }, jacket('#4a4d52', { btnN: 2 }), pants('#4a4d52', { loose: .05 }),
    { t: 'coat', c: '#8ea29e', len: 'knee', d: .036, s: .07, flare: .09, collar: 'lapel', vneck: 'v', vgap: .5, glossy: true, opacity: .2, buttons: false }, shoes('#1d1b19')],
  TP012t: [shirt('#dfe0dc'), { t: 'tie', c: '#3a3d42', thin: true }, jacket('#7a7c7f', { btnN: 2 }), pants('#7a7c7f', { loose: .05 }),
    { t: 'coat', c: '#8c8166', len: 'knee', d: .036, s: .07, flare: .09, collar: 'lapel', vneck: 'v', vgap: .5, belt: '#7a7058', double: true, btnN: 3 }, { t: 'hat', type: 'fedora', c: '#3a3a3c' }, shoes('#1d1b19')],
  TP013: [{ t: 'top', c: '#a8996c', d: .008, collar: 'shirt', sleeves: 'short', len: 'hip', pocket: '#9d8e62', buttons: { n: 5, c: '#6d6145', top: .17, gap: .07 } },
    pants('#9c8f66', { belt: { c: '#5a3a22', buckle: '#b0a070' } }), { t: 'hat', type: 'kepi', c: '#8f835c', badge: '#c4a44a' }, shoes('#161412', 'boot')],
  TP014: [{ t: 'top', c: '#2c3242', d: .014, collar: 'turtle', pat: 'knit', s: .03 }, pants('#8a7f66', { loose: .1, d: .012 }), { t: 'hat', type: 'beanie', c: '#3b3a3e' }, shoes('#26201b', 'boot')],
  TP015: [shirt('#ebe7de'), { t: 'tie', c: '#151515', thin: true }, pants('#1e2537'), { t: 'coat', c: '#1e2638', len: 'thigh', double: true, btnMetal: true, btnC: '#c39a45', btnN: 3, d: .024, flare: .07 },
    { t: 'hat', type: 'captain', c: '#1a1f2c', badge: '#c9a44e' }, shoes('#121212', 'boot')],
  TP016: [{ t: 'top', c: '#cbc2aa', d: .014, collar: 'turtle', pat: 'knit' }, pants('#3a3a36', { loose: .08 }),
    { t: 'coat', c: '#b2892c', kind: 'plastic', mo: { rough: .42 }, len: 'knee', d: .03, s: .07, flare: .15, collar: 'stand', btnN: 5, btnC: '#2a2418' }, { t: 'hat', type: 'souwester', c: '#b2892c', kind: 'plastic' }, shoes('#1c1c1a', 'wellies')],
  TP017: [{ t: 'top', c: '#2a3b60', d: .014, collar: 'shirt', collarC: '#2a3b60', len: 'hip', buttons: { n: 5, metal: true, c: '#c0a24c', top: .17, gap: .07 }, pocket: '#273857' },
    pants('#232f4a', { belt: { c: '#141414', buckle: '#b9b9b9' } }), { t: 'gloves', c: '#f4f3ee' }, { t: 'hat', type: 'police', c: '#22304d', badge: '#d0ae52', band: '#1a1a1a' }, shoes('#101010')],
  TP018: [shirt('#d9d6cc', { collar: 'polo' }), { t: 'coat', c: '#2f4a6e', len: 'hip', d: .024, s: .1, collar: 'stand', collarC: '#d8d4c8', buttons: false, flare: .06 }, pants('#55534d', { loose: .13, flare: .05 }), { t: 'mask' }, { t: 'hat', type: 'cap', c: '#80828a' }, shoes('#e6e2da', 'sneaker', { sole: '#bfb9ae' })],
  TP019: [shirt('#f0eee8'), { t: 'tie', c: '#111', thin: true }, jacket('#18191c', { btnN: 2 }), pants('#18191c'), { t: 'coat', c: '#b8a888', len: 'knee', open: true, d: .036, s: .07, flare: .14, belt: '#a89878' },
    { t: 'glasses', type: 'sun' }, shoes('#0f0f0f')],
  TP020: [{ t: 'top', c: '#3c6ea8', d: .008, collar: 'crew', len: 'hip', sleeves: 'short', buttons: { n: 4, c: '#e6e2d8', top: .16, gap: .06 } }, { t: 'skirt', c: '#3c6ea8', len: 'knee', flare: .2, top: .07 },
    { t: 'pants', c: '#3c6ea8', len: 'shorts', d: .006, belt: { c: '#f2efe8', buckle: '#c9c9c9' } }, { t: 'socks', c: '#d8b9a0', high: true, kind: 'skin' }, { t: 'hat', type: 'pillbox', c: '#3c6ea8' }, shoes('#1f2f4a', 'heel')],
  TP021: [shirt('#9a7d5e', { pat: 'check', pat2: '#5a3a28' }), pants('#3b5276', { pat: 'denim', pat2: '#5c76a0', flare: .45, loose: .07, belt: { c: '#4a3020', buckle: '#a0a0a0' } }),
    { t: 'coat', c: '#4f5b3e', len: 'thigh', d: .03, s: .08, flare: .1, collar: 'stand', open: true, hood: true, fur: '#b9a687', buttons: false }, shoes('#d7d1c4', 'sneaker', { sole: '#efe9dc' })],
  TP022: [shirt('#e6e0d0'), { t: 'top', c: '#7b6a48', d: .012, collar: 'v', len: 'hip', pat: 'knit' }, pants('#5b574b', { len: 'shorts', loose: .14 }), { t: 'socks', c: '#7a7a76', high: true },
    { t: 'hat', type: 'flatcap', c: '#5a5446' }, shoes('#3b2a1c')],
  TP023: [shirt('#d8d6d0'), { t: 'top', c: '#17181b', d: .016, collar: 'stand', len: 'hip', buttons: { n: 5, metal: true, c: '#b8bcc2', top: .17, gap: .07 } }, pants('#17181b', { belt: { c: '#111', buckle: '#999' } }),
    { t: 'cape', c: '#1b1c20', len: 'hip' }, { t: 'hat', type: 'custodian', c: '#141518', badge: '#b8bcc2' }, shoes('#0e0e0e', 'boot')],
  TP024: [shirt('#b9c4d6', { pat: 'floral', pat2: '#7d8eaa' }), pants('#4c4a52'), { t: 'coat', c: '#f1efea', len: 'knee', open: true, d: .024, s: .05, flare: .1, btnC: '#ddd' },
    { t: 'badge', c: '#f6f4ee', d: .03, side: 'L', y: .09 }, shoes('#2a2522')],
  TP025: [shirt('#ece7dc', { collar: 'stand' }), { t: 'tie', c: '#111', bow: true }, pants('#24221f', { pat: 'pinstripe', pat2: '#4a4640' }), { t: 'vest', c: '#4a3b31', btnC: '#b49a62' },
    { t: 'coat', c: '#17161a', len: 'knee', d: .022, s: .03, flare: .08, double: true, btnN: 3 }, { t: 'gloves', c: '#d9d2c2' }, { t: 'hat', type: 'tophat', c: '#141316' }, shoes('#0f0e0d')],
  TP026: [shirt('#ccc8bd'), { t: 'top', c: '#1a2133', d: .016, collar: 'stand', len: 'hip', buttons: { n: 6, metal: true, c: '#b8bcc2', top: .18, gap: .062 } }, pants('#1a2133', { belt: { c: '#121212', buckle: '#a8aab0' } }),
    { t: 'hat', type: 'custodian', c: '#182032', badge: '#b8bcc2' }, shoes('#0e0e0e', 'boot')],
  TP027: [{ t: 'top', c: '#5b3e48', d: .008, collar: 'stand', len: 'hip', buttons: { n: 6, c: '#2a1e22', top: .19, gap: .05 } }, { t: 'skirt', c: '#5b3e48', len: 'floor', flare: .55, bustle: true },
    { t: 'scarf', c: '#8a7a68', shawl: true, tail: false, pat: 'knit' }, { t: 'hat', type: 'bonnet', c: '#3b2f2c', ribbon: '#5b3e48' }, shoes('#141210')],
  TP028: [{ t: 'top', c: '#e8e1cf', d: .014, collar: 'turtle', pat: 'nordic', pat2: '#9a2a24' }, pants('#5a5048', { loose: .1, d: .014, pat: 'tweed', pat2: '#3e362f' }),
    { t: 'coat', c: '#3f5a52', len: 'hip', d: .03, s: .08, flare: .06, collar: 'stand', open: true, fgap: .55, buttons: false, kind: 'cloth' }, shoes('#3a2a1e', 'boot'), { t: 'hat', type: 'beanie', c: '#9a2a24' }],
  TP029: [shirt('#4a4c50'), { t: 'coat', c: '#1d1e21', len: 'hip', d: .022, s: .05, collar: 'stand', buttons: false, flare: .04 }, pants('#26272b'), { t: 'hat', type: 'cap', c: '#2a2c30' }, shoes('#1a1410')],
  TP030: [shirt('#e9e6df'), { t: 'tie', c: '#111', thin: true }, { t: 'top', c: '#111216', d: .016, collar: 'lapel', open: 'v', vgap: .32, len: 'hip', buttons: { n: 4, metal: true, c: '#c4c8ce', top: -.02, gap: .07 } },
    pants('#111216', { stripe: '#b3202a', belt: { c: '#f2f1ec', buckle: '#c4c8ce' } }), { t: 'sash', c: '#f2f1ec' }, { t: 'epaulettes', c: '#c4c8ce' },
    { t: 'hat', type: 'kepi', c: '#111216', band: '#b3202a', badge: '#c4c8ce' }, shoes('#0d0d0d', 'boot')],

  // ----------------------------------------------------------------------------------------- biến thể cho nhân vật (dùng lại lớp trên)
  narrator: [shirt('#dad7cf'), { t: 'top', c: '#7a7c80', d: .013, collar: 'crew', pat: 'knit', s: .03 }, pants('#2f3238'), shoes('#2a211b'), { t: 'glasses', type: 'round' }],
  climberM: [shirt('#bdb7a8'), { t: 'top', c: '#5d5950', d: .016, collar: 'turtle', pat: 'knit', s: .05 }, pants('#3c3c40', { loose: .1, d: .012 }), shoes('#3d2c20', 'boot')],
  TP001f: [shirt('#bdb7a8'), { t: 'top', c: '#6a645a', d: .012, collar: 'turtle', pat: 'knit' }, pants('#3c3c40', { loose: .1, d: .012 }),
    { t: 'coat', c: '#6e6b58', len: 'hip', d: .026, s: .06, flare: .08, collar: 'stand', buttons: false, hood: true, belt: '#4a4536' }, { t: 'gloves', c: '#7a3a32', cuff: true }, { t: 'hat', type: 'beanie', c: '#8a3d34', pom: true }, shoes('#3d2c20', 'boot')],
  searcher: [shirt('#9a9486'), pants('#3e3d38', { loose: .12, d: .013 }), { t: 'coat', c: '#4b4d40', len: 'thigh', d: .034, s: .09, flare: .07, collar: 'stand', btnN: 5, pat: 'cord', pat2: '#3d3f33', belt: '#2d2a22' },
    { t: 'gloves', c: '#4a3c30', cuff: true }, { t: 'hat', type: 'ushanka', c: '#4a4a40', fur: '#5d4a3a' }, shoes('#3b3a36', 'felt')],
  aus48m: [shirt('#ece8dc', { sleeves: '3q' }), pants('#9a8c70', { braces: '#4a3a2a', loose: .08 }), { t: 'hat', type: 'homburg', c: '#c4b48e', band: '#3a2e22' }, shoes('#5a3a24')],
  aus48f: [{ t: 'top', c: '#5c7090', d: .007, collar: 'shirt', sleeves: 'short', len: 'hip', pat: 'floral', pat2: '#e8dccb' }, { t: 'skirt', c: '#5c7090', len: 'calf', flare: .35, pat: 'floral', pat2: '#e8dccb' },
    { t: 'socks', c: '#e2bfa5', high: true, kind: 'skin' }, { t: 'hat', type: 'pillbox', c: '#2e3a4e' }, shoes('#3a2a22', 'heel')],
  nor70: [shirt('#cfccc4'), { t: 'top', c: '#3e4248', d: .012, collar: 'turtle', pat: 'knit' }, pants('#34363a'), { t: 'coat', c: '#5f6166', len: 'knee', d: .026, s: .05, flare: .1, collar: 'lapel', pat: 'tweed' },
    { t: 'hat', type: 'beanie', c: '#33363b' }, shoes('#201c19')],
  reporter: [shirt('#ebe7dd', { sleeves: '3q', buttons: { n: 5, c: '#ddd', top: .16, gap: .06 } }), { t: 'skirt', c: '#4a4a52', len: 'calf', flare: .25 }, { t: 'pants', c: '#4a4a52', len: 'shorts', d: .006, belt: { c: '#2a2020', buckle: '#b0a070' } },
    { t: 'socks', c: '#d8b4a0', high: true, kind: 'skin' }, shoes('#2a1f1a', 'heel')],
  keeperKnit: [{ t: 'top', c: '#cfc6af', d: .016, collar: 'turtle', pat: 'knit', s: .04 }, pants('#5a5546', { loose: .1, d: .011 }), { t: 'hat', type: 'beanie', c: '#38404a' }, shoes('#26201b', 'boot')],
  keeperOld: [{ t: 'top', c: '#3a3f4a', d: .016, collar: 'turtle', pat: 'knit', s: .04 }, pants('#3a3a36', { loose: .08 }),
    { t: 'coat', c: '#9a7a2e', kind: 'plastic', mo: { rough: .5 }, len: 'knee', d: .03, s: .07, flare: .14, collar: 'stand', open: true, buttons: false }, { t: 'hat', type: 'flatcap', c: '#4a4438' }, shoes('#1c1c1a', 'wellies')],
  jp84f: [{ t: 'top', c: '#ece6da', d: .006, collar: 'shirt', len: 'hip' }, { t: 'coat', c: '#a88b6c', len: 'hip', d: .016, s: .03, collar: 'none', vneck: 'v', open: true, buttons: false, pat: 'knit', flare: .03 },
    { t: 'skirt', c: '#5a5a69', len: 'calf', flare: .3 }, { t: 'socks', c: '#d9b9a0', high: true, kind: 'skin' }, shoes('#4a3a30')],
  investigatorF: [shirt('#9db0c4'), pants('#2d3038'), jacket('#2e3440', { btnN: 1, open: true }), { t: 'badge', c: '#cfc7a8', lanyard: '#1c3a6a', d: .03, side: 'R', y: .02 }, shoes('#1d1b1a')],
  frock: [shirt('#ece7dc', { collar: 'stand' }), { t: 'tie', c: '#2a1c18', bow: true }, pants('#2c2925'), { t: 'vest', c: '#5a4a3a', btnC: '#b49a62' },
    { t: 'coat', c: '#221e1c', len: 'knee', d: .022, s: .03, flare: .08, double: true, btnN: 3 }, shoes('#100f0e')],
  townM: [shirt('#d6ccb4', { pat: 'tweed', sleeves: '3q' }), pants('#4c4436', { braces: '#3a2e24', loose: .08 }), { t: 'vest', c: '#3e382e', btnC: '#9a8a70' }, { t: 'hat', type: 'flatcap', c: '#4a4438' }, shoes('#3a2a1c', 'boot')],
  townF: [{ t: 'top', c: '#8a7a68', d: .008, collar: 'stand', len: 'hip', pat: 'check', pat2: '#5a4a3a' }, { t: 'skirt', c: '#4c3f36', len: 'ankle', flare: .5 }, { t: 'apron', c: '#d8cfbc', len: 'long' }, { t: 'scarf', c: '#6a5a4a', shawl: true, tail: false }, shoes('#1d1814')],
  fin60police: [shirt('#c8c6c0'), { t: 'tie', c: '#151515', thin: true }, { t: 'top', c: '#2b2f38', d: .016, collar: 'lapel', open: 'v', vgap: .32, len: 'hip', buttons: { n: 4, metal: true, c: '#b9a86a', top: -.02, gap: .07 }, pocket: '#272b33' },
    pants('#2b2f38', { belt: { c: '#1a1a1a', buckle: '#b9a86a' } }), { t: 'hat', type: 'kepi', c: '#2b2f38', band: '#1c1c22', badge: '#c9b46a' }, shoes('#101010', 'boot')],
  fam75m: [shirt('#555'), pants('#333'), shoes('#222')], fam75f: [shirt('#555'), { t: 'skirt', c: '#333', len: 'knee', flare: .3 }, shoes('#222')],
  fam75boy: [shirt('#555'), pants('#333'), shoes('#222')], fam75girl: [shirt('#555'), { t: 'skirt', c: '#333', len: 'knee', flare: .3 }, shoes('#222')],
  lab: [shirt('#d9dee6'), pants('#3c3f46'), { t: 'coat', c: '#f3f2ee', len: 'knee', d: .024, s: .05, flare: .09, btnC: '#e8e8e8', btnN: 4 }, { t: 'gloves', c: '#4f86c8' }, { t: 'badge', c: '#f6f4ee', d: .03, side: 'L', y: .08 }, shoes('#2a2a2e', 'sneaker', { sole: '#ddd' })],
  TP021b: [shirt('#c9b48a', { pat: 'check', pat2: '#7a4a2a' }), pants('#38507a', { pat: 'denim', pat2: '#56709a', flare: .4, loose: .07 }), { t: 'coat', c: '#2a3a5c', len: 'thigh', d: .03, s: .08, flare: .1, collar: 'stand', open: true, hood: true, fur: '#8a7458', buttons: false }, shoes('#4a3020', 'boot')],
  TP021c: [{ t: 'top', c: '#8a2f2a', d: .01, collar: 'crew', pat: 'knit' }, pants('#3b5276', { pat: 'denim', pat2: '#5c76a0', flare: .35, loose: .07 }), { t: 'coat', c: '#b0732e', len: 'thigh', d: .03, s: .08, flare: .1, collar: 'stand', open: true, hood: true, fur: '#d8ccb4', buttons: false }, shoes('#e0dbcf', 'sneaker', { sole: '#efe9dc' })],
  TP021d: [shirt('#5a6e4a', { pat: 'plaid', pat2: '#2a3420' }), pants('#2f4468', { pat: 'denim', pat2: '#4e6890', flare: .4, loose: .09 }), { t: 'coat', c: '#7d7558', len: 'thigh', d: .03, s: .08, flare: .1, collar: 'stand', open: true, hood: true, fur: '#5a4a38', buttons: false }, shoes('#5a3a22', 'boot')],
  TP021e: [{ t: 'top', c: '#d8cfb8', d: .009, collar: 'crew' }, pants('#425a80', { pat: 'denim', pat2: '#6884ad', flare: .5, loose: .06 }), { t: 'coat', c: '#2c3a4e', len: 'thigh', d: .03, s: .08, flare: .1, collar: 'stand', open: true, hood: true, fur: '#8a7a62', buttons: false }, shoes('#d7d1c4', 'sneaker')],
  TP028f: [{ t: 'top', c: '#2b4a78', d: .014, collar: 'crew', pat: 'nordic', pat2: '#e2dccd' }, pants('#4d4a44', { loose: .09, d: .011 }), shoes('#3a2a1e', 'boot'), { t: 'hat', type: 'beanie', c: '#a8402e' }],
};

// người mẫu trưng bày trung tính (da xám be, không tóc, mặt tối giản) để nhìn rõ trang phục
export function mannequin(K, sex = 'm', o = {}) {
  return makeHuman(K, { sex, age: 32, skin: '#b9b1a7', hair: 'none', eye: '#4a4540', expr: 'neutral', seed: 90, ...o });
}
const TPMETA = {
  TP001: ['Áo trượt tuyết Liên Xô 1959', 'm'], TP002: ['Đồ len mỏng đi tất', 'm'], TP003: ['Suit Úc 1948 không nhãn', 'm'], TP004: ['Quân phục cảnh sát Úc 1940s', 'm'],
  TP005: ['Áo khoác nữ châu Âu 1970', 'f', { hair: 'bob', hairColor: '#141110' }], TP006: ['Đồ nông dân Bavaria 1920s', 'm'], TP007: ['Váy hầu gái Đức 1920s', 'f', { hair: 'bun', hairColor: '#4a3222' }],
  TP008: ['Vest & fedora Mỹ 1940s', 'm'], TP009: ['Đồ thám tử Mỹ 1960s–70s', 'm'], TP010: ['Đồ nhạc công jazz 1919', 'm'], TP011: ['Váy phụ nữ Mỹ 1910s', 'f', { hair: 'bun', hairColor: '#231a15' }],
  TP012: ['Suit & áo mưa Brazil 1966', 'm'], TP013: ['Đồng phục cảnh sát Brazil 1960s', 'm'], TP014: ['Đồ thủy thủ thế kỷ 19', 'm'], TP015: ['Áo thuyền trưởng 1870s', 'm'],
  TP016: ["Áo mưa dầu gác hải đăng", 'm'], TP017: ['Đồng phục cảnh sát Nhật', 'm'], TP018: ['Đồ thường ngày Nhật 1984', 'm'], TP019: ['Vest đen & áo mưa 1971', 'm'],
  TP020: ['Đồng phục tiếp viên 1971', 'f', { hair: 'bunLow', hairColor: '#4a3222' }], TP021: ['Parka & jeans Mỹ 1978', 'm'], TP022: ['Đồ trẻ em Anh 1940s', 'm', { kid: .55, height: 1.52, headScale: 1.08, age: 13 }],
  TP023: ['Đồng phục cảnh sát Anh 1940s', 'm'], TP024: ['Blouse dược sĩ 1980s', 'f', { hair: 'bob', hairColor: '#8a7e6e' }], TP025: ['Frock coat & mũ chóp', 'm'], TP026: ['Đồng phục bobby London 1888', 'm'],
  TP027: ['Váy nữ thế kỷ 19', 'f', { hair: 'bunLow', hairColor: '#4a3222' }], TP028: ['Đồ cắm trại Phần Lan 1960', 'm'], TP029: ['Áo khoác tối & mũ lưỡi trai 2009', 'm'], TP030: ['Đồng phục carabinieri 1970s', 'm'],
};
export const ASSETS = {};
const TPVIEW = { TP012: { key: .9, view: { pos: [1.2, 1.2, 3.75], aim: [0, .96, 0], fov: 30 } }, TP018: { key: .8, view: { pos: [1.15, 1.3, 3.5], aim: [0, 1.0, 0], fov: 30 } } };
for (const id in TPMETA) {
  const [name, sex, extra] = TPMETA[id];
  ASSETS[id] = { name, build(K) {
    const ch = mannequin(K, sex, extra || {}); dress(ch.userData.H, OUTFIT[id]); const base = restOf(ch); pose(ch, base);
    const g = new THREE.Group(); g.add(ch); const root = new THREE.Group(); root.add(g, stageFloor(K, { c: '#2c2c2e' }), backdrop(K, { c: '#22252b' }));
    const V = TPVIEW[id] || {}; if (V.key) { const L = new THREE.DirectionalLight('#fff4e6', V.key); L.position.set(2.2, 3.2, 3); L.castShadow = true; root.add(L); const F = new THREE.DirectionalLight('#b8c8e0', V.key * .4); F.position.set(-2.5, 1.5, -2); root.add(F); }
    return { object: root, env: 'studio', floor: false, aper: 1.5, view: V.view || { pos: [1.45, 1.1, 4.7], aim: [0, .97, 0], fov: 30 }, times: [0, 1],
      update(t) { g.rotation.y = t < .5 ? .4 : Math.PI + .75; pose(ch, idlePose(ch, t, base)); } };
  } };
}
