# Building the block worlds

`builder.js` and `blocks.js` in the site root are built from `dev/src` with esbuild (three.js 0.187, MIT license, bundled into builder.js):

    npx esbuild dev/src/builder.js --bundle --format=esm --minify --target=es2020,safari15 --outfile=builder.js --external:./blocks.js --legal-comments=eof
    npx esbuild dev/src/blocks.js --bundle --format=esm --minify --target=es2020,safari15 --outfile=blocks.js
    python3 dev/tools/make_sw.py .

`dev/tools/patch_index.py` is the one-time change that added the builder to index.html. `dev/e2e.mjs` is the phone-size browser test (puppeteer).
Block type ids are saved inside worlds, so new types only ever go at the end of the list.

`dev/fit.mjs` checks that the play screen fits common iPhone sizes, Safari and Home Screen app, with no scrolling, including the missed-fact tip. Run `node dev/serve.mjs . 8765` first; it stands in for the notch and home bar insets.
`dev/devices.mjs` runs the same check on Android phones, iPads and tablets, Chromebook, laptop and desktop sizes, and phones turned sideways, with touch, mouse and keyboard. `dev/webkit.mjs` repeats it in WebKitGTK (Safari's engine) through WebKitWebDriver on port 4444 (run it under xvfb-run).
