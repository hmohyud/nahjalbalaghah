"""Cuts the headings' font, Cormorant Garamond (SIL Open Font License), down to what the site uses.

    pip install fonttools brotli
    python scripts/cut-fonts.py <folder with Google Fonts' two complete files>

The complete files, CormorantGaramond[wght].ttf and CormorantGaramond-Italic[wght].ttf, are in the folder
ofl/cormorantgaramond of github.com/google/fonts. The cut keeps the letters of Western European languages and those
that spell Arabic, Persian and Ottoman names; a letter left out is shown in Georgia. Two things are changed:

- Figures are as tall as the capitals. The font's own old-style 1 looks like a Roman I, so 111 would read as III.
- The lightest weight is 500: 300 and 400 are too thin on a screen.
"""
import glob
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'assets', 'fonts')

LETTERS = {*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x2010, 0x2016), *range(0x2018, 0x2023), *range(0x2190, 0x2194)}
LETTERS |= set(map(ord, 'ḌḍḤḥḲḳṢṣṬṭẒẓḎḏṮṯḪḫẖḠḡḶḷṂṃṆṇṚṛẔẕẗǦǧȘșȚț'))
LETTERS |= set(map(ord, 'ʹʺʻʼʾʿˆˇ˘˙˚˛˜…‰′″‹›⁄€™−≈≠≤≥'))
LETTERS |= {0x2009, 0x200A, 0x202F}  # narrow spaces
LETTERS |= {0x300, 0x301, 0x302, 0x303, 0x304, 0x306, 0x307, 0x308, 0x30C, 0x323, 0x324, 0x327, 0x32E, 0x331}  # marks set on any letter


def tall_figures(font):
    """The font's own swap of old-style figures for tall ones ("lnum"), made the ordinary figures"""
    table, tall = font['GSUB'].table, {}
    for record in table.FeatureList.FeatureRecord:
        if record.FeatureTag == 'lnum':
            for index in record.Feature.LookupListIndex:
                for sub in table.LookupList.Lookup[index].SubTable:
                    tall.update(getattr(getattr(sub, 'ExtSubTable', sub), 'mapping', {}))
    for cmap in font['cmap'].tables:
        for code, name in cmap.cmap.items():
            cmap.cmap[code] = tall.get(name, name)


def cut(source, name, weights):
    font = TTFont(source)
    tall_figures(font)
    options = subset.Options()
    options.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'liga', 'calt']
    options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]  # the last two are the licence
    options.notdef_outline = True
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=LETTERS)
    cutter.subset(font)
    font = instancer.instantiateVariableFont(font, {'wght': weights})
    font.flavor = 'woff2'
    path = os.path.join(OUT, name)
    font.save(path)
    print(f'{name}: {os.path.getsize(path):,} bytes, {len(font.getBestCmap())} characters')


folder = glob.escape(sys.argv[1])
[italic] = glob.glob(os.path.join(folder, 'CormorantGaramond-Italic*.ttf'))
[upright] = set(glob.glob(os.path.join(folder, 'CormorantGaramond*.ttf'))) - {italic}
cut(upright, 'cormorant-garamond.woff2', (500, 500, 700))
cut(italic, 'cormorant-garamond-italic.woff2', 500)
