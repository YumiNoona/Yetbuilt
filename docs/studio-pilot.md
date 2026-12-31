# YetBuilt Studio and CRM pilot

## Run locally

From the repository root use npm ci once, then npm run studio for http://127.0.0.1:8475/ and npm start in a second terminal for http://127.0.0.1:8474/crm.html. The CRM uses the configured service. Avoid entering test leads into a live account. Run npm run check for isolated tests. Rebuild the native CRM assets with npm run build:crm after editing dist/crm.js, crm.html or crm.css.

## Author a tour

1. Import the site image first. Add a building render, a white plan, its matching furnished plan, then a cutsection scene. Make sure both plans use the same crop and alignment.
2. Draw a building outline. In Hotspots, use Shape for geometry, Details for names, Actions for behaviour and Style for colour. Link the building to its render. Draw the floors and link each to its white plan. Use Preview image on hover and Open directly on click.
3. Trace a Residence on the white plan. Set the furnished image as 2D reveal, the cutsection as Destination and Select first for On click. Clicking pins the selection. Click a blank area to clear it. On touch, use Select first wherever visitors should review details before entering.
4. Add gallery images to the cutsection scene. Group them under Dimensions, Interiors or Amenities. Check Back, favourites, full-screen images and tab order. The standalone viewer saves favourites on that browser only.
5. In Scene choose the project layout. Glass floats over the image, Folio uses a light left column, Dock uses a lower strip, Split puts details on the right and Frame uses a centred title. All five share the compact viewer on small screens.
6. Preview and export .yb. Use Project > Import project to reopen it. Browser saves stay in the current origin and browser profile. Windows saves are separate. Export before clearing browser data. Never include secrets or private leads.
7. Give the recipient the .yb and skills/yetbuilt-handoff folder. For trusted exports run node skills/yetbuilt-handoff/render.mjs tour.yb tour.html. Use a fresh output path. The file contains executable viewer code so review outside packages before opening their HTML.

## Findings and next release

Studio uses studio/ui and a Tauri shell. The independent Aurora site in dist has building-specific data and live sales features. Its sales-client talks to cloud/worker.mjs and cloud/domain.mjs via Cloudflare Durable Objects and WebSockets. Editing a portable tour does not change that site or its inventory. The demo in release uses the cloned site's community polygons and illustrative building and gallery links. It is not verified sales material.

- [x] Browser project library and native project bridge, action controls, grouped galleries, initial layout presets and portable viewer.
- [x] Sales follow-up date and dashboard queue ordered oldest due first. Won and lost leads are excluded. Dates follow the salesperson's local calendar.
- [ ] Test one real tower with a nontechnical author. Measure editing time, missed links and keyboard usability. Review both applications at laptop widths and the buyer experience on touch devices.
- [ ] Replace the inline media format for large projects. The v1 file cap is 180 MiB including base64. For 1–5 GB use a v2 archive with a manifest, deduplicated media by content hash, thumbnails, lazy loading and an unpack step. Keep v1 readable.
- [ ] Give each unit a stable inventory ID. Connect the portable viewer to authenticated project-specific sales APIs and consented visitor events. Keep private records out of public HTML.
- [ ] Finish the visual redesign and mobile variants after checking all five layouts with a dense floor plan. Test native installers, browser export and backups before release.

## Hostinger deployment proposal

Keep the shared tools in this repo and independently named projects in separate repos as needed. Keep media outside Git. Use a private deployment register mapping each approved host to one client ID, project ID, public folder and database name. Example logical paths follow. Confirm the available document roots, app limits and database quotas in hPanel before creating sites.

| Public host | Public folder under hosting root | Logical MySQL database |
| --- | --- | --- |
| mayfair.example.com | clients/client-a/mayfair/public/ | client_a_mayfair |
| gardens.example.com | clients/client-a/gardens/public/ | client_a_gardens |
| harbour.example.com | clients/client-b/harbour/public/ | client_b_harbour |

Each public folder holds the viewer and assets/{buildings,plans,cutsections,dimensions,interiors,amenities}. Keep source bundles, credentials, backups and database dumps outside every public root. MySQL lives in the database service. Use one restricted database user per project and the actual names assigned by hPanel. Authenticate CRM users per project server-side. Reject unknown hosts. A separate folder by itself does not enforce security.

Use lowercase hyphenated unique project slugs. For a custom client domain, verify ownership, configure the host and TLS, point DNS at the assigned target and redirect aliases to the canonical host. Retain email records. If nested document roots are unavailable, use each site's assigned public_html and preserve the client/project hierarchy in the deployment register.

Pilot on a staging subdomain. Port the Worker endpoints to a supported runtime with MySQL transactions, revision checks and polling if persistent connections are unavailable. Test two simultaneous sales edits, separate client accounts, exports, deletion, backup restore and rollback. Switch DNS only after staging passes. With 100 GB total, reserving 20 GB leaves about 16 projects at 5 GB or 40 at 2 GB before other overhead. Review usage monthly.

## Studio workspace

Select the stacked layers on the welcome screen for an editable sample with five illustrative floor bands. Use the image button for new renders or the upload button for a .yb file.

- **Left** — choose a scene and pick a layer. Drag rows to reorder or use the arrows. The top row draws last. The eye and lock affect editing only. Hidden areas are still part of the visitor tour.
- **Bottom** — select (V), pan (H), rectangle (B), outline (P), bends (C), edge assist and stack floors. Hover for a tool name. Use F to fit the view, Shift+F to frame a selection and F2 to rename. Ctrl+D duplicates a selected area.
- **Right** — select the shape, document, connection or slider icon to work on geometry, details, interactions or appearance. X and Y measure the top-left of the vertex bounds in the original image. W and H scale the vertices in pixels.
- **Top** — the split icon opens live preview inside the canvas. Changes restart it from the edited scene and selection. The phone icon changes the preview width. Escape returns to the canvas. Play opens the entire tour at its opening scene. The download arrow exports .yb.
