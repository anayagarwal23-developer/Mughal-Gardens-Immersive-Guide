# Poster kit: Walk Through a Mughal Garden

Everything you need to build the poster yourself in Affinity (Designer or Publisher).

## Quick start

1. Install the fonts in `fonts/` (double-click each `.ttf`, then Install). Restart Affinity.
2. In Affinity, **File → Open → `poster-layout.svg`**. It opens as an A4 page (210 × 297 mm) with every part on its own named layer, so you can move, recolour or delete anything.
3. Change whatever you like. **Don't redraw the QR code by hand**, and don't stretch it unevenly. To resize it, hold Shift.
4. Export: **File → Export → PDF**. Choose "PDF (press ready)" or "PDF (for print)" at 300 dpi.
5. Before printing, scan the exported PDF on your screen with your phone. It must open the garden.

## Files

| File | What it is |
|---|---|
| `poster-layout.svg` | The full A4 layout, with editable text and named layers |
| `qr-code.svg` | Vector QR code (black on white). Use this one, as it stays sharp at any size |
| `qr-code-brown.svg` | The same code in dark brown (#1D120C), matching the poster |
| `qr-code.png` | High-resolution PNG copy (in case you need a picture) |
| `arch-frame.svg` | The sandstone arch and white dome that frame the QR code |
| `icons/*.svg` | 18 matching line icons (24 × 24 grid, 1.8 stroke). `_all-icons-preview.svg` shows them all |
| `fonts/` | Cormorant Garamond Bold (headings), Inter Regular, SemiBold and Bold (text). Both are free under the SIL Open Font Licence |

The QR code opens **https://mughal-gardens-immersive-guide.vercel.app/**. It uses the highest error correction (H), so it still scans if it's slightly scuffed or creased.

## Colours

| Name | Hex | Used for |
|---|---|---|
| Ink | `#23160F` | Title, main text, step circles |
| Sandstone | `#B5552F` | Arch, border, kicker, feature icons |
| Gold | `#C99A3A` | Thin inner border, ornaments, finial |
| Paper | `#FFFAF2` | Background, inside of the arch |
| Marble | `#F4EFE6` | Dome, white line in the arch |
| Cream | `#F3E6D4` | Feature pills |
| Soft brown | `#5A4234` | Subtitle |
| Muted | `#86705F` | Small notes |

## Layout (all sizes in mm, measured from the top-left corner)

| Element | Position | Size and font |
|---|---|---|
| Outer border | 6 mm from every edge, corner radius 3 | Sandstone, 1.2 mm line |
| Inner border | 8.2 mm from every edge, radius 2 | Gold, 0.35 mm line |
| Kicker "INTERACTIVE 3D TOUR" | centred, baseline 30 | Inter Bold, 12 pt, letter spacing about 300 |
| Title, 2 lines | centred, baselines 47 and 63 | Cormorant Garamond Bold, 48 pt |
| Subtitle | centred, baseline 73 | Inter Regular, 14 pt |
| Ornament divider | centred at y 80.5 | Gold lines 28 mm each side of the diamond ornament (7 mm) |
| Arch frame | x 49, y 86, 112 × 126 mm | Dome on top, sandstone arch, paper-coloured opening |
| QR code | x 68, y 133, 74 × 74 mm (white tile, radius 2 mm) | Code inset 2 mm inside the tile |
| "Scan with your phone camera" | centred, baseline 224 | Cormorant Garamond Bold, 30 pt |
| Three steps | circle centres x 36 / 86 / 136, y 236, diameter 15 | Ink circles with white icons; labels Inter SemiBold 10 pt, baseline 249 |
| Four feature pills | y 257, each 40 × 10 mm, 3 mm gaps, centred | Cream pills, sandstone icons, Inter SemiBold 9.5 pt |
| "Or type this address:" | centred, baseline 275 | Inter Regular, 9.5 pt, muted |
| Address | centred, baseline 281 | Inter SemiBold, 13 pt |
| Earphones note | centred, baseline 286 | Inter Regular, 8.5 pt, muted, headphones icon |

## Text (copy and paste)

- INTERACTIVE 3D TOUR
- Walk Through a Mughal Garden
- Explore a garden of paradise on your own phone
- Scan with your phone camera
- 1. Open the camera · 2. Point it at the code · 3. Tap the link
- Narrated tour · Walk anywhere · Garden plan · Flowers & trees
- Or type this address:
- mughal-gardens-immersive-guide.vercel.app
- Free, no app needed. Use earphones, or read the captions on screen.

## Rules for the QR code

- Keep it at least **40 mm** wide. 70 mm or more is best, so people can scan from a step back.
- Keep a white margin around it at least 4 squares wide. The white tile already does this.
- Dark code on a light background only. Never invert it, put it on a photo or add a gradient.
- Print at **100% scale**, not "fit to page".

## Garden picture

`garden-render.jpg` (2000 × 2300 px) is a high-resolution render of the 3D garden from above. It is the image used on `poster.html` / `poster.pdf`, placed full-bleed across the page (64–200 mm from the top) and cropped to the walls of the garden. At that size it prints at roughly 240 dpi.
