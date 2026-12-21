#!/bin/sh
# Node checks for the block worlds, no browser needed. Usage: sh dev/node/run.sh   (from the repo root)
# test.mjs runs dev/src with a stand-in for three.js; real.mjs runs the built builder.js with a stand-in WebGL context.
set -e
T=$(mktemp -d)
cp dev/node/three-stub.mjs dev/node/dom.mjs dev/node/test.mjs dev/src/blocks.js "$T/"
mv "$T/blocks.js" "$T/blocks.mjs"
sed "s#from 'three/examples/jsm/controls/OrbitControls.js'#from './three-stub.mjs'#; s#from 'three'#from './three-stub.mjs'#; s#from './blocks.js'#from './blocks.mjs'#" dev/src/builder.js > "$T/builder.mjs"
for s in 1 2 3 4 5; do SEED=$s node "$T/test.mjs" | grep -v '^PASS' || true; done
mkdir "$T/real" && cp builder.js blocks.js dev/node/real.mjs "$T/real/" && echo '{"type":"module"}' > "$T/real/package.json"
node "$T/real/real.mjs"
