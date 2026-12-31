# Identify and locate every Department 56 piece in one district

A 3D model of a real Christmas village display exists. Your job: say which catalog piece is where, with a 3D position.
Work only in this folder: C:/Users/rndpi/Documents/Coding Projects/dept56-gallery/twin-work (cd there in each Bash call). Read-only except `loc/` and `out/id/`.
Do not install anything, use git, touch `raw/`, or change other files. Do not send anything to the internet.

## Frame
Metres. y is up. +x is north (window wall), +z is east. Tabletops are about y=-0.1; houses are about 0.12-0.2 tall.

## Material
- `out/id/<VIEW>.jpg` (1900x1150): renders of the 3D model from known cameras (`idviews.json`: [camera, target, vertical fov]). Your views are named in your task.
- `ph/NN.jpg` (2000 px wide copies) and `ph/strip1..14.jpg`, `ph/stills.jpg` (several photos stacked): real photos. `raw/` full-size originals, in the same order as `photos.json` (k = NN, f = raw file name), up to 16000 px wide. SIGNS ARE READABLE in the originals: crop them with PIL (`venv/Scripts/python`) into `out/id/` and Read the crop. Panoramas can be curved. Photos are ordered as the photographer moved around the display.
- `catalog.json`: 406 items (kind house/accessory, id, name, description, sku, year). Picture sheets: `cat/sheet_h0..3.jpg` (houses) and `cat/sheet_a0..2.jpg` (accessories); each picture has a code such as h57 or a12, `codes.json` maps code -> id. `cat/<id>.jpg` is a larger picture.

## Tools
- `venv/Scripts/python pick.py VIEW x,y [x,y ...]` gives the 3D position under pixels of a view. Click the middle of the front of the house, not a tree in front.
- Extra views: write `loc/views_<YOU>.json` ({"<YOU>_1": [[cam],[target],fov], ...}) then `node idr.mjs <YOU>_1`. Keep fov 25-60. Close-ups 0.5-0.9 m away are good for reading signs. A camera inside a tree gives blur: move it. Do not run more than one render at a time.
- `venv/Scripts/python pick.py mark VIEW loc/<YOU>.json` draws your answers on a view. LOOK at it and fix what is wrong. This check is required for every view you used.

## Rules
- Identify by the sign, then by comparing the shape and colors with the catalog picture. Look at both pictures before you accept a match. Never guess from the theme of the neighborhood.
- `confidence`: "sure" (sign read, or unmistakable match with the picture), "likely" (good match, some doubt), "unsure". An honest "unsure" is much better than a wrong "sure".
- A Department 56 building or named accessory that is on display but not in the catalog: include it with `id: null`, the name from its sign or a short description.
- Every building must be accounted for. Accessories (figures, vehicles, signs): list each one you can match at sure/likely; do not list plain trees, fences, snow or unknown figures.
- One row per physical piece. Another district may see your pieces in the background: report only what stands in YOUR district.

## Output: `loc/<YOU>.json`
[{"name": "...", "id": "<catalog id or null>", "kind": "house|accessory", "pos": [x,y,z], "confidence": "sure|likely|unsure", "photo": NN, "note": "sign read / why"}]
`photo` = the photo number that shows the piece best. Save early and update as you go.
Your final message (short): counts, the uncertain ones with why, buildings not in the catalog, and anything a second person should check. Do not repeat the list.
