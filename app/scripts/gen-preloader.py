# Generates the realistic 3D vending-machine preloader (markup + CSS) and splices it into app/index.html.
import re, random, sys
random.seed(24)
W,H,D=160,240,80; ZF=40; ZI=8  # front z, interior z
WX0,WY0,WX1,WY1=12,44,112,188   # window
BX0,BY0,BX1,BY1=20,198,104,222  # pickup bin
SH=[80,116,152,188]             # shelf surfaces
COLS=[24.5,49.5,74.5,99.5]

def coil(cx,y):
    return ''.join(f'<ellipse cx="{cx-8+i*4:.1f}" cy="{y-3}" rx="1.7" ry="3" transform="rotate(18 {cx-8+i*4:.1f} {y-3})"/>' for i in range(5))
def can(cx,y,c,lab):
    x=cx-8; t=y-6-24
    return (f'<g><rect x="{x}" y="{t}" width="16" height="24" rx="3" fill="{c}"/>'
            f'<rect x="{x}" y="{t}" width="16" height="3" rx="1.5" fill="#d9dfe3"/><rect x="{x}" y="{t+21}" width="16" height="3" rx="1.5" fill="#aeb6bb"/>'
            f'<rect x="{x+2}" y="{t+8}" width="12" height="7" rx="1" fill="#ffffffcc"/><text x="{cx}" y="{t+13.3}" font-size="4.2" font-weight="800" text-anchor="middle" fill="{c}">{lab}</text>'
            f'<rect x="{x+2}" y="{t+3}" width="2.2" height="18" rx="1" fill="#ffffff40"/></g>')
def bottle(cx,y,c,cap):
    b=y-6; t=b-28
    return (f'<g><path d="M{cx-3} {t+3} h6 v4 q4 3 4 8 v13 q0 2 -2 2 h-10 q-2 0 -2 -2 v-13 q0 -5 4 -8 z" fill="{c}"/>'
            f'<rect x="{cx-3.4}" y="{t}" width="6.8" height="3.4" rx="1" fill="{cap}"/><rect x="{cx-6}" y="{t+15}" width="12" height="7" fill="#ffffffb0"/>'
            f'<rect x="{cx-5}" y="{t+9}" width="1.8" height="17" rx="1" fill="#ffffff50"/></g>')
def bag(cx,y,c,acc):
    b=y-6; t=b-27; x=cx-10
    crimp=''.join(f'<path d="M{x+1+i*3} {t} l1.5 2 l1.5 -2" fill="none" stroke="#00000030" stroke-width=".6"/>' for i in range(6))
    return (f'<g><path d="M{x} {t+2} q10 -3 20 0 q2 12 0 25 q-10 2 -20 0 q-2 -12 0 -25 z" fill="{c}"/>{crimp}'
            f'<ellipse cx="{cx}" cy="{t+14}" rx="6" ry="5" fill="{acc}"/><path d="M{x+3} {t+4} q1 10 0 20" stroke="#ffffff55" stroke-width="1.6" fill="none"/></g>')
def bar(cx,y,c,acc):
    b=y-6; t=b-15; x=cx-10
    return (f'<g><rect x="{x}" y="{t}" width="20" height="15" rx="2" fill="{c}"/><path d="M{x} {t+2} l-1 1 v9 l1 1 M{x+20} {t+2} l1 1 v9 l-1 1" stroke="{c}" stroke-width="1.4" fill="none"/>'
            f'<rect x="{x+3}" y="{t+5}" width="14" height="5" rx="1" fill="{acc}"/><rect x="{x+1.5}" y="{t+1.5}" width="17" height="1.6" rx=".8" fill="#ffffff40"/></g>')

CANW,CANH=10.6,30.3   # real can cut-outs (aspect 0.35) from drinkvalencia.com, served from /preloader/
PRODUCTS=[('bootea','BOO TEA'),('ginger-ale','GINGER ALE'),('lime-leezure','LIME LEEZURE'),('roar-classic','ROAR')]
def realcan(cx,y,img):
    return f'<image href="/preloader/{img}.webp" x="{cx-CANW/2:.2f}" y="{y-6-CANH:.2f}" width="{CANW}" height="{CANH}" preserveAspectRatio="xMidYMax meet"/>'
DROP=(1,1)  # shelf B, column 2
rows=[[realcan(COLS[i],SH[r],PRODUCTS[r][0]) for i in range(4) if (r,i)!=DROP] for r in range(4)]
_unused=[[can(COLS[i],SH[0],c,l) for i,(c,l) in enumerate([('#d7263d','COLA'),('#2b6cb0','FIZZ'),('#e0a019','MANGO'),('#2f9e6b','LIME')])],
      [bottle(COLS[i],SH[1],c,cp) for i,(c,cp) in enumerate([('#8ccbe8','#1b6fb3'),('#f08a24','#fff2d6'),('#7cc26b','#2c6b2a'),('#5b2a17','#d7263d')]) if i!=1],
      [bag(COLS[i],SH[2],c,a) for i,(c,a) in enumerate([('#f2c230','#e03b2f'),('#2457a6','#ffd54a'),('#d7263d','#ffe08a'),('#6b3fa0','#9ce26b')])],
      [bar(COLS[i],SH[3],c,a) for i,(c,a) in enumerate([('#4b2a1a','#e8b04b'),('#5a2d82','#f4f1ee'),('#c8102e','#ffffff'),('#e46b1c','#3b1d0f')])]]
coils=''.join(coil(cx,y) for y in SH for cx in COLS)

interior=f'''<svg viewBox="0 0 {W} {H}" aria-hidden="true">
  <defs><linearGradient id="iBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3533"/><stop offset=".25" stop-color="#1c2422"/><stop offset="1" stop-color="#121816"/></linearGradient>
  <radialGradient id="iLed" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#e9fff4" stop-opacity=".55"/><stop offset="1" stop-color="#e9fff4" stop-opacity="0"/></radialGradient></defs>
  <rect x="{WX0}" y="{WY0}" width="{WX1-WX0}" height="{WY1-WY0}" fill="url(#iBg)"/>
  <rect x="{WX0}" y="{WY0}" width="{WX1-WX0}" height="70" fill="url(#iLed)"/>
  <rect x="{BX0}" y="{BY0-4}" width="{BX1-BX0}" height="{BY1-BY0+4}" fill="#0b0f0e"/>
  <g fill="none" stroke="#9aa5a2" stroke-width=".9">{coils}</g>
  {''.join(''.join(r) for r in rows)}
</svg>'''

def qr():
    cells=[]; n=11; s=2
    for yy in range(n):
        for xx in range(n):
            finder=(xx<3 and yy<3) or (xx>7 and yy<3) or (xx<3 and yy>7)
            on=finder and not ((xx in (1,9) and yy in (1,9)) and False) or (not finder and random.random()<.45)
            if finder: on = not (xx%10==1 and yy%10==1) and (xx in (0,2,8,10) or yy in (0,2,8,10) or (xx in (1,9) and yy in (1,9)))
            if on: cells.append(f'<rect x="{123+xx*s}" y="{150+yy*s}" width="{s}" height="{s}"/>')
    return ''.join(cells)
keys=['1','2','3','4','5','6','7','8','9','A','0','B']
keypad=''
for i,k in enumerate(keys):
    cx=121+(i%3)*10.5; cy=74+(i//3)*9
    cls=' class="k k%d"'%(1 if k=='A' else 2) if k in ('A','2') else ''
    keypad+=f'<rect{cls} x="{cx}" y="{cy}" width="8" height="6.4" rx="1.6" fill="#3a4441"/><text x="{cx+4}" y="{cy+4.6}" font-size="4" font-weight="700" text-anchor="middle" fill="#dfe6e3">{k}</text>'
front=f'''<svg viewBox="0 0 {W} {H}" aria-hidden="true">
  <defs>
    <linearGradient id="fBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a312f"/><stop offset=".55" stop-color="#1d2321"/><stop offset="1" stop-color="#151a19"/></linearGradient>
    <linearGradient id="fSign" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d4b40"/><stop offset=".5" stop-color="#2f7a63"/><stop offset="1" stop-color="#1d4b40"/></linearGradient>
    <linearGradient id="fChrome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eeec"/><stop offset=".5" stop-color="#8c9693"/><stop offset="1" stop-color="#cfd6d4"/></linearGradient>
    <linearGradient id="fFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0f0e" stop-opacity=".55"/><stop offset="1" stop-color="#0b0f0e" stop-opacity=".85"/></linearGradient>
  </defs>
  <path fill-rule="evenodd" fill="url(#fBody)" d="M6 0 H{W-6} Q{W} 0 {W} 6 V{H} H0 V6 Q0 0 6 0 Z M{WX0+4} {WY0} H{WX1-4} Q{WX1} {WY0} {WX1} {WY0+4} V{WY1-4} Q{WX1} {WY1} {WX1-4} {WY1} H{WX0+4} Q{WX0} {WY1} {WX0} {WY1-4} V{WY0+4} Q{WX0} {WY0} {WX0+4} {WY0} Z M{BX0} {BY0} H{BX1} V{BY1} H{BX0} Z"/>
  <rect x="{WX0-1.2}" y="{WY0-1.2}" width="{WX1-WX0+2.4}" height="{WY1-WY0+2.4}" rx="5" fill="none" stroke="url(#fChrome)" stroke-width="1.6"/>
  <rect x="6" y="7" width="{W-12}" height="29" rx="4" fill="#fffdf8"/>
  <rect x="6" y="7" width="{W-12}" height="10" rx="4" fill="#ffffff"/>
  <rect x="6" y="33" width="{W-12}" height="3" rx="1.5" fill="#e8e1d2"/>
  <image href="/brand/valencia-nutrition.webp" x="{W/2-36}" y="9" width="72" height="25" preserveAspectRatio="xMidYMid meet"/>
  <rect x="117" y="44" width="37" height="144" rx="4" fill="#161b1a" stroke="#2f3835" stroke-width=".8"/>
  <rect x="120" y="48" width="31" height="18" rx="2" fill="#07140f" stroke="#33413c" stroke-width=".6"/>
  <text class="d1" x="135.5" y="59.5" font-size="5.6" font-weight="800" text-anchor="middle" fill="#7dffb4" font-family="ui-monospace,monospace">SELECT</text>
  <text class="d2" x="135.5" y="59.5" font-size="5.6" font-weight="800" text-anchor="middle" fill="#c9ec5e" font-family="ui-monospace,monospace">B2 ✓</text>
  {keypad}
  <rect x="121" y="112" width="29" height="30" rx="3" fill="#262e2c"/>
  <g fill="none" stroke="#c9ec5e" stroke-width="1" stroke-linecap="round"><path d="M131 121 q3 6 0 12"/><path d="M134.5 119 q4 8 0 16"/><path d="M138 117 q5 10 0 20"/></g>
  <rect x="121" y="146" width="29" height="26" rx="2" fill="#f4f6f5"/>
  <g fill="#15201c">{qr()}</g>
  <text x="135.5" y="179" font-size="4.2" font-weight="800" text-anchor="middle" fill="#9fb3ad">SCAN · UPI</text>
  <rect x="127" y="182" width="17" height="3" rx="1.5" fill="#0b0f0e"/>
  <rect x="{BX0-2}" y="{BY0-2}" width="{BX1-BX0+4}" height="{BY1-BY0+4}" rx="3" fill="none" stroke="url(#fChrome)" stroke-width="1.4"/>
  <rect x="{BX0}" y="{BY0}" width="{BX1-BX0}" height="{BY1-BY0}" fill="url(#fFlap)"/>
  <text x="{(BX0+BX1)/2}" y="{BY0+15}" font-size="5" font-weight="800" text-anchor="middle" fill="#ffffff55" letter-spacing="1.5">PUSH</text>
  <rect x="0" y="{H-12}" width="{W}" height="12" fill="#0e1211"/>
  <g fill="#232a28">{''.join(f'<rect x="{14+i*9}" y="{H-8}" width="6" height="3" rx="1"/>' for i in range(15))}</g>
  <rect x="2" y="2" width="1.5" height="{H-16}" rx=".7" fill="#ffffff14"/>
</svg>'''
# price-tag lips just behind the glass
tags=''
for r,y in enumerate(SH):
    tags+=f'<rect x="{WX0}" y="{y}" width="{WX1-WX0}" height="5" fill="#d9e0de"/>'
    for i,cx in enumerate(COLS):
        tags+=f'<text x="{cx}" y="{y+3.7}" font-size="2.9" font-weight="800" text-anchor="middle" fill="#2a312f">{"ABCD"[r]}{i+1}</text>'
lips=f'<svg viewBox="0 0 {W} {H}" aria-hidden="true">{tags}</svg>'
drop_svg=f'<img src="/preloader/{PRODUCTS[DROP[0]][0]}.webp" alt="" draggable="false">'
dx,dy=COLS[1]-CANW/2, SH[1]-6-CANH  # drop element box in box px
fall=(BY1-4)-(SH[1]-6)    # bottle bottom from shelf to bin floor

shelves=''.join(f'<div class="f sh" style="top:{y-16}px"></div>' for y in SH)
html=f'''    <div id="boot" role="status" aria-label="Loading VendTech24">
      <div class="b">
        <div class="scene" aria-hidden="true">
          <div class="stage">
            <div class="floor"><i></i></div>
            <div class="box">
              <div class="f back"></div><div class="f left"></div><div class="f right"></div><div class="f top"></div><div class="f bottom"></div>
              <div class="f inner">{interior}</div>
              <div class="f wall wl"></div><div class="f wall wr"></div><div class="f wall wt"></div>
              {shelves}
              <div class="drop3"><div class="dp">{drop_svg}</div></div>
              <div class="f lips">{lips}</div>
              <div class="f front">{front}</div>
              <div class="f glass"></div>
            </div>
          </div>
        </div>
        <div class="s">Stocking the shelves…</div>
        <div class="t"><i></i></div>
      </div>
    </div>
    <img id="boot-logo" src="/brand/valencia-nutrition.webp" alt="" width="480" height="167" decoding="sync">
'''
css=f'''    <style>
      /* 3D preloader (renders before any JS): a realistic vending machine built from CSS-3D planes — front panel with the
         window and pickup bin cut out, a recessed interior (back wall, side walls, shelf trays, coils, products), price lips,
         tinted glass. The vended bottle is its own 3D object. Generated by scripts/gen-preloader.py; edit there. */
      #boot{{--vb:#f6f7f3;--vb2:#dfe5df;--ink:#15201c;--muted:#66726c;--track:#1d4b401f;--bar:#1d4b40;--shadow:#0f1514;
        position:fixed;inset:0;z-index:200;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse 70% 60% at 50% 40%,var(--vb) 0%,var(--vb) 40%,var(--vb2) 100%);font-family:'Plus Jakarta Sans Variable',system-ui,sans-serif}}
      [data-theme=dark] #boot{{--vb:#1a1e1d;--vb2:#060707;--ink:#f3f1ee;--muted:#a29e98;--track:#3fae8626;--bar:#3fae86;--shadow:#000}}
      #boot .b{{display:grid;justify-items:center;gap:10px}}
      #boot .scene{{animation:vSceneIn .45s ease both;scale:1.25;margin:44px 0 34px;width:340px;height:340px;display:grid;place-items:center;perspective:1000px;perspective-origin:50% 50%}}
      #boot .stage{{position:relative;width:{W}px;height:{H}px;transform-style:preserve-3d;animation:vIn 1.15s cubic-bezier(.16,1,.3,1) both,vSway 7s ease-in-out 1.15s infinite}}
      #boot .box{{position:absolute;inset:0;transform-style:preserve-3d;animation:vBob 3.4s ease-in-out 1.15s infinite}}
      #boot .f{{position:absolute}}
      #boot svg{{display:block;width:100%;height:100%;overflow:visible}}
      #boot .front{{inset:0;transform:translateZ({ZF}px);font-family:system-ui,sans-serif}}
      #boot .inner{{inset:0;transform:translateZ({ZI}px);font-family:system-ui,sans-serif}}
      #boot .lips{{inset:0;transform:translateZ({ZF-5}px);font-family:system-ui,sans-serif}}
      #boot .glass{{left:{WX0}px;top:{WY0}px;width:{WX1-WX0}px;height:{WY1-WY0}px;border-radius:4px;overflow:hidden;transform:translateZ({ZF+.6}px);background:linear-gradient(160deg,#ffffff2e 0%,#ffffff08 38%,#9fd6c80d 60%,#ffffff1c 100%);box-shadow:inset 0 0 0 1px #ffffff26,inset 0 0 18px #00000040}}
      #boot .glass::before{{content:"";position:absolute;top:-30%;bottom:-30%;width:34%;left:-60%;background:linear-gradient(90deg,transparent,#ffffff55 45%,#ffffff22 55%,transparent);transform:skewX(-18deg);animation:vShine 3.4s ease-in-out 1.5s infinite}}
      #boot .back{{inset:0;transform:rotateY(180deg) translateZ({D//2}px);background:#121615;border-radius:6px}}
      #boot .left,#boot .right{{top:0;left:{(W-D)//2}px;width:{D}px;height:{H}px;border-radius:4px;background:linear-gradient(180deg,#ffffff12,#00000030),repeating-linear-gradient(180deg,#ffffff07 0 1px,transparent 1px 3px),linear-gradient(90deg,#252c2a,#161b1a)}}
      #boot .right{{transform:rotateY(90deg) translateZ({W//2}px)}}
      #boot .left{{transform:rotateY(-90deg) translateZ({W//2}px);background:linear-gradient(180deg,#ffffff10,#00000040),repeating-linear-gradient(180deg,#ffffff06 0 1px,transparent 1px 3px),linear-gradient(270deg,#252c2a,#131716)}}
      #boot .right::before{{content:"";position:absolute;left:0;right:0;top:7px;height:29px;background:linear-gradient(90deg,#1d4b40,#2f7a63)}}
      #boot .right::after{{content:"VALENCIA";position:absolute;left:50%;top:132px;transform:translate(-50%,-50%) rotate(-90deg);font:800 11px/1 system-ui,sans-serif;letter-spacing:.32em;color:#c9ec5e;opacity:.8;white-space:nowrap}}
      #boot .top,#boot .bottom{{left:0;top:{(H-D)//2}px;width:{W}px;height:{D}px;border-radius:5px}}
      #boot .top{{transform:rotateX(90deg) translateZ({H//2}px);background:linear-gradient(0deg,#3a4441,#2a312f)}}
      #boot .bottom{{transform:rotateX(-90deg) translateZ({H//2}px);background:#0d1110}}
      #boot .wall{{background:linear-gradient(90deg,#0f1413,#222a28)}}
      #boot .wl{{left:{WX0-16}px;top:{WY0}px;width:32px;height:{WY1-WY0}px;transform:translateZ({(ZI+ZF)//2}px) rotateY(90deg)}}
      #boot .wr{{left:{WX1-16}px;top:{WY0}px;width:32px;height:{WY1-WY0}px;transform:translateZ({(ZI+ZF)//2}px) rotateY(-90deg)}}
      #boot .wt{{left:{WX0}px;top:{WY0-16}px;width:{WX1-WX0}px;height:32px;transform:translateZ({(ZI+ZF)//2}px) rotateX(-90deg);background:linear-gradient(0deg,#e9fff4cc,#9fd6c844 30%,#1a2120 100%)}}
      #boot .sh{{left:{WX0}px;width:{WX1-WX0}px;height:32px;transform:translateZ({(ZI+ZF)//2}px) rotateX(90deg);background:linear-gradient(0deg,#5c6764,#3a4441),repeating-linear-gradient(90deg,#00000020 0 2px,transparent 2px 6px)}}
      #boot .drop3 img{{display:block;width:100%;height:100%}}
      #boot .drop3{{position:absolute;left:{dx:.2f}px;top:{dy:.2f}px;width:{CANW}px;height:{CANH}px;transform-style:preserve-3d;transform:translateZ({ZI+6}px)}}
      #boot .dp{{width:100%;height:100%;animation:vDrop 2.6s cubic-bezier(.45,0,.75,.2) 1s infinite both}}
      #boot .k1{{animation:vKey 2.6s steps(1) 1s infinite}} #boot .k2{{animation:vKey2 2.6s steps(1) 1s infinite}}
      #boot .d2{{opacity:0;animation:vD2 2.6s steps(1) 1s infinite}} #boot .d1{{animation:vD1 2.6s steps(1) 1s infinite}}
      #boot .sign{{animation:vSign 3.4s ease-in-out infinite}}
      #boot .floor{{position:absolute;left:50%;top:50%;width:300px;height:300px;margin:-150px 0 0 -150px;transform:rotateX(90deg) translateZ(-{H//2+1}px);pointer-events:none}}
      #boot .floor i{{position:absolute;inset:70px 40px;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--shadow) 55%,transparent),transparent);animation:vShadow 3.4s ease-in-out 1.15s infinite}}
      #boot .w{{display:flex;overflow:hidden;padding:2px 0;font-weight:750;font-size:24px;letter-spacing:-.02em;color:var(--ink)}}
      #boot .w span{{display:inline-block;animation:vLetter .8s cubic-bezier(.16,1,.3,1) both}}
      #boot .s{{font-size:12px;font-weight:500;color:var(--muted);animation:vFade .6s ease .9s both}}
      #boot .t{{width:150px;height:3px;margin-top:4px;border-radius:3px;background:var(--track);overflow:hidden;animation:vFade .6s ease 1s both}}
      #boot .t i{{display:block;height:100%;width:40%;border-radius:3px;background:var(--bar);animation:vBar 1.2s cubic-bezier(.65,0,.35,1) infinite}}
      #boot.is-exit{{animation:vOut .5s ease .8s forwards}}
      #boot.is-exit .stage{{animation:vDive 1.15s cubic-bezier(.7,0,.2,1) forwards}}
      #boot.is-exit .box{{animation:none}}
      #boot.is-exit .floor,#boot.is-exit .w,#boot.is-exit .s,#boot.is-exit .t{{transition:opacity .35s ease;opacity:0}}
      #boot.is-quick{{transition:opacity .3s ease;opacity:0}}
      @keyframes vSceneIn{{from{{opacity:0}}}}
      @keyframes vIn{{0%{{transform:translateZ(-900px) translateY(60px) rotateY(-200deg) rotateX(18deg)}}100%{{transform:translateZ(0) rotateX(-14deg) rotateY(-34deg)}}}}
      @keyframes vSway{{0%,100%{{transform:rotateX(-14deg) rotateY(-34deg)}}50%{{transform:rotateX(-9deg) rotateY(-14deg)}}}}
      @keyframes vBob{{50%{{transform:translateY(-6px)}}}}
      @keyframes vDive{{0%{{transform:rotateX(-14deg) rotateY(-34deg)}}38%{{transform:translate({W/2-(WX0+WX1)/2:.0f}px,{H/2-(WY0+WY1)/2:.0f}px) rotateX(0) rotateY(0) translateZ(-40px)}}100%{{transform:translate({W/2-(WX0+WX1)/2:.0f}px,{H/2-(WY0+WY1)/2:.0f}px) rotateX(0) rotateY(0) translateZ(950px)}}}}
      @keyframes vOut{{to{{opacity:0;visibility:hidden}}}}
      @keyframes vShadow{{50%{{transform:scale(.9);opacity:.75}}}}
      @keyframes vShine{{0%,45%{{left:-60%}}80%,100%{{left:130%}}}}
      @keyframes vDrop{{0%,26%{{transform:translate3d(0,0,0) rotateX(0)}}40%{{transform:translate3d(0,-1px,20px) rotateX(-8deg)}}44%{{transform:translate3d(0,2px,22px) rotateX(-14deg)}}64%{{transform:translate3d(0,{fall}px,20px) rotateX(-80deg)}}67%{{transform:translate3d(0,{fall-3}px,20px) rotateX(-90deg)}}70%,84%{{transform:translate3d(0,{fall}px,20px) rotateX(-90deg);opacity:1}}88%{{transform:translate3d(0,{fall}px,20px) rotateX(-90deg);opacity:0}}89%{{transform:translate3d(0,0,0) scale(.4);opacity:0}}100%{{transform:translate3d(0,0,0) scale(1);opacity:1}}}}
      @keyframes vKey{{0%,8%{{fill:#3a4441}}8%,16%{{fill:#c9ec5e}}16%,100%{{fill:#3a4441}}}}
      @keyframes vKey2{{0%,16%{{fill:#3a4441}}16%,24%{{fill:#c9ec5e}}24%,100%{{fill:#3a4441}}}}
      @keyframes vD1{{0%,24%{{opacity:1}}24%,80%{{opacity:0}}80%,100%{{opacity:1}}}}
      @keyframes vD2{{0%,24%{{opacity:0}}24%,80%{{opacity:1}}80%,100%{{opacity:0}}}}
      @keyframes vSign{{50%{{opacity:.82}}}}
      @keyframes vLetter{{from{{transform:translateY(110%) rotate(8deg);opacity:0}}}}
      @keyframes vFade{{from{{opacity:0;transform:translateY(6px)}}}}
      @keyframes vBar{{0%{{transform:translateX(-100%)}}100%{{transform:translateX(260%)}}}}
      @media (max-width:480px){{#boot .scene{{scale:.92;margin:16px 0}}}} @media (max-height:640px){{#boot .scene{{scale:.95;margin:0}}}}
      @media (prefers-reduced-motion:reduce){{#boot *,#boot.is-exit{{animation:none!important}}#boot .stage{{transform:rotateX(-12deg) rotateY(-26deg)}}#boot .d2{{opacity:0}}}}
      /* logo moment: appears at the centre as the camera dives, then flies to the app's brand slot (main.tsx sets --tx/--ty/--ts) */
      #boot-logo{{position:fixed;left:0;top:0;z-index:210;width:300px;height:auto;pointer-events:none;opacity:0;transform-origin:0 0;
        transform:translate3d(calc(50vw - 150px),calc(50vh - 52px),0) scale(.62);will-change:transform,opacity;backface-visibility:hidden}}
      #boot-logo.is-in{{transition:opacity .5s ease,transform .7s cubic-bezier(.16,1,.3,1);opacity:1;transform:translate3d(calc(50vw - 150px),calc(50vh - 52px),0) scale(1)}}
      #boot-logo.is-fly{{transition:transform .95s cubic-bezier(.65,0,.25,1),opacity .2s ease;opacity:1;transform:translate3d(var(--tx),var(--ty),0) scale(var(--ts))}}
      #boot-logo.is-gone{{transition:opacity .25s ease;opacity:0}}
      html.vt-brand-pending [data-brand-target]{{visibility:hidden}}
      #boot.is-exit .stage{{will-change:transform}}
      /* app reveal after the dive: the shell zooms in from slightly large (transform + opacity only: compositor-friendly) */
      html.vt-reveal #root{{animation:vRoot 1s cubic-bezier(.16,1,.3,1) both}}
      @keyframes vRoot{{from{{opacity:0;transform:scale(1.06)}}to{{opacity:1;transform:none}}}}
      @media (prefers-reduced-motion:reduce){{html.vt-reveal #root{{animation:none}}#boot-logo{{display:none}}}}
    </style>
'''
path=sys.argv[1]; s=open(path).read()
pre='    <link rel="preload" as="image" href="/brand/valencia-nutrition.webp">\n'+''.join(f'    <link rel="preload" as="image" href="/preloader/{n}.webp">\n' for n,_ in PRODUCTS)
s=re.sub(r'    <link rel="preload" as="image"[^\n]*\n','',s)
s=s.replace('    <style>\n      /*', pre+'    <style>\n      /*',1)
i=s.index('    <style>\n      /*'); j=s.index('    </style>\n  </head>')+len('    </style>\n')
s=s[:i]+css+s[j:]
a=s.index('    <div id="boot"'); b=s.index('    <div id="root">')
s=s[:a]+html+s[b:]
open(path,'w').write(s)
print('ok', len(s))
