#!/usr/bin/env python3
# chonglap.py <phim theo thứ tự đăng…> — chặn phim lặp phông, lặp kiểu mở, lặp câu mở
import re,sys,collections as C
K='/home/claude/w30/kit/films/'; L=K+'_lib/'; V=set(re.findall(r"^  ([a-z0-9]+): \{ ten:",open(L+'vung4.js').read(),re.M)); c=open(L+'compile.py').read(); g=lambda n: set(re.search(n+r" = '([^']+)'",c)[1].split())
MO,THE=g('KIEUMO'),g('THE'); XUA=re.compile(r'^(Ngày x|Thuở x|Có (một|hai|ba|anh|cô|chàng|nàng) |Ở (một |)làng|Ở làng nọ)'); P=[]; bad=0
for f in sys.argv[1:]:
    t=open(K+f+'/film.txt').read(); m=dict(re.findall(r'^([a-z]+): *(.*)$',t.split('cast:')[0],re.M)); sc=[[x.strip() for x in s.split('|')] for s in re.findall(r'^== (.*)$',t,re.M)]; e=[]
    for k,S in (('vung',V),('mo',MO),('the',THE)):
        if m.get(k,'').split(' ')[0] not in S: e.append(f'thiếu hoặc sai `{k}:`')
    n=re.findall(r'^N: *(.*)$',t,re.M); xua=bool(n and XUA.match(n[0])); b=[s[1].split()[0] for s in sc if not s[0].startswith('@intro')]; top=C.Counter(b).most_common(1)[0]
    if top[1]>.35*len(b): e.append(f'bối cảnh {top[0]} chiếm {top[1]}/{len(b)} cảnh')
    if m.get('mo') in ('caotrao','vatbiak','tieng','hoithoai','bongden','hanhdong') and sc[0][0].startswith('@intro'): e.append('kiểu mở này phải có cảnh trước @intro')
    if P:
        q=P[-1]
        for k in ('vung','mo','the'):
            if m.get(k,'').split(' ')[0]==q[k]: e.append(f'trùng {k} với phim trước')
        if b[0]==q['b']: e.append('cảnh đầu trùng bối cảnh phim trước')
    if xua and sum(x['xua'] for x in P[-4:]): e.append('câu mở kiểu "Ngày xưa / Có một / Ở làng" quá 1 trong 5 phim')
    P.append({'vung':m.get('vung'),'mo':m.get('mo'),'the':m.get('the','').split(' ')[0],'b':b[0],'xua':xua}); bad+=len(e)
    print(f[:3],m.get('vung'),m.get('mo'),m.get('the'),'| '+'; '.join(e) if e else 'OK')
sys.exit(bad>0)
