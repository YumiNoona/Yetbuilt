 <div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=222)
![Vercel Ready](https://img.shields.io/badge/Vercel-ready-111?logo=vercel)
![Checks](https://github.com/YumiNoona/Yetbuilt/actions/workflows/check.yml/badge.svg)
![Browser Storage](https://img.shields.io/badge/Studio-local--first-638775)

# YetBuilt

</div>

YetBuilt transforms architectural renders into interactive digital experiences. Explore buildings, navigate through floors, inspect individual residences, and discover the spaces that bring architectural projects to life.

<div align="center">

| Canopy Residences | Aurora Tower | Serenity |
|:---:|:---:|:---:|
| <img src="dist/assets/heroes/canopy-day.webp" width="220" alt="Canopy Residences daylight render"/> | <img src="dist/assets/heroes/aurora-day.webp" width="220" alt="Aurora Tower daylight render"/> | <img src="dist/assets/heroes/serenity-day.webp" width="220" alt="Serenity daylight render"/> |
| 16 floors | 20 floors | 14 floors |

</div>

<div align="center"><img src="dist/assets/heroes/community-day.webp" width="75%" alt="The Grove courtyard view"/></div>

## Explore YetBuilt

- **Residential Exploration** — Choose Canopy Residences, Aurora Tower, or Serenity. Each standalone building opens in daylight, with a matched golden-hour view and floor selector. Serenity includes a villa penthouse and duplex 5 BHK. Explore six furnished floor layouts, including joined 4 BHK residences, with 24 distinct interior renders spanning 2–5 BHK homes.
- **Commercial Buildings** — Navigate Aurora Tower's retail and office levels beneath its homes, or explore Exchange House and its promenade in paired daylight and golden-hour views.
- **Community Spaces** — Discover two nine-floor wings, swimming pools, sports courts, play gardens, shops, and shared landscape in paired daylight and golden-hour views.
- **Camera Navigation** — Select a highlighted floor, move smoothly into its plan, and continue into a residence. The opening uses a short typographic introduction; no video is loaded.
- **Room Gallery** — Swipe horizontally through three visible thumbnails and tap to open a clean full-image view. Swipe or use arrow keys to change views.
- **Balcony Camera** — Open seven balcony outlooks from a dedicated control, switch each between matched daylight and golden-hour renders, then adjust pan, elevation, and zoom.
- **Shortlist & Compare** — Save residences and compare apartment areas in square feet or square metres.
- **Project Brochure** — Download a two-page PDF from the floor plan panel for sharing.
- **Immersive Presentation** — Enjoy Sora typography, glass-style controls, responsive navigation, and an image-based day to golden-hour transition.

### Image library

`dist/assets` groups the served media into `heroes`, `interiors`, `balconies`, `amenities`, `commercial`, `brochures`, `fonts`, `brand`, and `data`. The original widescreen PNG renders are in `source/heroes`; their **lossless WebP** copies power the paired building and site views. The supplied source frames are about 1672 × 941 pixels, so the repository does not label them as native 12K renders. Higher-resolution replacements can use the same filenames and framing.

The measured site hotspots and floor bands live in `scripts/build-scene-maps.mjs`. Run `node scripts/build-scene-maps.mjs` after adjusting coordinates for a replacement render.
Canopy's left and right balcony contours are mapped separately in `dist/hero-variants.js`. On Windows, `powershell -ExecutionPolicy Bypass -File scripts/preview-canopy-map.ps1 -Floor 15` renders a floor overlay for checking those anchors against the source image. Add `-Golden` to inspect the golden-hour frame.

## Create with Studio

Yetbuilt Studio builds a complete interactive tour from your own renders.

1. Open `/editor.html` and drop in building, floor plan, interior, and amenity images. Each becomes a scene. Add more later from the scene rail.
2. Choose **Box**, **Outline**, or **Edge assist** to mark buildings, units, shops, and amenities. Drag handles to refine the shapes. **Floors** splits a traced facade into individually selectable levels and can align bands to image edges.
3. Select a hotspot and choose the scene it opens, or use **Add a linked render** to create and connect a new scene in one step. Add descriptions, carpet and balcony areas, bedrooms, views, and availability. A floor's destination can be applied to every floor at once.
4. Add extra room or balcony renders to a scene's **More views** gallery. Set the opening scene and arrange the scene order.
5. Attach a brochure PDF from the project menu if needed. **Preview tour** opens the project in the explorer. **Export project data** saves an editable JSON backup. **Download interactive tour** creates a self-contained HTML presentation with the images, hotspots, scene navigation, gallery, and brochure included.

Projects save automatically in this browser using IndexedDB. The downloaded tour can be opened or hosted without the Studio. Tools also include undo, redo, zoom, keyboard shortcuts, touch drawing, and drag-and-drop import.

## Run Locally

YetBuilt is a lightweight static application with no package dependencies.

```bash
git clone https://github.com/YumiNoona/Yetbuilt.git

cd Yetbuilt

npm start
```

Open **http://localhost:8474** in your browser.

The start command requires Python 3. Alternatively, any static server can serve the `dist` directory.

### Run Checks

```bash
npm run check
```

Checks validate the JavaScript entry points and run automatically through GitHub Actions.

---

<div align="center">

**Made With 💜 By Veil**

</div>
