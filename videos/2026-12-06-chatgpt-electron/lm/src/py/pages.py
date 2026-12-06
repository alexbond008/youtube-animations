"""Render the real PDF pages/crops used by attention_paper and alexnet_card (PyMuPDF, >=300 dpi for anything zoomed).
Writes ../../work/img/<name>.png and ../data/pages.json (crop rects in PDF points). usage: python pages.py"""
import json, os
import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))
DL = os.path.join(HERE, "..", "..", "dl")
OUT = os.path.join(HERE, "..", "..", "work", "img")
os.makedirs(OUT, exist_ok=True)

JOBS = [  # name, pdf, page index, dpi, clip rect (pt) or None
    ("attn_p1_150", "1706.03762.pdf", 0, 150, None),
    ("attn_p1_300", "1706.03762.pdf", 0, 300, None),
    ("attn_p1_head", "1706.03762.pdf", 0, 600, (110, 130, 505, 320)),
    ("attn_p2_150", "1706.03762.pdf", 1, 150, None),
    ("attn_p3_150", "1706.03762.pdf", 2, 150, None),
    ("attn_p3_300", "1706.03762.pdf", 2, 300, None),
    ("attn_p3_fig", "1706.03762.pdf", 2, 600, (190, 66, 425, 420)),
    ("attn_p4_eq", "1706.03762.pdf", 3, 600, (216, 462, 394, 494)),
    ("alex_p2_150", "alexnet_neurips2012.pdf", 1, 150, None),
    ("alex_p2_300", "alexnet_neurips2012.pdf", 1, 300, None),
    ("alex_p2_par", "alexnet_neurips2012.pdf", 1, 600, (100, 270, 515, 335)),
]
meta = {}
for name, pdf, pi, dpi, clip in JOBS:
    doc = pymupdf.open(os.path.join(DL, pdf))
    page = doc[pi]
    r = pymupdf.Rect(clip) if clip else page.rect
    pix = page.get_pixmap(dpi=dpi, clip=r, alpha=False)
    pix.save(os.path.join(OUT, name + ".png"))
    meta[name] = {"rect": [r.x0, r.y0, r.x1, r.y1], "dpi": dpi, "px": [pix.width, pix.height]}
    print(name, pix.width, pix.height)
json.dump(meta, open(os.path.join(HERE, "..", "data", "pages.json"), "w"), indent=1)
