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
## World v2 (Dec 2026): bigger island, coast, digging, animals
- The island is 48 x 48 (was 32 x 32) and 8 layers deep. Ground can be dug out (Remove on island ground); digs cost and give no blocks and are saved as type 63 ('_'). The bottom layer and the sea floor stay.
- Sea on the south and east sides (`shore`, `colKind`, `groundAt` in blocks.js). The old 32 x 32 middle is always land, so v1 worlds open unchanged in the middle: `upgrade()` (and `wUp` in index.html) shift every coordinate letter up 8 and add the `.v2.` header.
- Animals (`ANIMALS`, `animalParts`, `createHerd` in blocks.js): sheep, pigs, cows and unicorns walk in from the land edges and later leave. They step down 1, step up 1 only onto untouched ground, never onto placed blocks, so any 1-high fence holds them. An animal that cannot reach an edge is penned; penned ones are saved in the world as `a: [[kind,x,y,z],...]`. Tapping an animal makes it wait 25 s.
- index.html imports `blocks.js?v=MODV` and `builder.js?v=MODV`; bump MODV whenever either file changes so phones never pair a new index.html with an old cached builder. make_sw.py and splice_builder.py read MODV from index.html.
- `sh dev/node/run.sh` runs Node checks (no browser): save upgrade, digging, sea, pens, wandering, and the built bundle with a stand-in WebGL context.
- Dec 21: icy north coast (snow beach, ice floes) with penguins (kind 4, stay on the icy coast, swim). Sea turtles (5) swim off the south coast, whales (6) in its deeper water and spout. Sea animals are not penned or saved.
- Pens: each pen has room for one animal per 6 floor squares (at least 2). Two fed grown animals of a kind in a pen have a baby about every 3 hours of real time (`TIMES` in blocks.js), worked out when the world opens from `w.at`. Babies grow up over 48 hours. Penned animals are saved as [kind,x,y,z,born,fed].
- Feed: once any world has a penned animal, each first-try right answer earns 1 feed (`S.feed`). Feed in the builder feeds every penned animal that has not eaten in 12 hours. Hungry after 24 hours (no babies), and after 72 hours one animal per day jumps its fence 25 s after the world opens unless fed (`w.esc`).
- Dec 21: the player's character (`avatarParts` in blocks.js), followed by the camera. Move stick and up/down buttons in index.html call `B.stick`, `B.lift`, `B.jump`; the Gravity button (`S.settings.grav`) switches between flying and walking with jumps, swimming in the sea, and automatic one-block step-ups. Keys: WASD or arrows, Space up or jump, Shift or C down, G gravity.
- Dec 21: water flows when gravity is on (`flowStep` in builder.js): from the sea or flowed water into dug-out spaces beside or below it, saved as type 62 ('-'). It never rises above sea level or pours off the island, and stays put with gravity off. Island view (`B.view`, `S.settings.view`) brings back the old whole-island camera.
- Dec 21: island is 68 x 68 (World v3, twice the area of v2). Saves are '.v3.' + 6 letters per entry, padded to a multiple of 4; `upgrade()` (and `wUp` in index.html) bring v1 and v2 worlds in with their centered coordinates unchanged, so the old coasts become land. Coast and sea animal zones are set from HALF.
- Dec 21: animals are solid to the player; a bump or tap in character view makes a farm animal or penguin follow her for 30 s (`herd.lead`), so she can lead it into a pen. Wild ones step away when she runs at them. Turtles and whales greet her when she swims close.
- Dec 21: Fence block (id 26, LOOKS.fence, cost 2, in START_TYPES): posts with rails toward fences or solid blocks beside it. Character view sky, light and rain or snow follow the town set in Parents (S.settings.place, Open-Meteo, cached in starbeat.wx); without a town or fresh weather it runs a 24 minute pretend day with weather changing every 4 minutes (SIMWX).
- Dec 21: in build mode the top bar floats over the 3D view (.bbar is absolute), so the sky runs to the top of the screen; the view and gravity switches and the help sit below it.
- Dec 21: mystery chests (builder `chest`, `chestResult`, `chestBaby`; index `askChest`, up to 8 a day in S.chests). A right answer opens one for blocks, sometimes feed or a baby animal. `chestNow()` brings one even past the daily limit.
- Dec 21: today's build. `needsPractice()` picks the seen fact (both factors 2 or more) ranked as most needing practice; `daily()` keeps it for the day in S.daily. Array Tiles (id 27, START_TYPES) come only from the fact family mini games in `factGame()` (6 forms: a x b, b x a, p / a, a x ? = p, family pick, quick tap), 2 rows of b tiles per win, kept in S.tiles. A wrong answer shows the whole family. `rectCheck` reports (w, h, type); a tile floor of a x b calls `checkDaily`: +10 blocks (+2 per day in a row, at most 20) and a chest, once a day. The floor stays.
- Dec 21: bunnies, foxes and llamas (ANIMALS 7 to 9) visit once 2, 4 and 6 table trophies are lit (`kindsUnlocked`, builder `kinds`). A perfect quest makes a rainbow day (S.rainbow): a rainbow in the sky and unicorns 4 times as likely (`unicornBoost`).
