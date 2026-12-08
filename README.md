 <div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=222)
![Vercel Ready](https://img.shields.io/badge/Vercel-ready-111?logo=vercel)
![Checks](https://github.com/YumiNoona/Yetbuilt/actions/workflows/check.yml/badge.svg)
![Windows Studio](https://img.shields.io/badge/Studio-Rust%20desktop-638775)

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

- **Residential Exploration** â€” Choose Canopy Residences, Aurora Tower, or Serenity. Each standalone building opens in daylight, with a matched golden-hour view and floor selector. Serenity includes a villa penthouse and duplex 5 BHK. Explore six furnished floor layouts, including joined 4 BHK residences, with 24 distinct interior renders spanning 2â€“5 BHK homes.
- **Commercial Buildings** â€” Navigate Aurora Tower's retail and office levels beneath its homes, or explore Exchange House office floors 02–05 in daylight and golden hour. The street-level storefront is scenery.
- **Community Spaces** â€” Select a balcony level on either wing of The Grove or use the floor dropdown. The west wing has 11 mapped levels above the lobby and the east wing has 10. The courtyard also includes swimming pools, sports courts, play gardens, and shops.
- **Camera Navigation** â€” Select a highlighted floor, move smoothly into its plan, and continue into a residence. The opening uses a short typographic introduction; no video is loaded.
- **Room Gallery** â€” Swipe horizontally through three visible thumbnails and tap to open a clean full-image view. Swipe or use arrow keys to change views.
- **Balcony Camera** â€” Open seven balcony outlooks from a dedicated control, switch each between matched daylight and golden-hour renders, then adjust pan, elevation, and zoom.
- **Shortlist & Compare** â€” Save residences and compare apartment areas in square feet or square metres.
- **Project Brochure** â€” Download a two-page PDF from the floor plan panel for sharing.
- **Immersive Presentation** â€” Enjoy Sora typography, glass-style controls, responsive navigation, and an image-based day to golden-hour transition.

### Image library

`dist/assets` groups the served media into `heroes`, `interiors`, `balconies`, `amenities`, `commercial`, `brochures`, `fonts`, `brand`, and `data`. The original widescreen PNG renders are in `source/heroes`; their **lossless WebP** copies power the paired building and site views. The supplied source frames are about 1672 Ã— 941 pixels, so the repository does not label them as native 12K renders. Higher-resolution replacements can use the same filenames and framing.

The Commercial and Community overviews support direct floor selection. Their slab edges are traced in `scripts/district-floor-contours.mjs` and `scripts/community-floor-contours.mjs`. Site hotspots live in `scripts/build-scene-maps.mjs`. Run `node scripts/build-scene-maps.mjs` after adjusting coordinates for a replacement render.
Residential floor outlines are traced in `scripts/residential-floor-contours.mjs` and use the same map builder. On Windows, `powershell -ExecutionPolicy Bypass -File scripts/preview-canopy-map.ps1 -Floor 15` renders the selectable floor path over the source image. Add `-Golden` to inspect the golden-hour frame.

## Create with Studio

Open **studio/release/YetBuilt Studio.exe** on 64-bit Windows with Microsoft Edge WebView2 Runtime installed. The executable embeds its drawing interface and uses Rust to manage local files. It runs independently of the explorer and its web server.

1. Add images or drop renders onto the canvas. Arrange scenes in the left rail and set the opening scene in the inspector.
2. Use Box, Outline, Edge assist, or Floors to draw hotspots. Drag handles to refine a shape. Double-click an edge to insert a point, Alt-click a handle to remove one, and adjust the corner radius in the inspector. Scroll over the canvas to zoom toward the pointer. Use Hand (H), middle-drag, or Space-drag to pan freely. Collapse either floating panel with its upper-corner button, or use Focus for both. Switch to Bend and drag an edge’s diamond to curve it. Double-click a curved edge to split it while preserving its shape. Right-click a point, edge, or hotspot for its editing actions. With the canvas focused, nudge the selected hotspot with the arrow keys (one image pixel) or Shift+arrow (ten pixels).
3. For a floor stack, choose the level count, first floor number, and whether numbering starts at the bottom or top. Negative numbers work for basement levels. Filter the Hotspots list by name or type to find a floor quickly.
4. Link hotspots to another scene or add a linked render. Add property details, gallery images, and a brochure as needed. Undo and redo cover scene and hotspot edits.
5. **Preview tour** opens a local copy in the default browser. **Export interactive tour** saves a self-contained HTML file. **Export project data** saves editable JSON with its media. **Open** lists the desktop projects saved on this device.

Right-click a scene thumbnail to rename, duplicate, reorder, set the opening scene, or delete it. Double-click a thumbnail to rename it directly. The scene panel grows with the list, with wheel scrolling when it reaches the window height.

In the hotspot inspector, **Appearance** provides Available, Reserved, Booked, Sold, and On hold presets, custom highlight colors, and fill opacity. Add a project preset with the plus button, then right-click that preset to edit or delete it. Apply an appearance to every hotspot of the same type in the current scene with one undoable action. The exported tour preserves these colors and availability labels.

Studio autosaves to `%LOCALAPPDATA%/com.yetbuilt.studio/projects`. Ctrl+S saves immediately. Existing browser projects can be transferred from the old `/editor.html` bookmark on their original site and imported through the desktop project menu.

To rebuild with Rust and the Visual Studio C++ tools installed:

```powershell
cargo test --locked --release --manifest-path studio/Cargo.toml
cargo build --locked --release --manifest-path studio/Cargo.toml
```

The compiled application is `studio/target/release/yetbuilt-studio.exe`.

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

**Made With 💙 By Veil**

</div>
