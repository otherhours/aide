# Brand icons

`platy` uses the **bill-dip platypus** mark (`#3-A Bill Dip`): eyes closed, bill tip dipping calmly into conductive water.

- `prod/` — Slate Blue (`#294257` → `#1D3040`) primary icon pack with cyan-teal (`#64D6C9`) meniscus, full-bleed PNGs, macOS squircle PNG (`platy-dark-macos-1024.png`), multi-size ICOs, and traced vector `logo.svg`.
- `dev/` — Warm mist-cream (`#F3EFE6` → `#E5E0D5`) light-mode `platy` dev icon pack so dev and prod builds are easy to tell apart in the Dock.
- `nightly/` — Warm plum-amber dusk Icon Composer project.

`apps/web/public/` and `apps/docs/public/` carry the `prod/` web PNG/ICO exports and `platy` vector `logo.svg` (completely independent of upstream T3 Code artwork).

## macOS exports and `Assets.car`

Upstream's compiled `Assets.car` catalogs were removed during the `TRADEMARK.md` compliance rebrand because they contained the T3 mark. On macOS 26+, desktop builds use `.icns` unless you recompile new catalogs with Xcode 26 or newer (shown for `prod`):

```sh
xcrun actool assets/prod/app-icon.icon --compile assets/prod --app-icon app-icon \
  --output-partial-info-plist /dev/null --target-device mac --platform macosx \
  --minimum-deployment-target 26.0
rm assets/prod/app-icon.icns
```

Run `vp run icons:export` only if you want to overwrite the PNG/ICO exports from the Icon Composer `.icon` projects.
