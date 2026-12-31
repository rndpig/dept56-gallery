# Adding new houses and accessories from photos

Use this when pieces are on display, or newly bought, and are not in the catalog yet. An agent does the steps; the owner only takes the photos.

1. **Take photos.** One per piece is best: front on, the sign readable, nothing in front of it. A wide photo of a shelf also works, because each piece can be cropped out of it.
2. **Make a folder** in the session scratchpad with `drafts.json` and one cropped `<slug>.jpg` per piece, at most 1200 pixels on the long side. Look at every crop.
3. **Fill in `drafts.json`:** a list of `{ "slug", "kind": "house" | "accessory", "name", "sku", "year", "retiredYear", "description", "catalogNote" }`.
   - Name: read it from the sign, then confirm it with a web search. If the official name is not known, use a plain description and say "Name to confirm" in `catalogNote`.
   - Leave a number or year `null` when no source states it. Never guess.
   - Description: two or three plain sentences about what the picture shows.
   - Add `"hold": "reason"` to keep a piece out for now, for example because the photo is blurry.
4. **Check:** `node scripts/add-pieces.mjs <folder>` lists what would be added. It skips anything whose number or name is already in the catalog.
5. **Add:** the same command with `--write`. It uploads the photo and creates the entry, one piece at a time, and saves each new id in `drafts.json`. If it stops, run it again: nothing is added twice.
6. **Place it in the 3D village** if it is on display: see [village-3d.md](village-3d.md).

One piece at a time, the Manage page in the app does the same job.
