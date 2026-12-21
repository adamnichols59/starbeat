# Rebuilds the Starbeat part of builder.js from dev/src/builder.js without esbuild.
# It keeps the bundled three.js code as is and swaps in the builder source,
# mapping three's class names to the names they have inside the bundle.
# Usage: python3 dev/tools/splice_builder.py .   (also copies dev/src/blocks.js to blocks.js)
import sys,os,re,shutil
d=sys.argv[1]
b=open(os.path.join(d,'builder.js')).read()
start=b.index('import{HALF as ') if 'import{HALF as ' in b else b.index('import*as __SB_BLOCKS from"./blocks.js')
modv=re.search(r"const MODV='([^']+)'",open(os.path.join(d,'index.html')).read()).group(1)
end=b.index('export{',start);end=b.index('};',end)+2
MAP={'WebGLRenderer':'wa','Scene':'is','PerspectiveCamera':'Oe','BufferGeometry':'Ve','BufferAttribute':'De','Mesh':'Ke','MeshBasicMaterial':'ri','CanvasTexture':'ls','NearestFilter':'xe','SRGBColorSpace':'Fe','Raycaster':'ms','Vector2':'zt','Vector3':'N','Box3':'pn','LineSegments':'as','EdgesGeometry':'us','BoxGeometry':'Vn','LineBasicMaterial':'Di','DoubleSide':'en','OrbitControls':'Ia'}
src=open(os.path.join(d,'dev/src/builder.js')).read()
imp=re.compile(r"^import \{([^}]*)\} from '([^']*)';\n",re.M)
names=[]
for m in imp.finditer(src):names+=[(m.group(2),x.strip()) for x in m.group(1).split(',') if x.strip()]
body=imp.sub('',src).replace('export function createBuilder(','function createBuilder(')
three=[n for f,n in names if f!='./blocks.js'];blk=[n for f,n in names if f=='./blocks.js']
missing=[n for n in three if n not in MAP]
if missing:sys.exit('no bundle name for '+','.join(missing))
part='import*as __SB_BLOCKS from"./blocks.js?v='+modv+'";var __SB_createBuilder=(()=>{const '+','.join(f'{n}={MAP[n]}' for n in three)+';const {'+','.join(blk)+'}=__SB_BLOCKS;\n'+body+'\nreturn createBuilder})();export{__SB_createBuilder as createBuilder};'
open(os.path.join(d,'builder.js'),'w').write(b[:start]+part+b[end:])
shutil.copy(os.path.join(d,'dev/src/blocks.js'),os.path.join(d,'blocks.js'))
print('spliced',len(part),'chars')
