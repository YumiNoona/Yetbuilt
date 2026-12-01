# Yetbuilt

An interactive property explorer and visual authoring studio. Browse residences, commercial spaces and community amenities, then create your own image-based experiences.

## Run locally

Requires Python 3, or any static web server.

```sh
python -m http.server 8474 --directory dist
```

Open http://localhost:8474. Open Create in Studio to add an image, draw regions, and preview the result.

## Studio workflow

- Drop a JPG, PNG or WebP into Studio, or choose an image from disk.
- Drag a Box to create a region. Use Outline for custom shapes or Edge outline to follow nearby contrast edges.
- Select a shape to name it and add its details. Drag the corner handles to adjust it or drag inside the shape to move it.
- For repeated floors, choose Floors, drag over the facade, adjust its four corners, and select Create floors.
- Use Undo and Redo to correct changes. Studio autosaves to this browser.
- Open saved views with Open. Preview opens the current interactive scene. File options include image upload, project import and export.

The viewer uses Residential, Commercial and Community categories. Sample property names are Canopy Residences, Exchange House and The Grove.

Images and Studio edits are saved locally in IndexedDB. Exported projects include their images. Edge assistance runs locally and uses image contrast to suggest corners and outline points. Review its suggestions and adjust the handles on low-contrast or complex shapes.

## Project structure

- `dist/index.html` main viewer
- `dist/app.js` residence, plan, room and shortlist interactions
- `dist/scenes.js` district, community and custom scenes
- `dist/editor.html`, `dist/editor.js` Studio
- `dist/project-store.js` local project persistence
- `dist/geometry-tools.js` rounded paths and contrast edge assistance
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
