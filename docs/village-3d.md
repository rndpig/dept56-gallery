# The village in 3D

`/village` shows the whole display as it stood on December 31, 2026. Guests can look around, find a piece by name, and tap a piece to see what it is. `/village?piece=<catalog id>` opens at that piece.

## What it is made of

- 12 Scaniverse exports (3D Gaussian splats, not meshes) and 50 photos. The originals are about 1.9 GB and are not in git.
- `public/village/full-*.sog` (4.3 million points, computers) and `phone-*.sog` (1.3 million, phones and first view everywhere).
- `src/tour/village.json`: every located piece with its position, the clearest place to look at it from, and its area.

Units are meters. +x is north (the window wall), +y is up, +z is east.

## How it was built (`scripts/village`)

The scripts expect a working folder with `raw/` (the scans), `photos.json` and `catalog.json`, and run from inside it.

| Step | Script | What it does |
|---|---|---|
| 1 | `coarse.py`, `icp.py` | Fit each close-up scan onto scan 1, which covers the main display. Most fit within about 10 mm. |
| 2 | `sep.py`, `level.py` | Place the cabinet and the Santa Claus display, which stand apart. Their distance from the main display is less exact, a few centimeters. |
| 3 | `xform.py`, `own.py` | Move everything into one space and let the sharpest scan win each spot. |
| 4 | `build.py` | Crop to the display and fade the edges. Uses `slab.py` (plain snow the scanner could not see) and `standin.py` (eight pieces rebuilt from photos). `clean.py` removes leftovers of the room and soft blobs at the outer edges; `edgeviews.sh` shows twelve looks at the edges, and `pieces_safe.py` checks that no located piece was harmed. |
| 5 | `pack.sh`, `publish.sh` | Make the two files and copy them to `public/village`. |
| 6 | `make_village.py` | Turn `found/*.json` (who stands where) and `fixes.json` into `village.json`. |

`pick.py` turns a pixel in a rendered view into a 3D position, and draws located pieces back onto a view as a check. `found/BRIEF.md` is the instruction sheet for identifying pieces.

Names, photos, years and descriptions are copies from the catalog. After editing pieces in Manage, run `npm run refresh:village`, then build and deploy.

## Known limits

- Rebuilt from photos: Petting Zoo, DQ Cone House, Dairy Queen Delivers, DQ Yummy Treats, A Perfect Spezimen, Route 1, Teddy Bear Training Center and its bear. They look right from the front, not from the side.
- The stair side of the long lane and the southeast corner were scanned from one side only and are soft up close.

## Fly-through

**Fly through** on `/village` plays `src/tour/flight.json`: a list of places to stand (`from`) and look at (`pos`), joined into one smooth curve, about 2 seconds apart. To change the route, edit `scripts/village/mkflight.py`, then in the working folder run `flightcheck.py flight.json` (keeps at least 10 cm from everything) and `flight.mjs` with `flysheet.py` for preview frames. Copy the result to `src/tour/flight.json`.
