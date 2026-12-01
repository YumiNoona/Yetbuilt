# Yetbuilt

An interactive property explorer and visual authoring studio. Browse residences, commercial spaces and community amenities, then create your own image-based experiences.

## Run locally

Requires Python 3, or any static web server.

```sh
python -m http.server 8474 --directory dist
```

Open http://localhost:8474. Open Studio to add an image, draw regions, and preview the result.

## Studio workflow

- Upload a render or import a Yetbuilt JSON project.
- Trace a polygon with points around a building, shop or amenity. Finish the shape and edit its name and description.
- For repeated floors, select Floor grid and click the four facade corners clockwise from the top left. Choose the floor count to generate individual regions.
- Save to the browser and open My views in the explorer. Export JSON to back up or move a project between browsers.

Images and Studio edits are saved locally in IndexedDB. Exported projects include their images. Studio provides manual tracing and perspective floor generation. Automated semantic image recognition requires a separate model integration.

## Project structure

- `dist/index.html` main viewer
- `dist/app.js` residence, plan, room and shortlist interactions
- `dist/scenes.js` district, community and custom scenes
- `dist/editor.html`, `dist/editor.js` Studio
- `dist/project-store.js` local project persistence
- `dist/assets` concept renders, floor drawing and licensed fonts

## Data and imagery

Architecture, commercial listings, area figures and community amenities are illustrative. Concept imagery was generated with the built-in image generator. Geist is distributed under its bundled OFL license.

The Sites manifest binds this checkout to the private deployed site. Publishing uses the Sites source workflow. GitHub contains the same application source.

### Image generation briefs

Built-in image generation produced the Yetbuilt concepts.

- District — a wide architectural view of a rounded residential tower beside a separate contemporary commercial building with a shopfront promenade.
- Community — an elevated overview with three residential wings, retail, swimming pool, sports court, playground, landscaped gardens and entrance drive.
- Bedrooms — separate premium contemporary primary bedrooms for the 2, 3 and 5 BHK concepts.
- Balcony — a planted curved veranda overlooking a tropical landscape.

These are stored in `dist/assets/district.webp`, `community.webp`, `bedroom-{2,3,5}.webp` and `balcony-v3.webp`.
