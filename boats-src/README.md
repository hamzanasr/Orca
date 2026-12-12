# Boat pages

The top of every page in `Orca/boats/` and `Orca/en/boats/` (gallery, spec tiles, amenities and the
booking box with add-ons and a live total) is generated:

```bash
node boats-src/build.mjs           # all boats, Arabic + English
node boats-src/build.mjs orca-7    # one boat
```

- `data.mjs`: prices, people rules, add-ons and amenities per boat. **Change a price here, then rebuild.**
  The old full price list under "تفاصيل القارب وجدول الأسعار الكامل" on each page is plain HTML
  (between `BP:LEGACY` markers): update it by hand too, together with the JSON-LD offers in `<head>`.
- `extracted.json`: titles, badges, marinas and photo lists taken once from the old pages (`extract.mjs`).
  To add or reorder photos, edit this file and rebuild.
- `icons.mjs`: the line icons.
- `Orca/boat-booking.css` and `Orca/boat-booking.js`: styles and behaviour. After editing them, bump
  `ASSET_V` in `build.mjs` and rebuild.
