# Building the block worlds

`builder.js` and `blocks.js` in the site root are built from `dev/src` with esbuild (three.js 0.187, MIT license, bundled into builder.js):

    npx esbuild dev/src/builder.js --bundle --format=esm --minify --target=es2020,safari15 --outfile=builder.js --external:./blocks.js --legal-comments=eof
    npx esbuild dev/src/blocks.js --bundle --format=esm --minify --target=es2020,safari15 --outfile=blocks.js
    python3 dev/tools/make_sw.py .

`dev/tools/patch_index.py` is the one-time change that added the builder to index.html. `dev/e2e.mjs` is the phone-size browser test (puppeteer).
Block type ids are saved inside worlds, so new types only ever go at the end of the list.

`dev/fit.mjs` checks that the play screen fits common iPhone sizes, Safari and Home Screen app, with no scrolling, including the missed-fact tip. Run `node dev/serve.mjs . 8765` first; it stands in for the notch and home bar insets.
`dev/devices.mjs` runs the same check on Android phones, iPads and tablets, Chromebook, laptop and desktop sizes, and phones turned sideways, with touch, mouse and keyboard. `dev/webkit.mjs` repeats it in WebKitGTK (Safari's engine) through WebKitWebDriver on port 4444 (run it under xvfb-run).

Without esbuild, `python3 dev/tools/splice_builder.py .` swaps the Starbeat part of builder.js for dev/src/builder.js (keeping the bundled three.js as is) and copies dev/src/blocks.js to blocks.js. Then run make_sw.py as usual.
The Supernova block (id 25) is animated: blocks.js paints it with ANIM.supernova on a small canvas of its own, a few times a second, only while one is placed in the open world.

`dev/trends.cjs` tests the tappable trends on the Grown-ups and Home screens in jsdom (`npm i jsdom`, then `node dev/trends.cjs`): old saves get their tries rebuilt from the saved results, new tries keep dates and the first ever try, and every stat opens its trend. Each fact keeps its first try and last 5 tries in `log`/`first`; `S.first` holds the first round, quest and blitz; `S.days` holds one line per day played.
