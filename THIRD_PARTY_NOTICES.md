# Third-Party Notices & Licenses

The MIT License in [LICENSE](LICENSE) covers the original orchestration, server, bridge, template, UI, and tooling source code authored for **video-workbench**. It does not relicense third-party frameworks, engines, or asset libraries you fetch or install alongside it.

> See also the root [NOTICE](NOTICE) file for copyright attribution required when redistributing derived showcase screenshots.

### Sample screenshots in `docs/assets/`

- `hero-pure-code-f95.jpg` and `cli-typer-f150.jpg`: rendered purely by our own MIT-licensed Remotion template code using `examples/brand-launch-props.json` / default props, with **zero third-party media assets**.
- `brand-launch-f95.jpg` and `fisheye-9x16-f110.jpg`: rendered by our Remotion templates with an imported OpenMotion showcase map image (`nyc-paris-flight/assets/map-nyc-paris.png`). Per upstream Apache-2.0 terms, that map artwork carries **© OpenStreetMap contributors © CARTO** attribution (watermarked inside the asset itself) and originates from HeyGen HyperFrames (`070b964d...`, Apache-2.0) via OpenMotion. Full attribution is recorded in [NOTICE](NOTICE).

## 1. Remotion (`remotion`, `@remotion/*`)

- Website & license terms: https://www.remotion.dev/license
- Remotion is **source-available under the Remotion License**, not plain MIT. Individuals and small organizations below Remotion's commercial threshold may use it free of charge; larger companies may require a paid Company License.
- Please review Remotion's current license terms before using this workbench in a commercial organization.

## 2. OpenMotion (`nexu-io/openmotion`)

- Repository: https://github.com/nexu-io/openmotion
- License: **Apache License 2.0** (see `services/openmotion/LICENSE` after cloning).
- OpenMotion is **not vendored into this repository's git history**. Running `pnpm bootstrap:openmotion` shallow-clones it locally into `services/openmotion/` (with Git LFS fetching disabled by default).
- Media, brand kits, fonts, and reference material inside OpenMotion's `library/` may carry their own upstream licenses and trademarks. Refer to files such as `library/brand-kits/NOTICE.md`, `library/brand-kits/THIRD-PARTY-NOTICES.txt`, and individual `TEMPLATE.md` provenance notes before redistributing rendered videos commercially.

## 3. create-vibe-motion (`vibe-motion/create-vibe-motion`)

- Repository: https://github.com/vibe-motion/create-vibe-motion
- npm package `create-vibe-motion` license: **MIT**.
- The `remotion/` workspace package was bootstrapped with `create-vibe-motion` (browser-executable helper, audio track manifest runtime, starter `motion/` plugin structure, and CLI wrapper scripts), then extended with our multi-template registry and custom templates.
- Copyright remains with the `vibe-motion/create-vibe-motion` contributors for their original scaffold portions.

## 4. Vibe Motion Skills (`vibe-motion/skills`) & MotionFace

- Skills repository: https://github.com/vibe-motion/skills
- Community site: https://motionface.cc
- Our built-in templates (`BrandLaunchHypercut`, `CliTyperDemo`, `FisheyeFocusCallout`) are original Remotion React components inspired by the workflow ideas of `brand-launch-video-star`, `claude-typer`, and `fisheye-motion`, rather than verbatim copies of those skill repositories.
