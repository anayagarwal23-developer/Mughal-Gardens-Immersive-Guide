# Walk Through a Mughal Garden

An interactive 3D Mughal garden that visitors open on their own phones by scanning a QR code at the exhibition.

**Live site:** https://mughal-gardens-immersive-guide.vercel.app/

- **Guided tour:** 12 narrated stops, with captions on screen for visitors without earphones.
- **Walk anywhere:** drag to look around, tap the ground to walk there, tap a name tag to read about a place.
- **Garden plan:** a top-down map with tap-for-details.
- **Flowers & trees:** the plants the Mughals loved, with illustrations.

## Printing the poster

Print `poster.pdf` on A4 paper at 100% scale (not "fit to page"). `poster.html` is the editable source of the poster.

## Editing the words

All tour text, place descriptions and plant facts are in `js/content.js`.

## Files

- `index.html`, `css/style.css`: the page
- `js/garden.js`: builds the 3D garden (three.js)
- `js/app.js`: walking, tour, narration, sound
- `js/drawings.js`: the garden plan and flower drawings
- `js/three.module.min.js`, `js/BufferGeometryUtils.js`: three.js r170 (MIT licence)
- `fonts/cormorant.woff2`: Cormorant Garamond (SIL Open Font Licence)
