"""Refresh the shipped UI font subset if the Chinese copy changes.
Run with FontTools and Brotli installed, passing the path to upstream
GenSenRounded2TC-H.otf (see assets/GenSen-OFL.txt).
"""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
src = Path(__file__).parent / 'src'
chars = set(''.join(p.read_text() for p in src.iterdir() if p.is_file()))
chars.update(chr(i) for i in range(32,127))
font = TTFont(sys.argv[1])
missing = [c for c in chars if ord(c)>126 and ord(c) not in font.getBestCmap()]
print('Unsupported', missing)
options = subset.Options()
options.layout_features = []
options.hinting = False
options.flavor = 'woff2'
s = subset.Subsetter(options=options)
s.populate(text=''.join(sorted(chars)))
s.subset(font)
font.flavor = 'woff2'
font.save(src.parent/'assets'/'mochi.woff2')
