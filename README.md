# GeoClaim Pro • US History and Terrain edition
**Vercel source package** — See [DEPLOY.md](DEPLOY.md). For local use build dist first with `npm ci` and `npm run build`.
**Mobile use** — See [MOBILE.md](MOBILE.md) for HTTPS hosting, phone installation and offline preparation.


Extract the whole archive. With Python 3 installed, run `python start.py` (Windows can use `py start.py`, macOS and Linux can use `python3 start.py`). Keep the terminal open. The launcher serves the prebuilt dist folder only on http://127.0.0.1:4291/. Directly opening index.html will not work.

For development use Node 24, run `npm ci`, then `npm run dev -- --host 127.0.0.1`. To update dist run `npm run build`. Host dist at the domain root over HTTPS. Keep .bin files as raw binary without a Content-Encoding header. External maps and live archives require internet. No AI service or key is used.

## Free historical research

Open **History** on the 2D map. Select a locality first to prefill a place search, or use the map center. The 50 states and Washington, DC are included. This is a starter collection and a search tool. Coverage varies by place, collection, year and language.

- **Collection** includes 2,318 Internet Archive publication entries from 1800–1960, filtered by state and mining or geology terms in titles. Matches can include namesakes. District scans and historical maps appear first. California includes two additional Nebraska newspaper reports with editorial summaries and OCR excerpts.
- **Search** sends submitted terms to the selected free provider via the bundled Python launcher. The newspaper state selector refers to the publisher’s location. For coverage in out-of-state papers, search all states with a town or district name. Live queries are limited to a sample. Other archives are direct links. Use those links for more results or if a provider rate limits or times out. Access and reuse terms vary by item. A static host or Vite alone lacks the Python endpoints.
- **Topo maps** queries the [USGS Historical Topographic Map Collection](https://historical1.arcgis.com/arcgis/rest/services/USGS_Historical_Topographic_Maps/ImageServer) via Esri. Use Find sheets here for the selected coordinates, or select a state and browse its capital. The included index has 1,181 sheet references across 51 capital points. Imagery streams online. The date slider filters results, including undated sheets at all times. Choose a sheet and adjust opacity. Pan back if you move beyond its footprint. Scan boundaries and georeferencing are approximate.
- **Lore** includes three linked modern summaries and 265 historical selections from Charles M. Skinner, *Myths and Legends of Our Own Land*, a public-domain US text transcribed in [eBook 6615](https://www.gutenberg.org/ebooks/6615). Historical language, stereotypes and reconstructed traditions may be inaccurate or offensive. State tags include text mentions. These are not verified discoveries. No precise hidden mine locations are asserted. History pins mark only the supplied area references and personal notes.
- **Add** records personal research at the chosen point. Classifications are user-assigned. **Saved** exports records to JSON. Browser storage is local to the current origin and can be cleared. Full-page PDFs, included OCR, excerpts, story text and capital indexes work without external services. Online views, searches, map tiles and links require connectivity.
- Use the local launcher as supplied. It caches recent results in memory and throttles requests per provider. It is intended for individual research. API terms, content rights, availability and quotas can change. Check each archive before publishing or redistributing materials. Run `python archive_test.py` with the local launcher running and Playwright installed.

## Explore

- Start in Colorado's San Juan Mountains. Search by place or decimal latitude, longitude. Place names go to OpenStreetMap Nominatim on submission. Zoom out for regional totals, click a total or zoom in for individual records. The category panel contains a local text filter for names, minerals and other description text. A mention is not verification of a deposit.
- Open 3D in the header or from a report. Drag to pan, scroll or pinch to zoom, right-drag to orbit. Use the controls for tilt, rotation, terrain exaggeration, surface and pins. Return to 2D for regional totals, overlays, search, field tools and filters. The camera center and zoom sync between views. Pins come from the 2D footprint after movement settles, so the far horizon can extend beyond them. The elevation readout samples the original DEM at center, independent of exaggeration. At high zoom or extreme exaggeration a ridge may block the camera. Zoom out or reduce height.
- Field saves a center point or selected site with a note. GPS requires permission and HTTPS or localhost. Tap empty map space to measure horizontal distances. Export GeoJSON before ending a measurement. Only waypoints and notes persist in browser storage on the same device, browser and origin. Back them up before clearing data. No account or cloud sync.
- Map imagery, elevation, external images, geocoding and overlays require internet. Opening the map shares requested areas with tile providers. A GPS fix recenters the map. If 3D is unsupported, return to 2D. Allow time for individual elevation and imagery tiles to arrive. The imagery and terrain can have different capture dates and precision.

## Rendering choice

[deck.gl 10](https://deck.gl/docs/developer-guide/webgpu) supplies WebGPU and WebGL2 paths for terrain and terrain-aware picking. The renderer is imported when 3D opens. The live backend is displayed. If WebGPU stalls before the first terrain tile, the app attempts WebGL2 after 15 seconds. Use the WebGL2 button to switch sooner. Auto starts from reported memory, processor count, data saver, pointer and viewport when available. Eco, Balanced and Detail cap render pixel ratios at 0.8, 1.25 and 2, with mesh tolerances of 12, 5 and 2 and simultaneous tile budgets of 4, 6 and 10. Manual settings override adaptation. Auto samples animation frame intervals during interaction and uses sustained slow and fast windows to change quality. Timing reflects the browser, not isolated GPU time.

[MapLibre](https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/) offers integrated terrain. [Cesium](https://cesium.com/platform/cesium-ion/content/cesium-world-terrain/) is well suited to globe-scale tiles. [Google Photorealistic 3D Tiles](https://developers.google.com/maps/documentation/tile/3d-tiles) requires a configured Maps project. This build prioritizes WebGPU, real elevation, and no new account. It does not include photogrammetric buildings or survey-grade LiDAR.

## Data and verification

The snapshot uses the existing project's KML feed. Run `python index_localities.py` to refresh or pass a local KML path. Rebuild afterward. The index groups data into 4° cells. Labels ending in The Moon, Mars, Venus or Mercury are excluded. One wrapped Taiwan longitude was normalized. Planet filtering and locality classifications use names and keywords. Check records at their source. The BLM surface layer does not establish mining claim status, ownership or access. Review provider licenses and attribution before redistributing data or deploying publicly.

Elevation uses [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) in Terrarium format. Imagery and topography use Esri and contributors. Mineral links and image references come from Mindat. Reference images are examples matched by name.

Run `npx tsc --noEmit` and `node --experimental-transform-types check-quality.mjs`. For the browser check, install Python Playwright and Chromium, serve dist using `python -m http.server 4210 --bind 127.0.0.1 -d dist` and run `python smoke.py` separately. The browser check blocks third-party requests and uses the packaged data.

## Field checks and photo coverage

BLM uses the official national Surface Management Agency service and MLRS mining claims not closed. Results are approximate and capped at 50 in a 2 km radius. Neither access nor claim availability can be inferred. Point queries send coordinates to BLM.
Run `node build-photos.mjs` after replacing the mineral list. The index links to original photos. Some hosts reject embedded requests. Commons examples use individual file credit links and may show material from other sites.
