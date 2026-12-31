# Brand icons

The three Icon Composer projects hold the vector source layers for `aide`'s application icons:

- `dev/app-icon.icon` (teal drafting grid)
- `nightly/app-icon.icon` (warm plum-amber dusk)
- `prod/app-icon.icon` (forest obsidian with emerald accent)

Each project uses `text.svg` for the `aide` geometric `a.` mark and `background.svg` when the background is a vector layer.

The checked-in PNG, ICO, SVG, and web assets in `assets/`, `apps/web/public/`, and `apps/docs/public/` are generated for `aide` (completely independent of upstream aide artwork).

## macOS exports and `Assets.car`

Upstream's compiled `Assets.car` catalogs were removed during the `TRADEMARK.md` compliance rebrand because they contained the T3 mark. On macOS 26+, desktop builds use `.icns` unless you recompile new `aide` catalogs with Xcode 26 or newer (shown for `prod`):

```sh
xcrun actool assets/prod/app-icon.icon --compile assets/prod --app-icon app-icon \
  --output-partial-info-plist /dev/null --target-device mac --platform macosx \
  --minimum-deployment-target 26.0
rm assets/prod/app-icon.icns
```

Run `vp run icons:export` (macOS with Icon Composer 2+) to regenerate derivative exports after changing the SVG layers.
