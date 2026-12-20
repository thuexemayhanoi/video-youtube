#!/usr/bin/env python3
"""Ghép pilot KA01: clips/*.mp4 + giọng VieNeu + nhạc NH + SFX AT + phụ đề → pilot_KA01.mp4 (−14 LUFS, BT.709, phụ đề cứng + mềm).
   python3 assemble.py [--out pilot_KA01_v1.mp4]
Offline, chỉ FFmpeg."""
import json, subprocess, pathlib, re, argparse, sys
HERE = pathlib.Path(__file__).resolve().parent; REPO = HERE.parents[2]; AUD = REPO / 'cine3d/kinhdi/audio/out'
FONT_DIR = '/usr/share/fonts/truetype/dejavu'; FONT = f'{FONT_DIR}/DejaVuSans.ttf'; FONTB = f'{FONT_DIR}/DejaVuSans-Bold.ttf'
ap = argparse.ArgumentParser(); ap.add_argument('--out', default='pilot_KA01_v1.mp4'); a = ap.parse_args()
S = json.load(open(HERE / 'shots.json')); OFF = S['voice_offset']; TOT = S['total']; W, H = S['w'], S['h']
def run(c):
    r = subprocess.run(c, capture_output=True, text=True)
    if r.returncode: sys.exit("ffmpeg lỗi: " + r.stderr[-1500:])
    return r

# 1) phụ đề: dời theo voice_offset
def shift(m):
    h, mi, s, ms = map(int, m.groups()); t = h * 3600 + mi * 60 + s + ms / 1000 + OFF
    return f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(round(t % 1 * 1000)) % 1000:03d}"
srt = re.sub(r'(\d\d):(\d\d):(\d\d),(\d\d\d)', shift, (HERE / 'voice_out/captions.srt').read_text(encoding='utf-8'))
(HERE / 'pilot_KA01.srt').write_text(srt, encoding='utf-8')

# 2) hình: nối clip theo thứ tự, thêm hạt phim + vignette nhẹ, fade, phụ đề cứng, thẻ tiêu đề
def clipname(sh):  # shot có "grade": chỉnh màu riêng (vd. đưa cảnh studio sáng về tông chạng vạng) → clips/<id>_g.mp4
    if not sh.get('grade'): return f"{sh['id']}.mp4"
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(HERE / 'clips' / f"{sh['id']}.mp4"), '-vf', sh['grade'] + ',format=yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
         '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', str(HERE / 'clips' / f"{sh['id']}_g.mp4")]); return f"{sh['id']}_g.mp4"
lst = HERE / 'clips/list.txt'; lst.write_text(''.join(f"file '{clipname(sh)}'\n" for sh in S['shots']))
title = next(sh['title'] for sh in S['shots'] if sh.get('title')); tf = title['from']
esc = lambda t: t.replace(':', '\\:').replace("'", '\u2019')
vf = (f"noise=alls=5:allf=t,vignette=angle=PI/5,"
      f"fade=t=in:st=0:d=1.0,fade=t=out:st={TOT - 1.2}:d=1.2,"
      f"subtitles={HERE / 'pilot_KA01.srt'}:fontsdir={FONT_DIR}:force_style='FontName=DejaVu Sans,FontSize=15,PrimaryColour=&H00F0F0F0,OutlineColour=&H00101010,BorderStyle=1,Outline=1.2,Shadow=0,MarginV=34',"
      f"drawtext=fontfile={FONTB}:text='{esc(title['text'])}':fontsize={int(H*.062)}:fontcolor=white:alpha='if(lt(t,{tf}),0,min(1,(t-{tf})/0.8))':x=(w-tw)/2:y=h*0.40,"
      f"drawtext=fontfile={FONT}:text='{esc(title['sub'])}':fontsize={int(H*.03)}:fontcolor=0xd8d0c0:alpha='if(lt(t,{tf+.5}),0,min(1,(t-{tf+.5})/0.8))':x=(w-tw)/2:y=h*0.40+{int(H*.085)},"
      f"drawtext=fontfile={FONT}:text='Hình ảnh tái dựng minh họa bằng 3D · nhân vật trung tính':fontsize={int(H*.019)}:fontcolor=white@0.55:x=w*0.025:y=h*0.03:enable='lt(t,6)',"
      f"format=yuv420p")

# 3) âm thanh: giọng (lệch OFF) + nhạc nền duck theo giọng + SFX theo shot
st = {sh['id']: sh['t'][0] for sh in S['shots']}
sfx = [  # (file, bắt đầu, dài, gain dB)
    ('AT001', 0.0, 9.5, -20), ('AT011', 0.0, 9.0, -24),
    ('AT002', st['S04'], 7.8, -21), ('AT003', st['S05'], 3.6, -15), ('AT027', st['S06'], 5.3, -17), ('AT010', st['S07'] + .6, 3.4, -20),
    ('AT002', st['S08b'], 5.6, -19), ('AT001', st['S09'], 8.6, -21), ('AT011', st['S09'], 8.6, -20)]
ins = ['-f', 'concat', '-safe', '0', '-i', str(lst), '-i', str(HERE / 'voice_out/narration.wav'), '-i', str(AUD / 'NH005.ogg'), '-i', str(AUD / 'NH001.ogg')]
for f, *_ in sfx: ins += ['-i', str(AUD / f'{f}.ogg')]
fc = [f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={int(OFF*1000)}|{int(OFF*1000)},apad=whole_dur={TOT},asplit=2[vo][vsc]",
      f"[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{TOT},volume=-15dB,afade=t=in:st=0:d=2,afade=t=out:st={TOT-3}:d=3[m1]",
      f"[3:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{TOT - st['S09']},volume=-17dB,afade=t=in:st=0:d=2.5,adelay={int(st['S09']*1000)}|{int(st['S09']*1000)},afade=t=out:st={TOT-2.5}:d=2.5[m2]",
      "[m1][m2]amix=inputs=2:normalize=0[mus]", "[mus][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=450[musd]"]
labs = []
for i, (f, s0, d, g) in enumerate(sfx):
    k = 4 + i; fc.append(f"[{k}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{d},afade=t=in:st=0:d=0.6,afade=t=out:st={d-0.8:.2f}:d=0.8,volume={g}dB,adelay={int(s0*1000)}|{int(s0*1000)}[s{i}]"); labs.append(f"[s{i}]")
fc.append(f"[vo][musd]{''.join(labs)}amix=inputs={2+len(sfx)}:normalize=0,atrim=0:{TOT},loudnorm=I=-14:TP=-1.5:LRA=11[aout]")
fc.append(f"[0:v]{vf}[vout]")
tmp = HERE / ('_' + a.out)
run(['ffmpeg', '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fc), '-map', '[vout]', '-map', '[aout]', '-t', str(TOT),
     '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
     '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', str(tmp)])
# 4) chèn phụ đề mềm (mov_text) + faststart
run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(tmp), '-i', str(HERE / 'pilot_KA01.srt'), '-map', '0', '-map', '1', '-c', 'copy', '-c:s', 'mov_text',
     '-metadata:s:s:0', 'language=vie', '-movflags', '+faststart', str(HERE / a.out)]); tmp.unlink()
print('OK', a.out)
