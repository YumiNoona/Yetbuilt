<div align="center">
  <h1>YetBuilt</h1>
  <p>Explore architecture, one perspective at a time.</p>

  ![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=222)
  ![Vercel ready](https://img.shields.io/badge/Vercel-ready-111?logo=vercel)
  ![Checks](https://github.com/YumiNoona/Yetbuilt/actions/workflows/check.yml/badge.svg)
  ![Browser storage](https://img.shields.io/badge/Studio-local--first-638775)

  **Made With 💜 By Veil**

  [Explore the demo](https://yetbuilt.yuminoona21.chatgpt.site) · [Open Studio](https://yetbuilt.yuminoona21.chatgpt.site/editor.html)

  [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FYumiNoona%2FYetbuilt)
</div>

## A closer look

YetBuilt turns architectural renders into interactive places. Select a building, move closer, explore its floors, inspect a residence, or discover the spaces around it.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/residential.jpg" alt="Canopy Residences with interactive floors and a glass selection panel"></td>
    <td width="50%"><img src="docs/screenshots/community.jpg" alt="The Grove community with three wings, pool, sports court and retail"></td>
  </tr>
  <tr><td align="center">Canopy Residences</td><td align="center">The Grove</td></tr>
</table>

## Explore

- **Residential** — twenty selectable floors, furnished plans, apartment details and room views.
- **Commercial** — residential and office buildings with traced floor bands, smooth camera focus and retail information.
- **Community** — three nine-floor wings, swimming pool, sports court, play garden, shops and arrival court.
- **Camera navigation** — select a building to move closer and use the back control to return to the overview.
- **Balcony camera** — pan, tilt and change the field of view in an image-based preview.
- **Shortlist** — save residences and compare their areas in square feet or square metres.
- **Presentation** — Sora typography, glass controls, animated intro and navigation that reveals near the top of the screen. Touch devices keep navigation available.

## Create in Studio

1. Open the circular **+** control and drop a JPG, PNG or WebP onto the canvas.
2. Drag a **Box**, trace an **Outline**, or use **Edge outline** to follow nearby image contrast.
3. Refine the shape with draggable corner handles and enter its name, type and details.
4. Use **Floors** to draw a facade, adjust its corners and generate individual levels.
5. Preview the result. Studio autosaves to this browser. Use **Open** for saved projects, or export/import a project through the file menu.

Undo, redo, zoom and keyboard shortcuts are included. Edge assistance runs locally and its suggestions remain editable.

## Run locally

The application is static and has no package dependencies. Serve the files over HTTP.

```sh
git clone https://github.com/YumiNoona/Yetbuilt.git
cd Yetbuilt
npm start
```

Open **http://localhost:8474**. The start command requires Python 3. Any static server can serve the `dist` directory.

```sh
npm run check
```

Checks validate the JavaScript entry points and run in GitHub Actions.

## Deploy

Import this repository into Vercel or use the button above. The included `vercel.json` selects `dist` as the output directory. The application needs no API keys or build step.

Studio projects are stored in IndexedDB on each browser and origin. Export them before changing devices or deployment domains, then import them on the destination.

## Source map

| Path | Purpose |
| --- | --- |
| `dist/app.js` | Residential floor, apartment and shortlist interactions |
| `dist/scenes.js` | Commercial/community camera and floor navigation |
| `dist/experience.js` | Navigation reveal and balcony camera |
| `dist/editor.js` | Studio authoring interface |
| `dist/geometry-tools.js` | Rounded paths and local edge assistance |
| `dist/assets/` | Concept renders, measured floor boundaries and font licenses |
| `docs/screenshots/` | Actual application screenshots |
| `vercel.json` | Static deployment configuration |

## About the concept

Buildings, layouts, areas and listings are illustrative. Community wings and the standalone residential tower have different visible floor counts. Shared sample apartment plans demonstrate the interaction.

Camera motion reframes the architectural images. The balcony camera is a two-dimensional image preview. Concept renders were created with image generation. Sora and Geist are distributed with their bundled font licenses.

### Space previews and focus mode

The details panel can collapse to an icon-only button and remembers its state during the session. Commercial listings and community amenities include office, café and pool-deck previews. Community floor plans retain their original wing and floor when returning to the overview.

New 1536 × 1024 WebP renders were generated with the built-in image generator using three briefs — a premium tropical office interior, a contemporary boutique café, and a landscaped pool deck matching the development. Final assets are `dist/assets/office.webp`, `cafe.webp` and `pool-deck.webp`.

### Immersive spaces

Commercial and community views include an immersive space viewer with angle selection, keyboard navigation, glass zoom controls and drag-to-look interaction. An amenity tour connects the pool, sports court, play garden, landscaped paths and café. Floors link directly to individual homes or office spaces.

Six additional 1536 × 1024 renders were created using the built-in image generator. The briefs were a premium meeting room, landscaped commercial terrace, contemporary retail boutique, tropical garden walk, outdoor sports court and premium play garden. Files are stored in `dist/assets/{meeting-room,office-terrace,boutique,garden-walk,sports-court,play-garden}.webp`.

### Discovery and saved angles

Use the search icon, **Ctrl/Cmd+K**, or **/** to find rooms and amenities. Save an angle in the immersive viewer, then filter search to saved views. **Copy link** creates a URL that reopens that exact space and angle. Saved views stay in the current browser.

View switching decodes the next image before replacing the current render and ignores superseded requests during rapid navigation. Community-floor return navigation restores its context without an artificial delay. Image dragging uses direct transform updates.

### Amenity and balcony collection

The amenity directory now includes a fitness studio, wellness spa, residents’ lounge and yoga pavilion. All are available through search, saved views and the nine-stop amenity tour.

Residential balconies use distinct renders for 5 BHK, 3 BHK and 2 BHK homes. Daylight and sunset controls work with the balcony camera. The Private balconies collection also exposes all four views together.

Eight new images were generated with the built-in image generator using briefs for a tropical fitness studio, stone wellness spa, residents’ lounge, garden yoga pavilion, large wraparound veranda, planted garden balcony, compact breakfast balcony and sunset terrace. Assets are in `dist/assets/{fitness-studio,wellness-spa,residents-lounge,yoga-deck,balcony-5,balcony-3,balcony-2,balcony-sunset}.webp`.
