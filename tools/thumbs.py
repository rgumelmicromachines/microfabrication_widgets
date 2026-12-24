"""Contents-page miniatures from two screenshots of a page's figure.

    node tools/shot.js <slug> 1940 light thumb-light '{"param": value}'
    node tools/shot.js <slug> 1940 dark  thumb-dark  '{"param": value}'
    python tools/thumbs.py <slug>

Crops the 1 px plate border, scales to 800 px wide and writes assets/thumbs/<slug>-light.jpg and -dark.jpg
(JPEG, quality 88), then the small copy of each, 400 px wide, as <slug>-light-400.jpg and -dark-400.jpg: the
contents page offers both sizes to the browser (`srcset`, written by tools/head.py), which takes the small one
for a small tile on an ordinary screen. Needs Pillow.

    python tools/thumbs.py --small [<slug> …]

writes only the small copies, from the 800 px files that exist (all of them, or those of the slugs given): after a
miniature was made or cut by hand (see assets/thumbs/README.md), and once for the whole set when the small size was
introduced. Run `python tools/head.py` afterwards if a file is new.
"""
import pathlib
import sys
from PIL import Image

THUMBS = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'thumbs'
SMALL = 400                                                    # width of the small copy, px
QUALITY = 88


def small_copy(big):
    """Writes the 400 px copy of an 800 px miniature next to it and returns its path."""
    im = Image.open(big).convert('RGB')
    w, h = im.size
    out = big.with_name(f'{big.stem}-{SMALL}.jpg')
    im.resize((SMALL, round(SMALL * h / w)), Image.LANCZOS).save(out, quality=QUALITY, optimize=True)
    return out


def main():
    args = sys.argv[1:]
    if args and args[0] == '--small':
        files = sorted(f for f in THUMBS.glob('*.jpg') if not f.stem.endswith(f'-{SMALL}')
                       and (len(args) == 1 or f.stem.rsplit('-', 1)[0] in args[1:]))
        total = 0
        for f in files:
            out = small_copy(f)
            total += out.stat().st_size
        print(f'{len(files)} small copies written, {total / 1024:.0f} kB in all (the 800 px files: {sum(f.stat().st_size for f in files) / 1024:.0f} kB)')
        return
    slug = args[0]
    for theme in ('light', 'dark'):
        im = Image.open(f'.playwright-mcp/thumb-{theme}.png').convert('RGB')
        w, h = im.size
        im = im.crop((1, 1, w - 1, h - 1))
        w, h = im.size
        hh = round(800 * h / w)
        hh = min((450, 600), key=lambda t: abs(t - hh)) if min(abs(hh - 450), abs(hh - 600)) <= 2 else hh    # a screenshot one pixel short must not give 449 or 599
        im = im.resize((800, hh), Image.LANCZOS)
        big = THUMBS / f'{slug}-{theme}.jpg'
        im.save(big, quality=QUALITY)
        print(theme, im.size, Image.open(small_copy(big)).size)


if __name__ == '__main__':
    main()
