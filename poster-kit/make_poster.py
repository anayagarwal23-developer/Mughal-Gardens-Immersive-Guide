# Builds poster.html: an A4 print poster with a flat, screen-printed plan of the garden.
# The plan uses the same measurements as js/garden.js, so the map matches the 3D model.
# Run from the repository root:  python3 poster-kit/make_poster.py
import math
import qrcode

URL = 'https://mughal-gardens-immersive-guide.vercel.app/'

# inks
PAPER = '#f1e7d3'
RED = '#c8462c'      # sandstone
TEAL = '#1d6b74'     # water
GREEN = '#4f7d3a'    # beds
DEEP = '#2b4a2a'     # trees
INK = '#231d1a'      # text
SAND = '#e3c99c'     # paths

# ---------- the garden plan, in metres (x across, z down the page, tomb at the top) ----------
W = dict(x0=-58.4, x1=58.4, z0=-90.4, z1=60.4)
BED_X = [[5, 27], [30, 52]]
BED_Z = [[-50, -29], [-26, -5], [5, 27], [30, 52]]
QF = [[28.5, -27.5], [-28.5, -27.5], [28.5, 28.5], [-28.5, 28.5]]
TER = dict(x0=-32, x1=32, z0=-90.4, z1=-58)
TZ, TH = -75, 10

def rect(x0, x1, z0, z1, fill, extra=''):
    return f'<rect x="{x0:.2f}" y="{z0:.2f}" width="{x1 - x0:.2f}" height="{z1 - z0:.2f}" fill="{fill}" {extra}/>'

def octagon(cx, cz, r, fill, extra=''):
    pts = ' '.join(f'{cx + r * math.cos(math.pi / 8 + i * math.pi / 4):.2f},{cz + r * math.sin(math.pi / 8 + i * math.pi / 4):.2f}' for i in range(8))
    return f'<polygon points="{pts}" fill="{fill}" {extra}/>'

def paved(x, z):
    return (abs(x) < 10.4 and abs(z) < 10.4) or any(math.hypot(x - qx, z - qz) < 4.2 for qx, qz in QF)

beds = []
for sx in (1, -1):
    for a, b in BED_X:
        x0, x1 = (a, b) if sx > 0 else (-b, -a)
        for z0, z1 in BED_Z:
            beds.append((x0, x1, z0, z1))

plan = []
# walls and ground
plan.append(rect(W['x0'] - 1.6, W['x1'] + 1.6, W['z0'] - 1.6, W['z1'] + 1.6, RED))
plan.append(rect(W['x0'], W['x1'], W['z0'], W['z1'], SAND))
# terrace: a halftone tint of the sandstone ink
plan.append(rect(TER['x0'], TER['x1'], TER['z0'], TER['z1'], 'url(#tint)'))
plan.append(rect(TER['x0'], TER['x1'], TER['z0'], TER['z1'], 'none', f'stroke="{RED}" stroke-width="0.7"'))
for i in range(9):  # steps
    z = TER['z1'] + i * 6 / 9
    plan.append(f'<line x1="-5" x2="5" y1="{z:.2f}" y2="{z:.2f}" stroke="{RED}" stroke-width="0.35"/>')
plan.append(rect(-5, 5, TER['z1'], TER['z1'] + 6, 'none', f'stroke="{RED}" stroke-width="0.5"'))
# beds with flower borders and fruit trees
for x0, x1, z0, z1 in beds:
    plan.append(rect(x0, x1, z0, z1, GREEN))
    plan.append(rect(x0 + 0.9, x1 - 0.9, z0 + 0.9, z1 - 0.9, 'none', f'stroke="{RED}" stroke-width="0.55" stroke-dasharray="0.35 0.75"'))
    x = x0 + 5.5
    while x < x1 - 4:
        z = z0 + 5.5
        while z < z1 - 4:
            if not paved(x, z):
                plan.append(f'<circle cx="{x:.2f}" cy="{z:.2f}" r="2.1" fill="{DEEP}"/>')
            z += 5.5
        x += 5.5
# cypress rows along the water
for z in range(-48, 53, 6):
    if abs(z) > 8:
        for x in (-6.8, 6.8):
            plan.append(f'<circle cx="{x}" cy="{z}" r="1.15" fill="{DEEP}"/>')
for x in range(-50, 51, 6):
    if abs(x) > 11:
        for z in (-6.8, 6.8):
            plan.append(f'<circle cx="{x}" cy="{z}" r="1.15" fill="{DEEP}"/>')
# paving round the pools, cutting into the bed corners
plan.append(rect(-10, 10, -10, 10, SAND))
for qx, qz in QF:
    plan.append(octagon(qx, qz, 3.95, SAND))
# water: channels, the central pool and four small pools
plan.append(rect(-1.2, 1.2, -52, W['z1'] - 2, TEAL))
plan.append(rect(W['x0'] + 2, W['x1'] - 2, -1.2, 1.2, TEAL))
plan.append(rect(-7.6, 7.6, -7.6, 7.6, PAPER))
plan.append(rect(-7, 7, -7, 7, TEAL))
plan.append(f'<circle cx="0" cy="0" r="1.6" fill="{PAPER}"/>')
for qx, qz in QF:
    plan.append(octagon(qx, qz, 2.3, TEAL, f'stroke="{PAPER}" stroke-width="0.6"'))
# the tomb, with its dome and corner chhatris
plan.append(rect(-TH - 1.2, TH + 1.2, TZ - TH - 1.2, TZ + TH + 1.2, RED))
plan.append(f'<circle cx="0" cy="{TZ}" r="7.4" fill="{PAPER}"/>')
plan.append(f'<circle cx="0" cy="{TZ}" r="5.2" fill="none" stroke="{RED}" stroke-width="0.5"/>')
plan.append(f'<circle cx="0" cy="{TZ}" r="0.9" fill="{RED}"/>')
for sx in (-1, 1):
    for sz in (-1, 1):
        plan.append(f'<circle cx="{sx * 8.4}" cy="{TZ + sz * 8.4}" r="1.6" fill="{PAPER}"/>')
for dx, dz in ((0, 1), (0, -1), (1, 0), (-1, 0)):  # doorways
    plan.append(rect(-1.7 if dx == 0 else (TH - 0.2 if dx > 0 else -TH - 1.4), 1.7 if dx == 0 else (TH + 1.4 if dx > 0 else -TH + 0.2),
                     (TZ + TH - 0.2 if dz > 0 else TZ - TH - 1.4) if dz else TZ - 1.7, (TZ + TH + 1.4 if dz > 0 else TZ - TH + 0.2) if dz else TZ + 1.7, PAPER))
# corner towers and the gateway
for x in (W['x0'] - 0.8, W['x1'] + 0.8):
    for z in (W['z0'] - 0.8, W['z1'] + 0.8):
        plan.append(octagon(x, z, 3.3, RED))
        plan.append(f'<circle cx="{x}" cy="{z}" r="1.5" fill="{PAPER}"/>')
gz = W['z1'] + 0.8
plan.append(rect(-11, 11, gz - 5, gz + 5, RED))
plan.append(rect(-3.5, 3.5, gz - 5.2, gz + 5.2, SAND))
for sx in (-1, 1):
    plan.append(f'<circle cx="{sx * 9.2}" cy="{gz}" r="1.4" fill="{PAPER}"/>')

# ---------- page layout (mm) ----------
VB = (-64, -95, 128, 163)          # plan viewBox in metres
PX, PY, PW = 36, 15, 138           # where the plan sits on the page
S = PW / VB[2]
def page(x, z):
    return PX + (x - VB[0]) * S, PY + (z - VB[1]) * S
PH = VB[3] * S

# map labels with leader lines
labels = [
    # text lines, point on the plan, side of the page
    (['THE TOMB'], (11.2, TZ - 4), 'r'),
    (['TERRACE', '&amp; STEPS'], (5, -55), 'r'),
    (['HAUZ,', 'THE CENTRAL', 'POOL'], (7.3, 2), 'r'),
    (['FOUNTAIN'], (30.8, 28.5), 'r'),
    (['FRUIT TREES', '&amp; FLOWERS'], (-21, -17), 'l'),
    (['CYPRESS', 'AVENUE'], (-6.8, 34), 'l'),
    (['WATER', 'CHANNEL'], (-45, 0), 'l'),
    (['YOU START', 'HERE'], (-3.5, gz + 2), 'l'),
]
lab = []
left_edge, right_edge = PX - 1.5, PX + PW + 1.5
for lines, (lx, lz), side in labels:
    px, py = page(lx, lz)
    ty = py + 0.9 - (len(lines) - 1) * 1.6   # centre the block on the point
    if side == 'r':
        ax, anchor, lx0 = right_edge + 1.2, 'start', right_edge
    else:
        ax, anchor, lx0 = left_edge - 1.2, 'end', left_edge
    lab.append(f'<line x1="{lx0:.1f}" y1="{py:.1f}" x2="{px:.1f}" y2="{py:.1f}" stroke="{INK}" stroke-width="0.25"/>')
    lab.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="0.75" fill="{INK}"/>')
    for k, l in enumerate(lines):
        lab.append(f'<text x="{ax:.1f}" y="{ty + k * 3.2:.1f}" text-anchor="{anchor}" class="lab">{l}</text>')

# QR code as crisp vector squares
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0)
q.add_data(URL); q.make(fit=True)
m = q.get_matrix(); n = len(m)
QS, QX, QY = 44, 148.5, 216
cell = QS / n
qr = ''.join(f'M{QX + c * cell:.3f},{QY + r * cell:.3f}h{cell:.3f}v{cell:.3f}h-{cell:.3f}z' for r in range(n) for c in range(n) if m[r][c])

svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" width="210mm" height="297mm">
  <defs>
    <pattern id="tint" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
      <circle cx="0.8" cy="0.8" r="0.42" fill="{RED}"/>
    </pattern>
    <filter id="wobble" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4"/>
      <feDisplacementMap in="SourceGraphic" scale="0.55"/>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="2" seed="9" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.14  0 0 0 0 0.11  0 0 0 0 0.09  0 0 0 -1.4 0.82"/>
    </filter>
  </defs>
  <rect width="210" height="297" fill="{PAPER}"/>

  <text x="14" y="12.5" class="small">MUGHAL GARDEN / 3D WALK-THROUGH</text>
  <text x="196" y="12.5" class="small" text-anchor="end">SCAN THE CODE BELOW</text>

  <g transform="translate({PX} {PY}) scale({S:.5}) translate({-VB[0]} {-VB[1]})" filter="url(#wobble)">
    {''.join(plan)}
  </g>
  <g>{''.join(lab)}</g>
  <g transform="translate({PX + PW - 20 * S:.2f} {PY + PH + 3})">
    <rect x="0" y="0" width="{10 * S:.2f}" height="1.1" fill="{INK}"/><rect x="{10 * S:.2f}" y="0" width="{10 * S:.2f}" height="1.1" fill="none" stroke="{INK}" stroke-width="0.25"/>
    <text x="0" y="4.4" class="small">0</text><text x="{20 * S:.2f}" y="4.4" class="small" text-anchor="end">20 M</text>
  </g>
  <text x="{PX + PW - 20 * S - 3:.2f}" y="{PY + PH + 4.1:.1f}" text-anchor="end" class="small">PLAN OF THE GARDEN</text>

  <text x="13" y="224" class="title">Walk the</text>
  <text x="13" y="244" class="title"><tspan fill="{RED}">garden.</tspan></text>
  <text x="14" y="256" class="body">A charbagh, the four-part Mughal garden, rebuilt in 3D.</text>
  <text x="14" y="261.4" class="body">Take the 6-minute narrated tour, or wander off on your own:</text>
  <text x="14" y="266.8" class="body">tap a path to walk it, climb the steps into the tomb,</text>
  <text x="14" y="272.2" class="body">tap any rose or orange tree to find out what it is.</text>

  <text x="{QX + QS / 2}" y="{QY + QS + 8}" text-anchor="middle" class="small">POINT YOUR PHONE CAMERA HERE</text>

  <line x1="14" x2="196" y1="281" y2="281" stroke="{INK}" stroke-width="0.3"/>
  <text x="14" y="286" class="small">FREE · NO APP · ANY PHONE</text>
  <text x="196" y="286" class="small" text-anchor="end">MUGHAL-GARDENS-IMMERSIVE-GUIDE.VERCEL.APP</text>

  <rect width="210" height="297" filter="url(#grain)" style="mix-blend-mode:multiply" opacity="0.5"/>
  <!-- the code goes on top of the grain so it stays crisp for phone cameras -->
  <rect x="{QX - 4.5}" y="{QY - 4.5}" width="{QS + 9}" height="{QS + 9}" fill="#fffaf0"/>
  <path d="{qr}" fill="{INK}"/>
</svg>'''

html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Poster: Walk the garden</title>
<!-- generated by poster-kit/make_poster.py: edit that, not this -->
<style>
  @font-face {{ font-family: "Bricolage"; src: url("poster-kit/fonts/BricolageGrotesque-ExtraBold.ttf"); font-weight: 800; }}
  @font-face {{ font-family: "Plex Mono"; src: url("poster-kit/fonts/IBMPlexMono-Medium.ttf"); font-weight: 500; }}
  @font-face {{ font-family: "Plex Mono"; src: url("poster-kit/fonts/IBMPlexMono-Regular.ttf"); font-weight: 400; }}
  @page {{ size: A4 portrait; margin: 0; }}
  html, body {{ margin: 0; background: #bbb; }}
  body {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
  svg {{ display: block; margin: 0 auto; background: {PAPER}; }}
  @media screen {{ svg {{ margin: 10mm auto; box-shadow: 0 4px 30px rgba(0,0,0,.25); }} }}
  .title {{ font-family: "Bricolage", sans-serif; font-weight: 800; font-size: 23px; letter-spacing: -0.6px; fill: {INK}; }}
  .body {{ font-family: "Plex Mono", monospace; font-weight: 400; font-size: 3.35px; fill: {INK}; }}
  .small {{ font-family: "Plex Mono", monospace; font-weight: 500; font-size: 2.55px; letter-spacing: 0.25px; fill: {INK}; }}
  .lab {{ font-family: "Plex Mono", monospace; font-weight: 500; font-size: 2.45px; letter-spacing: 0.15px; fill: {INK}; }}
</style>
</head>
<body>
{svg}
</body>
</html>
'''
open('poster.html', 'w').write(html)
print('poster.html written,', n, 'x', n, 'QR modules')
