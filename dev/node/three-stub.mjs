export class Vector3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}clone(){return new Vector3(this.x,this.y,this.z)}copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}
 add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this}sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this}
 clamp(a,b){this.x=Math.max(a.x,Math.min(b.x,this.x));this.y=Math.max(a.y,Math.min(b.y,this.y));this.z=Math.max(a.z,Math.min(b.z,this.z));return this}
 equals(v){return v.x===this.x&&v.y===this.y&&v.z===this.z}distanceTo(v){return Math.hypot(v.x-this.x,v.y-this.y,v.z-this.z)}
 setScalar(s){this.x=this.y=this.z=s;return this}normalize(){const l=Math.hypot(this.x,this.y,this.z)||1;this.x/=l;this.y/=l;this.z/=l;return this}
 project(cam){// simple look-at projection from cam.position toward cam.target(0,0,0)
  const t=cam._t||new Vector3(),f=t.clone().sub(cam.position).normalize(),up=new Vector3(0,1,0);
  const r=new Vector3(f.y*up.z-f.z*up.y,f.z*up.x-f.x*up.z,f.x*up.y-f.y*up.x).normalize(),u=new Vector3(r.y*f.z-r.z*f.y,r.z*f.x-r.x*f.z,r.x*f.y-r.y*f.x);
  const d=this.clone().sub(cam.position),z=d.x*f.x+d.y*f.y+d.z*f.z,k=1/Math.tan(cam.fov/2*Math.PI/180);
  this.x=(d.x*r.x+d.y*r.y+d.z*r.z)*k/z/cam.aspect;this.y=(d.x*u.x+d.y*u.y+d.z*u.z)*k/z;this.z=z>0&&!globalThis.__noPick?.5:2;return this}}
class Obj{constructor(){this.position=new Vector3();this.rotation={x:0,y:0,z:0};this.scale=new Vector3(1,1,1);this.quaternion={copy(){}};this.children=[];this.parent=null;this.visible=true}
 add(...o){o.forEach(c=>{c.parent=this;this.children.push(c)});return this}removeFromParent(){if(this.parent){this.parent.children=this.parent.children.filter(c=>c!==this);this.parent=null}return this}}
export class Scene extends Obj{constructor(){super();globalThis.__scene=this}}
export class Mesh extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}}
export class LineSegments extends Mesh{}
export class PerspectiveCamera extends Obj{constructor(fov,aspect){super();this.fov=fov;this.aspect=aspect}updateProjectionMatrix(){}}
export class BufferGeometry{constructor(){this.attributes={};this.index=null}setAttribute(n,a){this.attributes[n]=a}setIndex(i){this.index=i}computeBoundingSphere(){}dispose(){}}
export class BufferAttribute{constructor(a,n){this.array=a;this.itemSize=n;this.count=a.length/n}}
export class MeshBasicMaterial{constructor(o){this.color={r:1,g:1,b:1,setRGB(r,g,b){this.r=r;this.g=g;this.b=b}};const c=this.color;Object.assign(this,o||{});if(typeof this.color!=='object')this.color=c}dispose(){}}
export class LineBasicMaterial extends MeshBasicMaterial{}
export class CanvasTexture{constructor(c){this.image=c}dispose(){}}
export class EdgesGeometry extends BufferGeometry{}export class BoxGeometry extends BufferGeometry{}
export class Box3{constructor(a,b){this.min=a;this.max=b}}
export class Vector2{set(x,y){this.x=x;this.y=y;return this}}
export class Raycaster{constructor(){this.ray={origin:new Vector3(),direction:new Vector3()}}setFromCamera(ndc,cam){globalThis.__ray(this.ray,ndc,cam)}}
export class WebGLRenderer{constructor(){this.domElement=globalThis.document.createElement('canvas');this.renders=0}setPixelRatio(){}setSize(){}render(){this.renders++}dispose(){}forceContextLoss(){}}
export const NearestFilter=1,SRGBColorSpace='srgb',DoubleSide=2;
export class OrbitControls{constructor(cam){this.target=new Vector3();cam._t=this.target;this.touches={}}update(){}addEventListener(){}dispose(){}}
