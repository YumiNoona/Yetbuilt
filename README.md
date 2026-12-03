 <div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=222)
![Vercel Ready](https://img.shields.io/badge/Vercel-ready-111?logo=vercel)
![Checks](https://github.com/YumiNoona/Yetbuilt/actions/workflows/check.yml/badge.svg)
![Browser Storage](https://img.shields.io/badge/Studio-local--first-638775)

# YetBuilt

</div>

YetBuilt transforms architectural renders into interactive digital experiences. Explore buildings, navigate through floors, inspect individual residences, and discover the spaces that bring architectural projects to life.

<div align="center">

| Canopy Residences | The Grove |
|:---:|:---:|
| <img src="docs/screenshots/residential.jpg" width="100%" alt="Canopy Residences"/> | <img src="docs/screenshots/community.jpg" width="100%" alt="The Grove"/> |
| Interactive residential exploration | Interactive community exploration |

</div>

[Download the three-slide client pitch](docs/pitch/Yetbuilt-client-pitch.pptx).

## Explore YetBuilt

- **Residential Exploration** — Explore twenty selectable floors across six furnished layouts, including joined 4 BHK residences, with 24 distinct interior renders spanning 2–5 BHK homes. Switch the tower between matching morning and blue-hour views.
- **Commercial Buildings** — Navigate residential and office buildings with interactive floor indicators, smooth camera transitions, and retail information.
- **Community Spaces** — Discover three nine-floor wings, swimming pools, sports courts, play gardens, shops, and arrival areas.
- **Camera Navigation** — Arrive from a panoramic sky view, move into the building, zoom to a selected floor, and continue from its plan into a residence. The opening follows the saved morning or night setting and can be skipped.
- **Room Gallery** — Swipe horizontally through three visible thumbnails and tap to open a clean full-image view. Swipe or use arrow keys to change views.
- **Balcony Camera** — Open seven balcony outlooks from a dedicated control, switch each between matched daylight and golden-hour renders, then adjust pan, elevation, and zoom.
- **Shortlist & Compare** — Save residences and compare apartment areas in square feet or square metres.
- **Project Brochure** — Download a two-page PDF from the floor plan panel for sharing.
- **Immersive Presentation** — Enjoy elegant Sora typography, glass-style controls, animated introductions, and responsive navigation.

## Create with Studio

YetBuilt includes a built-in Studio that lets you create interactive architectural projects directly in your browser.

1. Open `/editor.html` and import a JPG, PNG, or WebP image.
2. Add a **Box**, trace an **Outline**, or use **Edge Outline** to detect shapes from image contrast.
3. Refine shapes using draggable corner handles and add names, types, and project details.
4. Use **Floors** to trace building facades, adjust their corners, and generate individual levels.
5. Preview your project. Studio automatically saves your work locally in the browser.

Additional tools include undo, redo, zoom, keyboard shortcuts, and editable edge-detection suggestions.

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
