# Her drawings, and how they became the game's vector art

`photos/` holds the photos of her three drawings (front, side, and the green and blue tails).
The scripts here traced them into the vector files in `src/art/her/` (December 29, 2026).
You only need them to trace a drawing again; to change the art, edit the SVG files directly
(see "The axolotl (from her drawings)" in DRAWINGS.md).

To run them again (Python 3 with numpy, opencv-python-headless, scikit-image and potracer; Node 22),
from this folder:

    mkdir -p out
    python3 regions.py front && python3 regions.py side && python3 regions.py tails
    python3 front.py && python3 side.py && python3 tails.py
    node assemble.mjs

`regions.py` finds the areas inside her black outlines; the region numbers it prints are the ones
named at the top of front.py, side.py and tails.py, so check them if a photo changes.
`assemble.mjs` writes front.svg, side.svg and tails.svg (it also draws the round and fan tails).
The `out/` folder is scratch and isn't kept.
