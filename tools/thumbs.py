"""Contents-page miniatures from two screenshots of a page's figure.

    node tools/shot.js <slug> 1940 light thumb-light '{"param": value}'
    node tools/shot.js <slug> 1940 dark  thumb-dark  '{"param": value}'
    python tools/thumbs.py <slug>

Crops the 1 px plate border, scales to 800 px wide and writes assets/thumbs/<slug>-light.jpg and -dark.jpg
(JPEG, quality 88). Needs Pillow.
"""
import sys
from PIL import Image

slug = sys.argv[1]
for theme in ('light', 'dark'):
    im = Image.open(f'.playwright-mcp/thumb-{theme}.png').convert('RGB')
    w, h = im.size
    im = im.crop((1, 1, w - 1, h - 1))
    w, h = im.size
    im = im.resize((800, round(800 * h / w)), Image.LANCZOS)
    im.save(f'assets/thumbs/{slug}-{theme}.jpg', quality=88)
    print(theme, im.size)
