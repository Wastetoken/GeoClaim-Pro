# GeoClaim Pro in the field

## Install on a phone

The release includes a web app and a desktop launcher. A phone needs the deployed HTTPS address. Neither a ZIP file nor a laptop's localhost address installs the app on a phone.

For a team, serve the contents of dist at the root of a dedicated HTTPS origin. The smaller web ZIP contains this directory's contents at its root. Use a host that serves .js as JavaScript, .webmanifest as application/manifest+json, and .bin as binary without Content-Encoding. Revalidate sw.js and index.html on each visit. Never expose the development server or local Python launcher to the public internet. A static deployment supports bundled history and outbound archive links. In-app live text search also needs a same-origin /api/history endpoint with appropriate authentication and rate limits. Verify provider usage and data distribution rights before public deployment.

Open the site in Safari on iPhone or iPad and use Share → Add to Home Screen. On Android open it in Chrome and choose Install app or Add to Home screen from the menu. Open the installed copy **before** downloading trips or recording notes. The browser and installed app may have separate storage. Stay on the same hostname and protocol.

## Prepare before losing service

1. Search for your destination, or enter decimal latitude, longitude. Center the map on the trip. Wait for the map to load.
2. Open Field and choose Save area around center. Locality records and a limited relief image are stored separately from external imagery. The image covers a three by three block of zoom-11 elevation tiles, roughly 46 km across at 38° latitude, with the selected point somewhere in the middle tile. Only the shaded area has downloaded relief. It is a broad landscape reference, without roads, trails or property boundaries. If the app reports points only, retry online. Repeat for other stops.
3. Choose Save history to download the bundled collection and scans. Wait for confirmation. Browser storage may be cleared under pressure or in private browsing.
4. Turn on airplane mode, close and reopen the app. It starts at the most recently saved area when the browser reports offline. Check the entire intended route. Use Field to switch areas. A saved relief image stays on top until hidden. Satellite, street maps, 3D, remote photos, live searches, online overlays and address lookup still need connectivity.
5. Try GPS outside. Allow location access. The first fix centers the map. The blue circle indicates reported accuracy. Save GPS fix records the latest fix. Save map center records the center of the viewport. Stop GPS when done to conserve power. GPS accuracy depends on the receiver, sky visibility and operating system. Background recording is not supported.
6. Export GeoJSON for waypoints and measurements. Use History → Saved to export research separately. Export before clearing storage or changing device. Backups are personal files and may include precise coordinates.

Bring independent offline navigation and emergency supplies. This app cannot establish access rights, land ownership, route safety or current claim status.
