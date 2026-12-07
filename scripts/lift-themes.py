#!/usr/bin/env python3
"""Generate src/themes.generated.js from the yearn.css and barn.app repos.

    python3 -I scripts/lift-themes.py <path-to-yearn.css-repo> <path-to-barn.app-repo>

Both inputs are only read as text. Re-run whenever the upstream palettes change.
"""
import json, re, sys
from pathlib import Path

yearn, barn = Path(sys.argv[1]), Path(sys.argv[2])


def lum(h):
    n = int(h[1:], 16)
    c = [((n >> s) & 255) / 255 for s in (16, 8, 0)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def on(color):  # readable text color for a filled button
    return '#000000' if contrast(color, '#000000') >= contrast(color, '#ffffff') else '#ffffff'


def norm(h):
    h = h.lower()
    return '#' + ''.join(c * 2 for c in h[1:]) if len(h) == 4 else h


# ---------------------------------------------------------------- yearn
# Only themes whose *style* the timer can reproduce are lifted, not just their colors.
# Terminals: scanlines, glow, uppercase, frames, corner radius and pixel fonts all have timer equivalents.
KEEP_GROUPS = {'Barn: Terminals'}
CLASSIC = 'default mint dusk ember tide mono candy arc sharebuilder'.split()
WINTER = 'holly peppermint wintergreen evergreen yule nutcracker gingerbread aurora borealis frost snowfall'.split()
BASE = {  # yearn.css :root defaults
    '--y-bg': ('#eeeee7', '#1b1b1b'), '--y-fg': ('#000000', '#eeeee7'),
    '--y-accent': ('#0c50ff', '#5c88ff'), '--y-on-accent': ('#ffffff', '#0b0b0b'),
}
VAR = re.compile(r'(--y-[\w-]+)\s*:\s*([^;]+);')
HEX = re.compile(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b')


def pair(value):
    h = [norm(x) for x in HEX.findall(value)]
    if not h:
        return None
    return (h[0], h[1] if value.lstrip().startswith('light-dark') and len(h) > 1 else h[0])


def yearn_theme(slug, css):
    v = dict(BASE)
    root = re.search(r':root\s*\{(.*?)\n\}', css, re.S)  # first :root block only; later rules override per-component
    danger = '#fa3d1d'
    for k, val in VAR.findall(root.group(1) if root else ''):
        p = pair(val)
        if k == '--y-danger' and p:
            danger = p[0]
        elif p and k in BASE:
            v[k] = p
    serif = bool(re.search(r'--y-font-sans:[^;]*(?<!sans-)serif\s*;', css))
    group = 'Yearn: Classic' if slug in CLASSIC else 'Yearn: Winter' if slug in WINTER else 'Yearn: National Parks'
    m = re.search(r'yearn theme:\s*([^—\n*]+)', css)
    label = (m.group(1).strip() if m else slug.replace('-', ' ').title())

    def palette(i):
        acc = v['--y-accent'][i]
        return {'background': v['--y-bg'][i], 'text': v['--y-fg'][i], 'accent': acc,
                'accentText': v['--y-on-accent'][i], 'danger': danger}
    light, dark = palette(0), palette(1)
    t = {'label': label, 'group': group, 'layout': 'classic',
         'visual': {'Yearn: Classic': 'none', 'Yearn: Winter': 'dots'}.get(group, 'rings'),
         'font': 'serif' if serif else 'system', 'timeFont': 'serif' if serif else 'mono', 'timeSize': 5, **light}
    if dark != light:
        t['dark'] = dark
    return t


themes = {}
for f in sorted((yearn / 'themes').glob('*.css')):
    if f.stem.startswith('_'):
        continue
    t = yearn_theme(f.stem, f.read_text())
    if t['group'] in KEEP_GROUPS:
        themes['yearn-' + f.stem] = t

# ----------------------------------------------------------------- barn
src = (barn / 'Sources/BarnKit/Look.swift').read_text()
GROUPS = {'terminals': ('Barn: Terminals', 'mono', 'dots'), 'desktops': ('Barn: Desktops', 'system', 'stopwatch'),
          'design': ('Barn: Design', 'system', 'rings'), 'worlds': ('Barn: Worlds', 'rounded', 'hourglass'),
          'holidays': ('Barn: Holidays', 'serif', 'wave'), 'friends': ('Barn: Friends', 'rounded', 'hourglass'),
          'whimsy': ('Barn: Whimsy', 'rounded', 'fill')}
for gname, (group, font, visual) in GROUPS.items():
    if group not in KEEP_GROUPS:
        continue
    m = re.search(r'static let %s: \[Look\] = \[(.*?)\n    \]' % gname, src, re.S)
    if not m:
        continue
    for b in re.split(r'\n\s*Look\(name:', '\n' + m.group(1))[1:]:
        name = re.match(r'\s*"([^"]+)"', b).group(1)
        sk = re.search(r'skin: Skin\(background: "(#\w+)", text: "(#\w+)"', b)
        col = lambda st: (re.search(st + r': StateStyle\(color: "(#\w+)"', b) or [None, None])[1]
        if not sk:
            continue
        bg, text = norm(sk.group(1)), norm(sk.group(2))
        accent = norm(col('working') or text)
        if contrast(accent, bg) < 2:
            accent = text
        danger = norm(col('waiting') or '#ff0000')
        num = lambda f: float((re.search(f + r': ([\d.]+)', b) or [0, 0])[1])
        word = lambda f: (re.search(f + r': \.(\w+)', b) or [0, 'none'])[1]
        pixel = name == 'pocket lcd'
        themes['barn-' + re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')] = {
            'label': name, 'group': group, 'layout': 'classic', 'visual': visual,
            'font': 'pixel' if pixel else 'vt323', 'timeFont': 'pixel' if pixel else 'vt323', 'timeSize': 4 if pixel else 6,
            'scanlines': num('scanlines'), 'glow': num('glow'), 'uppercase': 'uppercase: true' in b,
            'frame': word('border'), 'frameColor': norm((re.search(r'borderColor: "(#\w+)"', b) or [0, text])[1]),
            'corner': int(num('corner')), 'hardShadow': word('shadow') == 'hard',
            'background': bg, 'text': text, 'accent': accent, 'accentText': on(accent), 'danger': danger}

out = ('// GENERATED by scripts/lift-themes.py from yearn.css and barn.app. Do not edit by hand.\n'
       'export const LIFTED_THEMES = ' + json.dumps(themes, indent=1) + ';\n')
Path('src/themes.generated.js').write_text(out)
print(len(themes), 'themes', sum(1 for t in themes.values() if 'dark' in t), 'with dark variants')
