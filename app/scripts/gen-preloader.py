# Generates the realistic 3D vending-machine preloader (markup + CSS) and splices it into app/index.html.
# Run: npm run gen:preloader. Geometry is in box pixels (W x H x D); z grows toward the viewer.
import re, random, sys
random.seed(24)
W,H,D=160,240,80; ZF=40; ZI=8            # front panel z, interior back wall z
WX0,WY0,WX1,WY1=12,44,112,188            # window
BX0,BY0,BX1,BY1=20,198,104,222           # pickup bin
SH=[80,116,152,188]                      # shelf surfaces (4 trays)
COLS=[22,41,60,79,98]                    # 5 columns
DEPTHS=[32,24,16]                        # three cans deep in every spiral (front → back)
CANW,CANH=10.6,30.3                      # real can cut-outs (aspect 0.35) from drinkvalencia.com, /preloader/
PRODUCTS=[('bootea','BOO TEA'),('ginger-ale','GINGER ALE'),('lime-leezure','LIME LEEZURE'),('roar-classic','ROAR')]
DROP=(1,1)                               # tray B, column 2: the vended can (front one)
LOGO=dict(x=W/2-36, y=9, w=72, h=25)     # Valencia logo on the header sign (main.tsx zooms into it)

def row_plane(r, z):
    """One tray, one depth: five cans standing in their coil loops."""
    y=SH[r]; out=[]
    for i,cx in enumerate(COLS):
        if (r,i)==DROP and z==DEPTHS[0]: 
            out.append(f'<ellipse cx="{cx}" cy="{y-1.6}" rx="6.4" ry="1.9" fill="none" stroke="#a9b3b0" stroke-width=".7"/>'); continue
        out.append(f'<ellipse cx="{cx}" cy="{y-1.6}" rx="6.4" ry="1.9" fill="none" stroke="#5f6a67" stroke-width=".7"/>')
        out.append(f'<image href="/preloader/{PRODUCTS[r][0]}.webp" x="{cx-CANW/2:.2f}" y="{y-1-CANH:.2f}" width="{CANW}" height="{CANH}" preserveAspectRatio="xMidYMax meet"/>')
        out.append(f'<path d="M{cx-6.4} {y-1.6} a6.4 1.9 0 0 0 12.8 0" fill="none" stroke="#c3ccc9" stroke-width=".8"/>')  # coil front half in front of the can
    shade = {32:0, 24:.28, 16:.5}[z]
    if shade: out.append(f'<rect x="{WX0}" y="{y-36}" width="{WX1-WX0}" height="36" fill="#0b100f" opacity="{shade}"/>')
    return f'<div class="f row" style="transform:translateZ({z}px)"><svg viewBox="0 0 {W} {H}" aria-hidden="true">{"".join(out)}</svg></div>'

interior=f"""<svg viewBox="0 0 {W} {H}" aria-hidden="true">
  <defs><linearGradient id="iBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3533"/><stop offset=".25" stop-color="#1c2422"/><stop offset="1" stop-color="#121816"/></linearGradient>
  <radialGradient id="iLed" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#e9fff4" stop-opacity=".5"/><stop offset="1" stop-color="#e9fff4" stop-opacity="0"/></radialGradient></defs>
  <rect x="{WX0}" y="{WY0}" width="{WX1-WX0}" height="{WY1-WY0}" fill="url(#iBg)"/>
  <rect x="{WX0}" y="{WY0}" width="{WX1-WX0}" height="70" fill="url(#iLed)"/>
  <rect x="{BX0}" y="{BY0-4}" width="{BX1-BX0}" height="{BY1-BY0+4}" fill="#0b0f0e"/>
</svg>"""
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
  <image class="signlogo" href="/brand/valencia-nutrition@2x.webp" x="{LOGO['x']}" y="{LOGO['y']}" width="{LOGO['w']}" height="{LOGO['h']}" preserveAspectRatio="xMidYMid meet"/>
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
        tags+=f'<rect x="{cx-5}" y="{y+.8}" width="10" height="3.4" rx=".6" fill="#ffffff"/><text x="{cx}" y="{y+3.4}" font-size="2.6" font-weight="800" text-anchor="middle" fill="#2a312f">{"ABCD"[r]}{i+1}</text>'
lips=f'<svg viewBox="0 0 {W} {H}" aria-hidden="true">{tags}</svg>'
drop_svg=f'<img src="/preloader/{PRODUCTS[DROP[0]][0]}.webp" alt="" draggable="false">'
dx,dy=COLS[DROP[1]]-CANW/2, SH[DROP[0]]-1-CANH  # drop element box in box px
fall=(BY1-4)-(SH[DROP[0]]-1)    # can bottom from tray to bin floor

shelves=''.join(f'<div class="f sh" style="top:{y-14.5}px"></div>' for y in SH)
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
              {''.join(row_plane(r,z) for z in DEPTHS[::-1] for r in range(4))}
              <div class="drop3"><div class="dp">{drop_svg}</div></div>
              <div class="f lips">{lips}</div>
              <div class="f front">{front}</div>
              <div class="f glass"></div>
            </div>
          </div>
        </div>
        <div class="s">Stocking the shelves…</div>
        <div class="t"><i></i></div>
        <div class="k">Tap or press any key to skip</div>
      </div>
    </div>
    <img id="boot-logo" src="/brand/valencia-nutrition@2x.webp" alt="" width="480" height="167" decoding="sync">
'''
css=f'''    <style>
      /* 3D preloader (renders before any JS): a realistic vending machine built from CSS-3D planes — front panel with the
         window and pickup bin cut out, a recessed interior (back wall, side walls, shelf trays, coils, products), price lips,
         tinted glass. The vended bottle is its own 3D object. Generated by scripts/gen-preloader.py; edit there. */
      #boot .row{{inset:0}}
      #boot{{--vb:#f6f7f3;--vb2:#dfe5df;--ink:#15201c;--muted:#66726c;--track:#1d4b401f;--bar:#1d4b40;--shadow:#0f1514;
        position:fixed;inset:0;z-index:200;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse 70% 60% at 50% 40%,var(--vb) 0%,var(--vb) 40%,var(--vb2) 100%);font-family:'Plus Jakarta Sans Variable',system-ui,sans-serif}}
      [data-theme=dark] #boot{{--vb:#1a1e1d;--vb2:#060707;--ink:#f3f1ee;--muted:#a29e98;--track:#3fae8626;--bar:#3fae86;--shadow:#000}}
      #boot .b{{display:contents}}
      #boot .s{{position:absolute;left:0;right:0;bottom:calc(max(5vh,24px) + 16px);text-align:center}}
      #boot .t{{position:absolute;left:50%;bottom:max(5vh,24px);margin-left:-75px}}
      #boot .scene{{position:absolute;left:50%;top:46%;margin:-170px 0 0 -170px;animation:vSceneIn .45s ease both;scale:var(--boot-scale,1.25);width:340px;height:340px;display:grid;place-items:center;perspective:1000px;perspective-origin:50% 50%}}
      #boot .stage{{position:relative;width:{W}px;height:{H}px;transform-style:preserve-3d;animation:vIn 1.15s cubic-bezier(.16,1,.3,1) both,vSway 7s ease-in-out 1.15s infinite}}
      #boot .box{{position:absolute;inset:0;transform-style:preserve-3d;animation:vBob 3.4s ease-in-out 1.15s infinite}}
      #boot .f{{position:absolute}}
      #boot svg{{display:block;width:100%;height:100%;overflow:visible}}
      #boot .front{{inset:0;transform:translateZ({ZF}px);font-family:system-ui,sans-serif}}
      #boot .inner{{inset:0;transform:translateZ({ZI}px);font-family:system-ui,sans-serif}}
      #boot .lips{{inset:0;transform:translateZ({ZF-5}px);font-family:system-ui,sans-serif}}
      #boot .glass{{left:{WX0}px;top:{WY0}px;width:{WX1-WX0}px;height:{WY1-WY0}px;border-radius:4px;overflow:hidden;transform:translateZ({ZF+.6}px);background:linear-gradient(160deg,#ffffff2e 0%,#ffffff08 38%,#9fd6c80d 60%,#ffffff1c 100%);box-shadow:inset 0 0 0 1px #ffffff26,inset 0 0 18px #00000040}}
      #boot .glass::before{{content:"";position:absolute;top:-30%;bottom:-30%;width:34%;left:-60%;background:linear-gradient(90deg,transparent,#ffffff55 45%,#ffffff22 55%,transparent);transform:skewX(-18deg);animation:vShine 3.4s ease-in-out 1.5s infinite}}
      #boot .scene{{will-change:transform}} /* the zoom scales the rendered view: rasterised once, no tile re-raster mid-move */
      #boot :is(.back,.left,.right,.top,.bottom){{backface-visibility:hidden}} /* outer shell faces are one-sided: skipped when facing away (also avoids a depth-sort glitch while zoomed) */
      #boot .back{{inset:0;transform:rotateY(180deg) translateZ({D//2}px);background:#121615;border-radius:6px}}
      #boot .left,#boot .right{{top:1px;left:{(W-D)//2+1}px;width:{D-2}px;height:{H-2}px;border-radius:4px;background:linear-gradient(180deg,#ffffff12,#00000030),repeating-linear-gradient(180deg,#ffffff07 0 1px,transparent 1px 3px),linear-gradient(90deg,#252c2a,#161b1a)}}
      #boot .right{{transform:rotateY(90deg) translateZ({W//2}px)}}
      #boot .left{{transform:rotateY(-90deg) translateZ({W//2}px);background:linear-gradient(180deg,#ffffff10,#00000040),repeating-linear-gradient(180deg,#ffffff06 0 1px,transparent 1px 3px),linear-gradient(270deg,#252c2a,#131716)}}
      #boot .right::before{{content:"";position:absolute;left:0;right:0;top:7px;height:29px;background:linear-gradient(90deg,#1d4b40,#2f7a63)}}
      #boot .right::after{{content:"VALENCIA";position:absolute;left:50%;top:132px;transform:translate(-50%,-50%) rotate(-90deg);font:800 11px/1 system-ui,sans-serif;letter-spacing:.32em;color:#c9ec5e;opacity:.8;white-space:nowrap}}
      #boot .top,#boot .bottom{{left:1px;top:{(H-D)//2+1}px;width:{W-2}px;height:{D-2}px;border-radius:5px}}
      #boot .top{{transform:rotateX(90deg) translateZ({H//2}px);background:linear-gradient(0deg,#3a4441,#2a312f)}}
      #boot .bottom{{transform:rotateX(-90deg) translateZ({H//2}px);background:#0d1110}}
      #boot .wall{{background:linear-gradient(90deg,#0f1413,#222a28)}}
      #boot .wl{{left:{WX0-14.5}px;top:{WY0}px;width:29px;height:{WY1-WY0}px;transform:translateZ({(ZI+ZF-3)/2}px) rotateY(90deg)}}
      #boot .wr{{left:{WX1-14.5}px;top:{WY0}px;width:29px;height:{WY1-WY0}px;transform:translateZ({(ZI+ZF-3)/2}px) rotateY(-90deg)}}
      #boot .wt{{left:{WX0}px;top:{WY0-14.5}px;width:{WX1-WX0}px;height:29px;transform:translateZ({(ZI+ZF-3)/2}px) rotateX(-90deg);background:linear-gradient(0deg,#e9fff4cc,#9fd6c844 30%,#1a2120 100%)}}
      #boot .sh{{left:{WX0}px;width:{WX1-WX0}px;height:29px;transform:translateZ({(ZI+ZF-3)/2}px) rotateX(90deg);background:linear-gradient(0deg,#5c6764,#3a4441),repeating-linear-gradient(90deg,#00000020 0 2px,transparent 2px 6px)}}
      #boot .drop3 img{{display:block;width:100%;height:100%}}
      #boot .drop3{{position:absolute;left:{dx:.2f}px;top:{dy:.2f}px;width:{CANW}px;height:{CANH}px;transform-style:preserve-3d;transform:translateZ({DEPTHS[0]}px)}}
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
      #boot.is-fade{{transition:opacity .45s ease;opacity:0}}
      #boot.is-exit .floor,#boot.is-exit .w,#boot.is-exit .s,#boot.is-exit .t{{transition:opacity .35s ease;opacity:0}}
      #boot.is-quick{{transition:opacity .3s ease;opacity:0}}
      @keyframes vSceneIn{{from{{opacity:0}}}}
      @keyframes vIn{{0%{{transform:translateZ(-900px) translateY(60px) rotateY(-200deg) rotateX(18deg)}}100%{{transform:translateZ(0) rotateX(-14deg) rotateY(-34deg)}}}}
      @keyframes vSway{{0%,100%{{transform:rotateX(-14deg) rotateY(-34deg)}}50%{{transform:rotateX(-9deg) rotateY(-14deg)}}}}
      @keyframes vBob{{50%{{transform:translateY(-6px)}}}}
      @keyframes vShadow{{50%{{transform:scale(.9);opacity:.75}}}}
      @keyframes vShine{{0%,45%{{left:-60%}}80%,100%{{left:130%}}}}
      @keyframes vDrop{{0%,26%{{transform:translate3d(0,0,0) rotateX(0)}}40%{{transform:translate3d(0,-1px,5px) rotateX(-6deg)}}44%{{transform:translate3d(0,1px,5px) rotateX(-12deg)}}64%{{transform:translate3d(0,{fall}px,4px) rotateX(-84deg)}}67%{{transform:translate3d(0,{fall-3}px,4px) rotateX(-90deg)}}70%,84%{{transform:translate3d(0,{fall}px,4px) rotateX(-90deg);opacity:1}}88%{{transform:translate3d(0,{fall}px,4px) rotateX(-90deg);opacity:0}}89%{{transform:translate3d(0,0,0) scale(.4);opacity:0}}100%{{transform:translate3d(0,0,0) scale(1);opacity:1}}}}
      @keyframes vKey{{0%,8%{{fill:#3a4441}}8%,16%{{fill:#c9ec5e}}16%,100%{{fill:#3a4441}}}}
      @keyframes vKey2{{0%,16%{{fill:#3a4441}}16%,24%{{fill:#c9ec5e}}24%,100%{{fill:#3a4441}}}}
      @keyframes vD1{{0%,24%{{opacity:1}}24%,80%{{opacity:0}}80%,100%{{opacity:1}}}}
      @keyframes vD2{{0%,24%{{opacity:0}}24%,80%{{opacity:1}}80%,100%{{opacity:0}}}}
      @keyframes vSign{{50%{{opacity:.82}}}}
      @keyframes vLetter{{from{{transform:translateY(110%) rotate(8deg);opacity:0}}}}
      @keyframes vFade{{from{{opacity:0;transform:translateY(6px)}}}}
      @keyframes vBar{{0%{{transform:translateX(-100%)}}100%{{transform:translateX(260%)}}}}
      
      @media (prefers-reduced-motion:reduce){{#boot *,#boot.is-exit{{animation:none!important}}#boot .stage{{transform:rotateX(-12deg) rotateY(-26deg)}}#boot .d2{{opacity:0}}}}
      /* logo moment: appears at the centre as the camera dives, then flies to the app's brand slot (main.tsx sets --tx/--ty/--ts) */
      #boot-logo{{--lw:300px;--lh:104.4px;position:fixed;left:0;top:0;z-index:210;width:var(--lw);height:var(--lh);pointer-events:none;opacity:0;transform-origin:0 0;
        transform:translate3d(calc(50vw - var(--lw) / 2),calc(50vh - var(--lh) / 2),0);will-change:transform,opacity;backface-visibility:hidden}}
      #boot-logo.is-on{{opacity:1}}
      #boot-logo.is-fly{{transition:transform .95s cubic-bezier(.65,0,.25,1),opacity .2s ease;opacity:1;transform:translate3d(var(--tx),var(--ty),0) scale(var(--ts))}}
      #boot-logo.is-gone{{transition:opacity .25s ease;opacity:0}}
      /* WebGL show (src/preloader/gl.ts): the CSS machine stays hidden; until the canvas fades in, the caption and bar are the frame */
      html[data-boot=gl] #boot .scene{{display:none}}
      #boot canvas.gl{{position:fixed;left:0;top:0;width:100vw;height:100vh;opacity:0;transition:opacity .6s ease}}
      #boot canvas.gl.is-on{{opacity:1}}
      #boot.is-gl .t{{transition:opacity .4s ease;opacity:0}} /* the caption tells the story (gl.ts); the bar gives way to the skip hint */
      #boot .k{{position:absolute;left:0;right:0;bottom:max(5vh,24px);text-align:center;font-size:11px;font-weight:500;letter-spacing:.02em;color:var(--muted);opacity:0;pointer-events:none}}
      #boot.is-gl .k{{transition:opacity .6s ease .8s;opacity:.8}}
      #boot.is-gl .s{{bottom:calc(max(5vh,24px) + 24px);left:50%;right:auto;translate:-50% 0;white-space:nowrap;color:var(--ink);font-size:13px;font-weight:650;padding:7px 16px;border-radius:999px;background:color-mix(in srgb,var(--vb) 88%,transparent);box-shadow:0 6px 24px -10px color-mix(in srgb,var(--shadow) 45%,transparent);backdrop-filter:blur(8px)}}
      html.vt-brand-pending [data-brand-target]{{visibility:hidden}}
      
      /* app reveal after the dive: the shell zooms in from slightly large (transform + opacity only: compositor-friendly) */
      html.vt-reveal #root{{animation:vRoot 1s cubic-bezier(.16,1,.3,1) both}}
      @keyframes vRoot{{from{{opacity:0;transform:scale(1.06)}}to{{opacity:1;transform:none}}}}
      @media (prefers-reduced-motion:reduce){{html.vt-reveal #root{{animation:none}}#boot-logo{{display:none}}}}
    </style>
'''
path=sys.argv[1]; s=open(path).read()
pre='    <link rel="preload" as="image" href="/brand/valencia-nutrition@2x.webp">\n'   # the can images (CSS) or models (WebGL) are preloaded by the pre-paint script
s=re.sub(r'    <link rel="preload" as="image"[^\n]*\n','',s)
s=s.replace('    <style>\n      /*', pre+'    <style>\n      /*',1)
i=s.index('    <style>\n      /*'); j=s.index('    </style>\n  </head>')+len('    </style>\n')
s=s[:i]+css+s[j:]
a=s.index('    <div id="boot"'); b=s.index('    <div id="root">')
s=s[:a]+html+s[b:]
open(path,'w').write(s)
print('ok', len(s))
