/* The live golf island on the homepage. Built into js/public/world.js by "npm run build:site". */
import * as T from 'three';

export function mount(host,{still=false,fallback=()=>{}}={}){
const small=matchMedia('(max-width:820px)').matches;
const R=new T.WebGLRenderer({antialias:!small||devicePixelRatio<2,alpha:true,powerPreference:'low-power'});let ratio=Math.min(devicePixelRatio,small?1.5:1.75);R.setPixelRatio(ratio);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,200),world=new T.Group();scene.add(world);
const hemi=new T.HemisphereLight(0xffffff,0x333333,1),sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?1024:2048);sun.shadow.normalBias=.05;Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:60});scene.add(hemi,sun,sun.target);
let seed=7,frozen=false;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.9,flatShading:true,...o});
const mesh=(g,m,x=0,y=0,z=0,p=world,sh=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=sh;p.add(o);return o};
const tris=(pos,cols)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(cols)g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g};
const rim=a=>5.6*(1+.13*Math.sin(2*a+.6)+.07*Math.sin(5*a)+.04*Math.sin(9*a+2));
const hole=new T.Vector2(2.7,1.5),tee=new T.Vector2(-3.1,2.6),pond=new T.Vector2(-.9,.1);
const path=t=>new T.Vector2(tee.x+(hole.x-tee.x)*t,tee.y+(hole.y-tee.y)*t+Math.sin(t*Math.PI)*.95);
const pd=(x,z)=>{let m=9;for(let i=0;i<=16;i++){const p=path(i/16);m=Math.min(m,Math.hypot(x-p.x,z-p.y))}return m};
const H=(x,z)=>{let y=.28*Math.sin(x*.9+1)*Math.cos(z*.8)+Math.max(0,-z-1)*.32;const k=Math.min(1,Math.max(0,(pd(x,z)-.5)/1.4));y=y*k+.12*(1-k);const p=Math.hypot((x-pond.x)/1.5,(z-pond.y)/.95);if(p<1.35)y=Math.min(y,-.32+Math.max(0,p-1)*1.4);return y};
const dark=[],col=new T.Color();
function island(par,full,cTop,cRock){const pos=[],c=[],N=72,M=22,j=(r,s)=>full?((Math.sin(r*91.7+s*47.3)*4375.5)%1)*.09:0;
 const P=(r,s)=>{s=(s+N)%N;const a=s/N*Math.PI*2,q=rim(a)*r/M,w=r&&r<M?1:0,x=Math.cos(a)*q+j(r,s)*w,z=Math.sin(a)*q+j(s,r)*w;return[x,full?H(x,z):.25*Math.sin(x*1.3)+Math.max(0,-z)*.15,z]};
 const face=(a,b,d)=>{pos.push(...a,...b,...d);const x=(a[0]+b[0]+d[0])/3,z=(a[2]+b[2]+d[2])/3;let k=cTop;if(full){const p=pd(x,z),e=Math.hypot(x-hole.x,z-hole.y);k=e<1.05?0x8fe05a:p<.62?0x6fce4b:Math.hypot((x-1)/.75,(z-.95)/.45)<1||Math.hypot((x-3.9)/.6,(z-.35)/.5)<1?0xf2d79a:0x3fa045}col.set(k);const v=.93+.14*Math.abs(Math.sin(x*37+z*71));for(let i=0;i<3;i++)c.push(col.r*v,col.g*v,col.b*v)};
 for(let r=0;r<M;r++)for(let s=0;s<N;s++){const a=P(r,s),b=P(r+1,s),d=P(r+1,s+1),e=P(r,s+1);face(a,d,b);if(r)face(a,e,d)}
 mesh(tris(pos,c),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.95}),0,0,0,par);
 const rp=[],K=9,Q=(k,s)=>{s=(s+N)%N;if(k===0){return P(M,s)}const a=s/N*Math.PI*2,sg=Math.floor(s/3),n=Math.abs(Math.sin(sg*12.9+k*7.1)),q=rim(a)*Math.pow(1-k/K,.75)*(.86+.22*n);return[Math.cos(a)*q,-.3-k*.47-n*.42-(k>5?(k-5)*.35:0),Math.sin(a)*q]};
 const rc=[];for(let k=0;k<K;k++)for(let s=0;s<N;s++){const a=Q(k,s),b=Q(k+1,s),d=Q(k+1,s+1),e=Q(k,s+1);rp.push(...a,...d,...b,...a,...e,...d);col.set(k===0?(full?0x7a5a3c:cRock):cRock);const v=.8+.35*Math.abs(Math.sin(s*3.3+k));for(let i=0;i<6;i++)rc.push(col.r*v,col.g*v,col.b*v)}
 mesh(tris(rp,rc),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1,side:T.DoubleSide}),0,0,0,par)}
island(world,true,0,0x8a6a63);
// trees
const cone=new T.ConeGeometry(.42,.8,7),trunk=new T.CylinderGeometry(.07,.1,.4,6),leaf=[mat(0x1f7a42),mat(0x2b8f4a),mat(0x176538)],bark=mat(0x6b4226);
function tree(x,y,z,s,p=world){const g=new T.Group();mesh(trunk,bark,0,.2,0,g);for(let i=0;i<3;i++){const m=mesh(cone,leaf[(i+(s*10|0))%3],0,.65+i*.42,0,g);m.scale.setScalar(1-i*.22);m.rotation.y=i}g.position.set(x,y-.03,z);g.scale.setScalar(s);g.rotation.y=x*9;p.add(g)}
const cab=new T.Vector2(1.9,-1.9);let made=0;for(let i=0;i<900&&made<46;i++){const a=rnd()*6.283,q=rim(a)*Math.sqrt(rnd())*.93,x=Math.cos(a)*q,z=Math.sin(a)*q;if(pd(x,z)<1||Math.hypot(x-hole.x,z-hole.y)<1.5||Math.hypot((x-pond.x)/1.9,(z-pond.y)/1.35)<1||Math.hypot(x-cab.x,z-cab.y)<1.15||(z>.7&&rnd()<.88))continue;tree(x,H(x,z),z,.65+rnd()*.65);made++}
// mountains
[[-2.2,-3,1.7,3.6],[-.4,-3.7,1.5,2.9],[-3.6,-1.9,1.15,2.3]].forEach(([x,z,r,h],i)=>{const g=new T.ConeGeometry(r,h,7,3),p=g.attributes.position;for(let k=0;k<p.count;k++){const n=Math.sin(p.getX(k)*7+p.getY(k)*5+p.getZ(k)*9+i)*.11;if(p.getY(k)<h/2-.01){p.setX(k,p.getX(k)*(1+n));p.setZ(k,p.getZ(k)*(1+n))}}const ng=g.toNonIndexed(),q=ng.attributes.position,c=[];for(let k=0;k<q.count;k+=3){const y=(q.getY(k)+q.getY(k+1)+q.getY(k+2))/3;col.set(y>h*.16?0xffffff:0x8d8296);for(let m=0;m<3;m++)c.push(col.r,col.g,col.b)}ng.setAttribute('color',new T.Float32BufferAttribute(c,3));ng.computeVertexNormals();mesh(ng,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9}),x,H(x,z)+h/2-.25,z)});
// pond, waterfall
const water=mat(0x37b6e8,{roughness:.15,metalness:.1,emissive:0x0b4a6b,emissiveIntensity:.35});const pw=mesh(new T.CircleGeometry(1,28),water,pond.x,-.2,pond.y,world,false);pw.receiveShadow=true;pw.rotation.x=-Math.PI/2;pw.scale.set(1.62,1.03,1);
// cabin
{const g=new T.Group(),y=H(cab.x,cab.y);mesh(new T.BoxGeometry(1.15,.7,.85),mat(0xa8683a),0,.35,0,g);const s=new T.Shape([new T.Vector2(-.75,0),new T.Vector2(.75,0),new T.Vector2(0,.62)]);mesh(new T.ExtrudeGeometry(s,{depth:1.1,bevelEnabled:false}),mat(0xc22a1c),0,.68,-.55,g);const w=mat(0xffd77a,{emissive:0xffb63d,emissiveIntensity:1.6});mesh(new T.BoxGeometry(.24,.24,.04),w,-.28,.4,.43,g,false);mesh(new T.BoxGeometry(.24,.46,.04),mat(0x5b3218),.24,.25,.43,g,false);g.position.set(cab.x,y-.04,cab.y);g.rotation.y=.35;world.add(g)}
// flag and hole
const hy=H(hole.x,hole.y);const hc=mesh(new T.CircleGeometry(.17,20),new T.MeshBasicMaterial({color:0x0b1a0d}),hole.x,hy+.035,hole.y,world,false);hc.rotation.x=-Math.PI/2;mesh(new T.CylinderGeometry(.03,.03,2.2,8),mat(0xffffff),hole.x,hy+1.1,hole.y);
const fg=new T.PlaneGeometry(1.05,.62,10,4);fg.translate(.525,0,0);const f0=fg.attributes.position.array.slice();const flag=mesh(fg,new T.MeshStandardMaterial({color:0xff3326,side:T.DoubleSide,roughness:.7,emissive:0xb30000,emissiveIntensity:.35}),hole.x+.03,hy+1.86,hole.y);
const ball=mesh(new T.IcosahedronGeometry(.15,2),new T.MeshStandardMaterial({color:0xffffff,roughness:.4,emissive:0xffffff,emissiveIntensity:.12}));
// confetti when the ball drops
const CN=70,vel=[],cc=[],cg=new T.BufferGeometry();for(let i=0;i<CN;i++){const a=rnd()*6.283,r=.4+rnd()*1.3;vel.push([Math.cos(a)*r,3.2+rnd()*2.4,Math.sin(a)*r]);col.set([0xffffff,0xff4136,0xffd77a,0x8fe05a][i%4]);cc.push(col.r,col.g,col.b)}cg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(CN*3),3));cg.setAttribute('color',new T.Float32BufferAttribute(cc,3));const conf=new T.Points(cg,new T.PointsMaterial({size:.17,vertexColors:true,transparent:true,fog:false}));conf.visible=false;conf.frustumCulled=false;world.add(conf);
// smaller worlds behind
const far=[[-5.6,-11.5,-9,.42,0x7b4a86,0x4b3350],[14,5.4,-24,.62,0xc97a3a,0x57413c],[-6.5,7.5,-34,.6,0x4d7d9c,0x394a5c]].map(([x,y,z,s,a,b],i)=>{const g=new T.Group();island(g,false,a,b);for(let k=0;k<4;k++){const m=mesh(i===1?new T.BoxGeometry(1.1,2+k*.8,1.1):new T.ConeGeometry(1+k*.2,2.4+k*.7,5),mat(a),-2.4+k*1.6,1.1+k*.3,(k%2)*1.6-1.6,g);m.rotation.y=k}g.position.set(x,y,z);g.scale.setScalar(s);g.userData.y=y;scene.add(g);return g});
// clouds
const puff=new T.IcosahedronGeometry(1,1),cm=mat(0xffffff,{transparent:true,opacity:.95}),clouds=[];for(let i=0;i<9;i++){const g=new T.Group();for(let k=0;k<4;k++){const m=mesh(puff,cm,(k-1.5)*.95,Math.sin(k*2)*.2,0,g,false);m.scale.set(1,.62,.8).multiplyScalar(.75+.35*Math.sin(k*1.9+.6))}g.position.set(-22+i*5.4,i%2?-7.5-rnd()*3:1+rnd()*4,i%2?-3-rnd()*9:-15-rnd()*10);g.scale.setScalar(.55+rnd()*.7);scene.add(g);clouds.push(g)}
const disc=mesh(new T.CircleGeometry(8.5,64),new T.MeshBasicMaterial({color:0xff6a3d,fog:false,toneMapped:false}),0,2,-48,scene,false);
const pg=new T.BufferGeometry(),pp=[];for(let i=0;i<130;i++)pp.push((rnd()-.5)*34,(rnd()-.5)*20,-12+rnd()*22);pg.setAttribute('position',new T.Float32BufferAttribute(pp,3));const dust=new T.Points(pg,new T.PointsMaterial({color:0xffb08a,size:.075,transparent:true,opacity:.8}));scene.add(dust);
const look={fog:0x8c1a1a,near:22,far:62,sky:0xff9a86,ground:0x3a0f1c,hi:1.5,sun:0xffc09a,si:3.6,pos:[-9,9,7],disc:0xff5a36,cloud:0xff8f78,dust:0xffb08a,ex:1.05};
function theme(){const t=look;scene.fog=new T.Fog(t.fog,t.near,t.far);hemi.color.set(t.sky);hemi.groundColor.set(t.ground);hemi.intensity=t.hi;sun.color.set(t.sun);sun.intensity=t.si;sun.userData=t.pos;disc.material.color.set(t.disc);cm.color.set(t.cloud);dust.material.color.set(t.dust);R.toneMappingExposure=t.ex;place()}
let wide=true,ox=0;function place(){const p=sun.userData;if(p.length){sun.position.set(world.position.x+p[0],world.position.y+p[1],world.position.z+p[2]);sun.target.position.copy(world.position)}}
function size(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;wide=cam.aspect>1.05;cam.fov=wide?30:38;cam.updateProjectionMatrix();const s=wide?.88:Math.min(.92,cam.aspect*1.45);world.scale.setScalar(s);world.position.set(wide?Math.min(5.3,cam.aspect*3.15):0,wide?-.2:3.3,0);far[0].visible=wide;disc.position.set(wide?12:3,wide?-8:-2,-48);place();if(still||frozen)draw(still?3:t)}
let mx=0,my=0,sx=0,sy=0;addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;my=e.clientY/innerHeight-.5},{passive:true});
function draw(t){sx+=(mx-sx)*.05;sy+=(my-sy)*.05;const sc=Math.min(1,scrollY/innerHeight);cam.position.set(sx*3.2,11-sy*2.4+sc*2,22.6-sc*5);cam.lookAt(sx*.6,wide?.3:.2,0);world.rotation.y=-.12+Math.sin(t*.16)*.13;const up=still?1:1-Math.pow(1-Math.min(1,t/1.7),4),base=(wide?-.2:3.3)+Math.sin(t*.7)*.12;world.position.y=base-(1-up)*13;world.rotation.y-=(1-up)*1.5;
 far.forEach((g,i)=>{g.position.y=g.userData.y+Math.sin(t*.5+i*2)*.35;g.rotation.y=t*.04+i});clouds.forEach((c,i)=>{if(!still)c.position.x+=.0035+(i%3)*.002;if(c.position.x>26)c.position.x=-26});dust.rotation.y=t*.015;dust.position.y=Math.sin(t*.2)*.6;
 const a=fg.attributes.position;for(let i=0;i<a.count;i++){const x=f0[i*3];a.setZ(i,Math.sin(x*5-t*6)*.13*x);a.setY(i,f0[i*3+1]*(1-x*.25)+Math.sin(x*4-t*5)*.03*x)}a.needsUpdate=true;fg.computeVertexNormals();
 const u=still?t:shot(t);let k,b=0;if(u<1.2)k=0;else if(u<5.2){const v=(u-1.2)/4;k=1-Math.pow(1-v,2.1);b=v<.42?Math.sin(v/.42*Math.PI)*1.7:v<.62?Math.sin((v-.42)/.2*Math.PI)*.45:0}else k=1;const p=path(k),drop=u>5.2?Math.min(1,(u-5.2)*5):0;ball.position.set(p.x,H(p.x,p.y)+.17+b-drop*.42,p.y);ball.visible=u<5.7;ball.rotation.x=k*22;party(t);R.render(scene,cam)}
let on=true,t=0,from=.9,cheer=-9;
function shot(t){let u=t-from;if(u>=8){from=t;u=0}if(u>5.35&&cheer<from)burst(t);return Math.max(0,u)}
function burst(t){cheer=t;const p=conf.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,hole.x,hy+.2,hole.y);p.needsUpdate=true}
function party(t){const a=t-cheer;conf.visible=a<2.2;if(!conf.visible)return;const p=conf.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=vel[i],e=Math.min(a,2.2);p.setXYZ(i,hole.x+v[0]*e*(1-e*.16),hy+.2+v[1]*e-2.7*e*e,hole.y+v[2]*e*(1-e*.16))}p.needsUpdate=true;conf.material.opacity=Math.min(1,(2.2-a)*1.4)}
const seen=new IntersectionObserver(e=>{on=e[0].isIntersecting}),fit=new ResizeObserver(size);
theme();size();draw(still?3:0);R.domElement.setAttribute('aria-hidden','true');host.replaceChildren(R.domElement);seen.observe(host);fit.observe(host);
R.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();frozen=true;seen.disconnect();fit.disconnect();host.replaceChildren();fallback()});
if(still)return;
// a tap on the island plays a new shot
host.addEventListener('click',()=>{if(t-from>.4)from=t});
// slow phones: first fewer pixels, then no shadows, then a still picture
let last=0,slow=0,n=0,level=0;
const loop=now=>{if(frozen)return;requestAnimationFrame(loop);const ms=Math.min(400,now-last);last=now;if(!on||document.hidden)return;t+=Math.min(.25,ms/1000);draw(t);
 slow+=ms;if(++n===24){const avg=slow/n;n=slow=0;if(t>2&&avg>(level<2?38:75)){level++;if(level===1){R.setPixelRatio(Math.min(1,ratio));size()}else if(level===2){sun.castShadow=false}else{frozen=true}}}};
requestAnimationFrame(loop);
}
