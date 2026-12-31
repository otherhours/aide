# Brand icons

The three Icon Composer projects hold the vector source layers for `diffy`'s application icons:

- `dev/app-icon.icon` (teal drafting grid)
- `nightly/app-icon.icon` (warm plum-amber dusk)
- `prod/app-icon.icon` (forest obsidian with emerald accent)

Each project currently carries the placeholder geometric `a.` monogram in `text.svg` (replace with the Diffy platypus artwork and run `vp run icons:export` to regenerate PNG/ICO exports).

The checked-in PNG, ICO, SVG, and web assets in `assets/`, `apps/web/public/`, and `apps/docs/public/` are completely independent of upstream T3 Code artwork.

## macOS exports and `Assets.car`

Upstream's compiled `Assets.car` catalogs were removed during the `TRADEMARK.md` compliance rebrand because they contained the T3 mark. On macOS 26+, desktop builds use `.icns` unless you recompile new `diffy` catalogs with Xcode 26 or newer (shown for `prod`):

```sh
xcrun actool assets/prod/app-icon.icon --compile assets/prod --app-icon app-icon \
  --output-partial-info-plist /dev/null --target-device mac --platform macosx \
  --minimum-deployment-target 26.0
rm assets/prod/app-icon.icns
```

Run `vp run icons:export` (macOS with Icon Composer 2+) to regenerate derivative exports after changing the SVG layers.
