"""Packs the game's item pictures used as icons by the calculator into assets/items.json.

Usage: python3 -I build/items.py DIR
DIR holds the pictures as the game serves them (https://pokecatch-online.app/assets/items/<name>.png and
assets/ui/<name>.png or .svg), in DIR/items/ and DIR/ui/. The game's SVG icons are pixel art made of <rect>
elements only: they are drawn here pixel by pixel (nothing else in them is read).
Each icon is cropped to its pixels and centred in a CELL x CELL square, at the game's own pixel size.
assets/items.json = { cell, cols, rows, pos: { name: [col, row] }, url: sheet as a data: URL,
                      one: { name: data: URL of that icon alone } for the icons used outside the calculator }.
"""
import base64, io, json, os, re, sys
from PIL import Image

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'items.json')
CELL = 30
# name used by the calculator -> where the picture is in the game
ICONS = {
    'vs-recorder': 'ui/vs-recorder.png',      # the calculator (Enregistreur VS)
    'box-link': 'ui/box-link.png',            # read the box again
    'master-ball': 'items/master-ball.png',   # Légendaires, capture of a legendary
    'rare-candy': 'items/rare-candy.png',     # Progresser, who to raise
    'calcium': 'ui/calcium.png',              # hit harder
    'premier-ball': 'items/premier-ball.png', # Événements
    'explorer-kit': 'ui/explorer-kit.png',    # Outils, the Underground
    'up-grade': 'items/up-grade.png',         # options
    'thunder-stone': 'items/thunder-stone.png',  # calculate, storm
    'medal-gold': 'ui/medal-gold.png',        # all tiers / all steps (a table)
    'town-map': 'ui/town-map.png',            # all my legendaries
    'kings-rock': 'items/kings-rock.png',     # the ideal team
    'ultra-ball': 'items/ultra-ball.png',     # Pokémon to go and catch
    'nav-mega': 'ui/nav-mega.png',            # Raid Méga
    'dawn-stone': 'items/dawn-stone.png',     # Arceus
    'exp-candy-m': 'items/exp-candy-m.png',   # Fabrique de bonbons
    'berry-oran': 'ui/berry-oran.png',        # Pokéblocs (made of berries)
    'protector': 'items/protector.png',       # Arceus's shield
    'pokecenter': 'ui/pokecenter.png',        # my box (the PC)
    'silph-scope': 'items/silph-scope.png',   # test a team
    'shiny-charm': 'ui/shiny-charm.png',      # shiny
    'link-cable': 'ui/link-cable.svg',        # put the team into the game
    'padlock': 'ui/padlock.svg',              # locked
    'mystery-egg': 'items/mystery-egg.png',   # Pension
    'friend-ball': 'items/friend-ball.png',   # lent by a friend
    'poke-ball': 'items/poke-ball.png',       # in the team, in the box
    'electirizer': 'items/electirizer.png',   # warning (yellow and black)
    'sun-stone': 'items/sun-stone.png',       # tip, day, sun
    'adventure-guide': 'items/adventure-guide.png',  # advice, information
    'soothe-bell': 'items/soothe-bell.png',   # already good
    'damp-rock': 'items/damp-rock.png',       # rain
    'oval-stone': 'items/oval-stone.png',     # sandstorm
    'ice-stone': 'items/ice-stone.png',       # snow, blizzard
    'magmarizer': 'items/magmarizer.png',     # ash
    'reaper-cloth': 'items/reaper-cloth.png', # fog
    'leaf-stone': 'items/leaf-stone.png',     # breeze
    'razor-fang': 'items/razor-fang.png',     # gale
    'moon-stone': 'items/moon-stone.png',     # night, full moon
    'dusk-stone': 'items/dusk-stone.png',     # new moon
}
ONE = ['vs-recorder', 'friend-ball']  # used on the game page (the 🧮 button, the banner): also alone


def svg_pixels(path):
    """Draws an SVG made only of <rect x y width height fill> (the game's pixel icons)."""
    s = open(path, encoding='utf-8').read()
    vb = re.search(r'viewBox="0 0 (\d+) (\d+)"', s)
    w, h = int(vb.group(1)), int(vb.group(2))
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for attrs in re.findall(r'<rect\b([^>]*)/?>', s):
        a = dict(re.findall(r'([a-z-]+)="([^"]*)"', attrs))
        x, y, rw, rh = (int(float(a.get(k, 0))) for k in ('x', 'y', 'width', 'height'))
        fill = a.get('fill', '#000')
        if not re.fullmatch(r'#[0-9a-fA-F]{6}', fill):
            continue
        rgb = tuple(int(fill[i:i + 2], 16) for i in (1, 3, 5))
        alpha = int(255 * float(a.get('opacity', a.get('fill-opacity', 1))))
        for yy in range(y, min(h, y + rh)):
            for xx in range(x, min(w, x + rw)):
                im.putpixel((xx, yy), rgb + (alpha,))
    if max(w, h) <= 16:  # small icons are shown twice as big in the game, like the 32 px items
        im = im.resize((w * 2, h * 2), Image.NEAREST)
    return im


def load(rel):
    p = os.path.join(SRC, rel)
    if rel.endswith('.svg'):
        return svg_pixels(p)
    with open(p, 'rb') as f:
        if f.read(8) != b'\x89PNG\r\n\x1a\n':
            raise SystemExit(f'{rel}: not a PNG')
    return Image.open(p).convert('RGBA')


def cell_of(im):
    bb = im.getbbox()
    im = im.crop(bb) if bb else im
    if max(im.size) > CELL:  # never happens with the icons above (largest: 30 px)
        raise SystemExit(f'icon larger than {CELL} px: {im.size}')
    c = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    c.paste(im, ((CELL - im.size[0]) // 2, (CELL - im.size[1]) // 2))
    return c


def data_url(im):
    buf = io.BytesIO()
    im.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


cells = {name: cell_of(load(rel)) for name, rel in ICONS.items()}
cols = 8
rows = (len(cells) + cols - 1) // cols
sheet = Image.new('RGBA', (cols * CELL, rows * CELL), (0, 0, 0, 0))
pos = {}
for i, (name, c) in enumerate(cells.items()):
    pos[name] = [i % cols, i // cols]
    sheet.paste(c, (pos[name][0] * CELL, pos[name][1] * CELL))
out = {'cell': CELL, 'cols': cols, 'rows': rows, 'pos': pos, 'url': data_url(sheet), 'one': {n: data_url(cells[n]) for n in ONE}}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(out, f, separators=(',', ':'))
print(f'{len(cells)} icons, sheet {sheet.size}, {os.path.getsize(OUT) // 1024} KB -> {os.path.relpath(OUT)}')
