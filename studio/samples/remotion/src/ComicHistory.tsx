import React from 'react';
import {AbsoluteFill, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
// 30 s comic-history sample: panel reveals + timed captions (data-driven, like an SRT timeline)
const CAPS = [
  {from: 0, to: 4, text: '1010 — Emperor Lý Thái Tổ moves the capital.'},
  {from: 4, to: 10, text: 'From Hoa Lư to a wide plain on the Red River.'},
  {from: 10, to: 17, text: 'Legend says a golden dragon rose over the boats.'},
  {from: 17, to: 24, text: 'The city is named Thăng Long — "Rising Dragon".'},
  {from: 24, to: 30, text: 'Today we call it Hà Nội.'},
];
const PANELS = [
  {at: 0, x: 80, y: 90, w: 820, h: 420, c: '#f4d35e', label: 'HOA LƯ'},
  {at: 4, x: 960, y: 90, w: 880, h: 420, c: '#ee964b', label: 'RED RIVER'},
  {at: 10, x: 80, y: 560, w: 1100, h: 400, c: '#0d3b66', label: 'DRAGON!'},
  {at: 17, x: 1230, y: 560, w: 610, h: 400, c: '#f95738', label: 'THĂNG LONG'},
];
const Panel: React.FC<typeof PANELS[number]> = ({x, y, w, h, c, label}) => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig();
  const s = spring({frame: f, fps, config: {damping: 12}});
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: c, border: '10px solid #111',
      boxShadow: '14px 14px 0 #111', transform: `scale(${s}) rotate(${(1 - s) * -6}deg)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
      <span style={{fontFamily: 'Impact, sans-serif', fontSize: 110, color: '#fff', WebkitTextStroke: '6px #111',
        transform: `translateY(${interpolate(f, [0, 20], [60, 0], {extrapolateRight: 'clamp'})}px)`}}>{label}</span>
    </div>
  );
};
export const ComicHistory: React.FC = () => {
  const f = useCurrentFrame(); const {fps} = useVideoConfig(); const t = f / fps;
  const cap = CAPS.find((c) => t >= c.from && t < c.to);
  return (
    <AbsoluteFill style={{background: '#faf0ca'}}>
      {PANELS.map((p) => (<Sequence key={p.label} from={p.at * fps}><Panel {...p} /></Sequence>))}
      {cap && (
        <div style={{position: 'absolute', bottom: 40, width: '100%', textAlign: 'center'}}>
          <span style={{background: '#111', color: '#fff', fontFamily: 'sans-serif', fontSize: 52, padding: '10px 28px', borderRadius: 12,
            opacity: interpolate(t - cap.from, [0, 0.3], [0, 1], {extrapolateRight: 'clamp'})}}>{cap.text}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};
