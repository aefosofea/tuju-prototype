# TuJu+ Malaysia — Smart Navigation Application (PROTOTYPE ASSIGMENT PROJECT)

An interactive mobile web application built using HTML5, CSS3, JavaScript, and Leaflet, without requiring Node.js or a build step.

## Project File Structure

- `index.html` — Main interface structure of the TuJu+ application.
- `styles.css` — TuJu's dark theme styling, phone frame and desktop layout, building and house map styles, navigation HUD, and bottom sheet.
- `data.js` — Location data covering Malaysia, including major cities in all states, PLUS/LPT rest and service areas (R&R), AWAS speed cameras, flood zones, road closures, community reports, and contacts.
- `map.js` — Interactive Leaflet map engine with three background modes: **House (Dark)**, **House (Light)**, and **Satellite (Photo)**.
- `voice.js` — Smart voice navigation engine using the Web Speech API and audio warning tones using the Web Audio API.
- `app.js` — Main application logic, including nationwide location search using Nominatim, smart route planning using OSRM, community traffic reports, live location sharing, and user feedback.
- `vendor/` — Locally stored Leaflet libraries, including `leaflet.css` and `leaflet.js`.
- `server.ps1` — Local PowerShell web server (`http://localhost:8765/`) with map tile proxy, address search (`/api/geocode`), and driving route (`/api/route`) support.

## How to Open and Run the Application in VS Code

1. Open **Visual Studio Code (VS Code)**.
2. Select **File → Open Folder...** and choose the following folder:

   `C:\Users\Asus\.gemini\antigravity\scratch\tuju-app`

3. Open the terminal in VS Code by pressing `Ctrl + ~`, then run the local server using the following command:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1
   ```

4. Open a web browser and navigate to:

   `http://localhost:8765/`

> **Note:** You can also open `index.html` directly or use the Live Server extension in VS Code. However, when running without `server.ps1`, the search and map features will connect directly to OpenStreetMap and OSRM services.
