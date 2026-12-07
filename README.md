# Makeable

**Live app:** https://auxxed.github.io/makeable/

Pick the tools you already own and instantly see every project you can build today, which projects are **one tool away**, and **which single tool unlocks the most new projects**.

Zero backend, zero accounts, works offline as an installable phone & desktop PWA.

## Use Cases

- **Weekend makers & homeowners**: Check off your drill, tape measure, and hand saw to find weekend builds you can start immediately—without another hardware-store trip.
- **Smart next-tool shopping**: Instead of guessing whether a jigsaw, circular saw, router, or 3D printer gives you more mileage, Makeable ranks every unowned tool by how many new projects it unlocks (handling equivalent-tool groups like *"any saw that makes curved cuts"*).
- **Tech & desk tinkerers**: Covers **65 tools** and **155 projects** across **9 crafts** — Woodworking, Metalwork, Electronics, Computers & tech, Digital fabrication, Sewing, Leatherwork, Around the house, and Life & workspace.
- **Shareable workshop presets**: Bookmark or share any tool list via URL query string, e.g. `https://auxxed.github.io/makeable/?tools=drill,tape,square,jigsaw`.

## Highlights

- **Single-pass BigInt bitmask matcher**: Evaluates all 155 projects and ranks every candidate next tool in microseconds, including overlapping tool-group requirements.
- **Filter by craft, skill level & time**: Narrow projects to 30-minute quick wins or multi-hour builds, and save favorites locally.
- **Offline-first PWA**: Installable on iOS, Android, and desktop via `manifest.webmanifest` + `sw.js`.
- **Formally verified engine**: Includes 500-board property tests and Z3 formal proofs (`tests/verify_invariants.py`).

## Run Locally

No build step required—serve the folder with any static HTTP server:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Tests & Verification

```sh
node --test tests/property_test.mjs
python3 tests/verify_invariants.py
```
