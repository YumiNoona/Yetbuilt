 <div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?logo=javascript&logoColor=222)
![Vercel Ready](https://img.shields.io/badge/Vercel-ready-111?logo=vercel)
![Checks](https://github.com/YumiNoona/Yetbuilt/actions/workflows/check.yml/badge.svg)
![Windows Studio](https://img.shields.io/badge/Studio-Rust%20desktop-638775)

# YetBuilt

</div>

YetBuilt transforms architectural renders into interactive digital experiences. Explore buildings, navigate through floors, inspect individual residences, and discover the spaces that bring architectural projects to life.

<div align="center">

| Aurora Tower | Serenity |
|:---:|:---:|
| <img src="dist/assets/heroes/aurora-day.webp" width="300" alt="Aurora Tower daylight render"/> | <img src="dist/assets/heroes/serenity-day.webp" width="300" alt="Serenity daylight render"/> |
| 20 floors | 14 floors |

</div>

<div align="center"><img src="dist/assets/heroes/community-day.webp" width="75%" alt="The Grove courtyard view"/></div>

## Explore YetBuilt

- **Residential Exploration** â€” Choose Aurora Tower or Serenity. Each standalone building opens in daylight, with a matched golden-hour view and floor selector. Serenity includes a villa penthouse and duplex 5 BHK. Explore six furnished floor layouts, including joined 4 BHK residences, with 24 distinct interior renders spanning 2â€“5 BHK homes.
- **Commercial Buildings** â€” Navigate Aurora Tower's retail and office levels beneath its homes, or explore Exchange House office floors 02–05 in daylight and golden hour. The street-level storefront is scenery.
- **Community Spaces** â€” Select a balcony level on either wing of The Grove or use the floor dropdown. The west wing has 11 mapped levels above the lobby and the east wing has 10. The courtyard also includes swimming pools, sports courts, play gardens, and shops.
- **Camera Navigation** â€” Select a highlighted floor, move smoothly into its plan, and continue into a residence. The opening uses a short typographic introduction; no video is loaded.
- **Room Gallery** â€” Swipe horizontally through three visible thumbnails and tap to open a clean full-image view. Swipe or use arrow keys to change views.
- **Balcony Camera** â€” Open seven balcony outlooks from a dedicated control, switch each between matched daylight and golden-hour renders, then adjust pan, elevation, and zoom.
- **Shortlist & Compare** â€” Save residences and compare apartment areas in square feet or square metres.
- **Immersive Presentation** â€” Enjoy Sora typography, glass-style controls, responsive navigation, and an image-based day to golden-hour transition.

### Image library

`dist/assets` groups the served media into `heroes`, `interiors`, `balconies`, `amenities`, `commercial`, `fonts`, `brand`, and `data`. The original widescreen PNG renders are in `source/heroes`; their **lossless WebP** copies power the paired building and site views. The supplied source frames are about 1672 Ã— 941 pixels, so the repository does not label them as native 12K renders. Higher-resolution replacements can use the same filenames and framing.

The Commercial and Community overviews support direct floor selection. Their slab edges are traced in `scripts/district-floor-contours.mjs` and `scripts/community-floor-contours.mjs`. Site hotspots live in `scripts/build-scene-maps.mjs`. Run `node scripts/build-scene-maps.mjs` after adjusting coordinates for a replacement render.
Residential floor outlines for Aurora Tower and Serenity are traced in `scripts/residential-floor-contours.mjs` and use the same map builder.

## Create with Studio

Download **YetBuilt Studio.exe** from [GitHub Releases](https://github.com/YumiNoona/Yetbuilt/releases/latest), or open your local **release/YetBuilt Studio.exe** after building. Requires 64-bit Windows and Microsoft Edge WebView2 Runtime. The executable embeds its drawing interface and uses Rust to manage local files. It runs independently of the explorer and its web server.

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

YetBuilt is a static application with no runtime package dependencies. Run `npm ci` to install the development test dependency.

```bash
git clone https://github.com/YumiNoona/Yetbuilt.git

cd Yetbuilt

npm start
```

Open **http://localhost:8474** in your browser.

The start command requires Node.js 22 or newer. Any static server can also serve the `dist` directory.

### Run Checks

```bash
npm run check
```

Checks validate the JavaScript entry points and run automatically through GitHub Actions.

---

<div align="center">

**Made With 💙 By Veil**

</div>

## Live Aurora sales workspace

The website stays on GitHub Pages. Aurora availability, colours, contacts, favourites and viewed spaces are shared through a Cloudflare Worker and one SQLite-backed Durable Object. WebSockets deliver saved inventory changes to all connected browsers and devices. Disconnected clients reconnect and fetch the current server snapshot. There is no browser-local inventory fallback. Serenity remains separate.

Salespeople sign in at `crm.html` or in **YetBuilt CRM.exe** with their sales ID and password. Public endpoints return inventory and colours. Contact records, sales notes, exports and inventory writes require a salesperson session. Visitors explicitly agree before sharing contact details and activity. Their session can access their own contact record and shortlist. Visitors can remove their shared contact and activity. Mobile users can drag the floor number to preview a level.

Whole-floor and individual-space edits support Available, Reserved, Booked, Sold and On hold, custom colours and opacity. Version checks prevent stale writes, imports are transactional, and undo refuses to overwrite newer sales edits. The CRM has lead stages, assignment, notes, search, activity and export. The dashboard, navigation and settings use text controls with keyboard focus and reduced-motion support.

The CRM Activity view records when a visitor opens a floor plan, selects a residence, or opens a residence. With the visitor’s consent, it also shows approximate time spent in a visible tab and the browser, device type and operating system. The Worker stores these categories as part of the private event. Older visits may lack these fields. The lead detail view shows recent activity and the total recorded viewing time.

Studio and CRM are Rust/Tauri Windows applications using system WebView2, with size optimization, thin LTO and stripped binaries. CRM performs authenticated HTTP requests in Rust, keeps its session token in native memory and reuses connections. The desktop CRM embeds one compressed Aurora banner. Studio maps hotspots to Aurora inventory and exports colour/status presets for confirmed import into the shared CRM. The public website continues to run in ordinary desktop and mobile browsers.

### Hosting and free limits

The API is `https://yetbuilt-aurora-live.yetbuilt.workers.dev`. Workers Free includes 100,000 requests/day. SQLite-backed Durable Objects are available on that plan, including 5 GB of storage, 5 million rows read/day and 100,000 rows written/day. WebSocket hibernation avoids keeping the object running while idle. Quotas apply; exceeding free limits causes requests to fail. See [Cloudflare pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).

The deployed service stores changed records transactionally, restricts origins, rate limits requests and sign-in attempts, and caps retained activity. The Worker verifies salted password hashes stored in a Cloudflare secret. Browser sessions end on reload and native sessions end when the app closes.

### Build and deployment

Use Node 22+, Rust, Visual Studio C++ build tools and WebView2 on Windows:

```powershell
npm ci
npm run build
npm run build:crm
npm run check
cargo test --locked --release --manifest-path studio/Cargo.toml
cargo test --locked --release --manifest-path crm/Cargo.toml
cargo build --locked --release --manifest-path studio/Cargo.toml
cargo build --locked --release --manifest-path crm/Cargo.toml
npm run package:desktop
```

`npm start` serves the website at `http://127.0.0.1:8474` using the configured shared endpoint. `npm run cloud:dev` runs an isolated local Cloudflare service. `npm run test:live` starts a disposable local service and tests independent WebSocket clients, authentication boundaries, private data, consent, stale writes, atomic imports and undo.

Set `CRM_ID` and `CRM_PASSWORD` in the Git-ignored root `.env`. For a new service, sign in with Wrangler, run `node scripts/prepare-live-secrets.mjs`, and deploy with `npm run cloud:deploy -- --secrets-file .openai/aurora-live-secrets.json`. To replace the demo account on an existing deployment, run `node scripts/prepare-live-secrets.mjs --accounts-only` and deploy with `npm run cloud:deploy -- --secrets-file .openai/aurora-accounts.json`. This preserves the existing session signing secret. Configure the public URL in `dist/sales-config.js`, then rebuild the CRM assets.

Main pushes deploy the website. Version tags publish Studio and CRM executables to [GitHub Releases](https://github.com/YumiNoona/Yetbuilt/releases/latest). Run `npm run package:desktop` after building to refresh both apps in the local `release` folder on your PC. That folder and executable files are Git-ignored. Packaging respects `CARGO_TARGET_DIR` when the apps share a build directory.
