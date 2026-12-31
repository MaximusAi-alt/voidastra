// VOID · orthographic projection of the credited day, cloud and city maps.
// The path is an accelerated illustration. It has no live time or location feed.
(()=>{
'use strict';
if(typeof IntersectionObserver!=='function')return;
const id=s=>document.getElementById(s),top=id('top'),canvas=id('ap-earth'),area=id('ap-drag'),motion=id('ap-motion'),turn=id('ap-turn'),guide=id('ap-guide'),step=id('ap-step');
const night=id('ap-night');let shade=0,target=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const quiet=()=>reduce.matches||navigator.connection?.saveData||/^(slow-)?2g$/.test(navigator.connection?.effectiveType);
const hero=()=>!['#dark-star','#first-light'].includes(location.hash);
const shown=()=>visible&&hero()&&!document.hidden&&!document.querySelector('dialog[open]');
let gl,program,params,requested=false,loaded=false,failed=false,visible=false,auto=true,paused=false,frame=0,prev=0,elapsed=0,lon=0,goal=0,drift=0,drag=null,dirty=true,sized=false;
const vertex=`#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}`;
const fragment=`#version 300 es
precision highp float;
uniform sampler2D day,night;
uniform vec2 res;
uniform float t,spin,eclipse;
out vec4 pixel;
float sat(float x){return clamp(x,0.,1.);}
void main(){
 vec2 uv=gl_FragCoord.xy/res;uv.y=1.-uv.y;
 bool tall=res.y>=res.x;
 float aspect=res.x/res.y;
 float base=tall?.5625:1.7777778;
 vec2 fit=vec2(min(1.,aspect/base),min(1.,base/aspect));
 vec2 pos=uv*fit+(1.-fit)*vec2(.5,tall?.29:.25);
 float move=smoothstep(0.,1.,t);
 float r=mix(tall?.525:.93,tall?.47:.817,move);
 vec2 center=vec2(tall?.39:.46,r+.245);
 center+=vec2(tall?.105:.082,.015)*move;
 vec2 xy=(pos-center)*vec2(base,-1.);
 vec2 q=xy/r;float d=length(q),h=(d-1.)*r;
 float rise=sin(3.14159*move);
 vec2 lightDir=normalize(vec2(mix(tall?.133:.248,tall?-.068:-.254,move),1.));
 vec2 ray=xy-lightDir*(r+.003+.021*rise);
 float sd=length(ray);
 float twilight=1.-eclipse;float dayArc=exp(-sd*3.8)*twilight;
 vec3 col=vec3(.002,.005,.014);
 if(d<1.){
  float z=sqrt(max(0.,1.-d*d));
  vec3 n=vec3(q,z);
  float tilt=(tall?-.29:-.18)+.28*move;
  vec2 p=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*q;
  float lat=radians(-14.+7.*move);
  float u=atan(p.x,z*cos(lat)-p.y*sin(lat))+radians(19.)+spin;
  float v=asin(clamp(p.y*cos(lat)+z*sin(lat),-1.,1.));
  vec2 st=vec2(.5+u/6.2831853,.5-v/3.14159265);
  vec3 L=normalize(vec3(lightDir*(1.-1.31*eclipse),-.98-.22*move));
  float lit=dot(n,L);
  float sun=sat(.5*(lit+sqrt(lit*lit+.009)))*smoothstep(-.27,.13,lit),dusk=smoothstep(-.22,.09,lit);
  // Texels per pixel rise at the horizon. Keep the centre sharp and taper the limb.
  float radiusPx=r*res.y/fit.y;
  float density=float(textureSize(day,0).x)/(6.2831853*radiusPx);
  float lod=max(0.,log2(density/max(.15,sqrt(z)))-.35);
  vec3 surface=textureLod(day,st,lod).rgb;
  float sea=smoothstep(.08,.23,surface.b-surface.r)*(1.-smoothstep(.27,.63,surface.r));
  vec3 light=mix(vec3(1.,.46,.22),vec3(.99,.975,1.),smoothstep(-.06,.35,lit));
  vec3 albedo=surface*light*(1.12*pow(sun,.48)+.093*dusk);
  float shine=pow(sat(dot(n,normalize(L+vec3(0,0,1)))),78.);
  albedo+=vec3(1.,.74,.43)*shine*sea*.51;
  float lamps=textureLod(night,st,lod).r;
  vec3 city=vec3(1.,.63,.27)*lamps*2.35*(1.-smoothstep(-.2,.07,lit));
  vec3 shade=vec3(.006,.015,.043)+surface*vec3(.052,.084,.15);
  vec3 haze=vec3(.048,.37,1.)*pow(sat(1.-z),2.58)*(.125+dusk*.98);
  col=albedo+city+shade*(1.-.75*dusk)+haze;
  col+=eclipse*(shade*vec3(.1,.65,1.15)+city*.48);
 }
 col+=mix(1.,.32,eclipse)*vec3(.055,.32,.94)*exp(-abs(h)*166.)*(.78+dayArc*.52)+vec3(.018,.112,.38)*exp(-abs(h)*38.);
 // Cool limb and warm forward glow around the illustrated sunrise.
 float air=exp(-max(0.,h)*33.)*smoothstep(-.035,.008,h);
 col+=vec3(.05,.23,.51)*air*(.28+dayArc*.86);
 vec3 unlit=col;
 col+=vec3(1.,.39,.12)*exp(-sd*11.)*(.48+.23*rise)+vec3(1.,.72,.39)*exp(-sd*50.)*1.55;
 col+=vec3(1.,.82,.68)*exp(-abs(dot(ray,lightDir))*395.-sd*8.)*.62;
 col+=vec3(1.,.65,.34)*exp(-abs(ray.y)*630.-sd*4.)*(.5+.26*rise);
 col+=vec3(1.,.95,.83)*(1.-smoothstep(.006,.009,sd))*2.;
 col+=vec3(.4,.63,1.)*exp(-abs(ray.x)*290.-sd*43.)*.3;
 float streak=exp(-abs(ray.y)*640.-sd*3.4);
 col+=vec3(.98,.53,.21)*streak*.34+vec3(1.,.36,.08)*exp(-sd*18.)*.16;
 col=mix(unlit,col,twilight*twilight*twilight);
 // Keep the film and flight controls readable over the unlit side.
 col*=1.-smoothstep(.37,.79,uv.y)*.7;
 pixel=vec4(col,1.);
}`;
function setup(){
 gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)throw Error('Static cover');
 program=gl.createProgram();
 for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Shader');
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Link');
 gl.useProgram(program);params=['res','t','spin','eclipse'].map(k=>gl.getUniformLocation(program,k));
}
async function texture(name,i){
 const img=new Image();img.fetchPriority='low';img.src='aperture/'+name+'.webp';await img.decode();
 if(failed)return;
 gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.uniform1i(gl.getUniformLocation(program,name),i);
 if(gl.getError()!==gl.NO_ERROR)throw Error('Static cover');
}
function fallback(){
 failed=true;loaded=false;cancelAnimationFrame(frame);frame=0;
 motion.hidden=step.hidden=area.hidden=true;canvas.classList.remove('lit');
 document.querySelector('.ev-image').setAttribute('aria-label','Illustrated Earth at sunrise above the Mediterranean');
}
function signal(){
 const loading=requested&&!loaded&&!failed,active=!paused&&loaded;
 top.classList.toggle('ap-still',paused);
 turn.classList.toggle('active',active);
 turn.classList.toggle('ap-invite',!loaded);
 turn.setAttribute('aria-busy',String(loading));
 turn.setAttribute('aria-disabled',String(loading));
 const label=loading?'Loading Earth':!loaded?'Orbit Earth':active?'Pause Earth rotation':'Play Earth rotation';
 turn.title=label;turn.setAttribute('aria-label',label);
 if(!loaded)guide.textContent=label;
 guide.hidden=loaded;
 night.hidden=!loaded;
}
function size(){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const ratio=Math.min(devicePixelRatio||1,Math.sqrt(3300000/(w*h)),4096/Math.max(w,h));
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 gl.viewport(0,0,canvas.width,canvas.height);
 gl.uniform2f(params[0],canvas.width,canvas.height);sized=true;dirty=true;
}
function draw(t){
 frame=0;
 if(!loaded||!shown()){prev=0;return}
 if(!sized)size();
 if(!sized)return;
 if(!paused&&prev&&t-prev<31&&!dirty){frame=requestAnimationFrame(draw);return}
 const dt=prev?Math.min(.066,(t-prev)/1000):0;prev=t;
 if(!paused){
  elapsed+=dt;
  drift+=dt*(.018+.048*Math.exp(-elapsed*.35));
  if(auto&&elapsed>=12){paused=true;signal()}
  dirty=true;
 }
 if(goal!==lon){
  lon=reduce.matches||Math.abs(goal-lon)<.00025?goal:lon+(goal-lon)*(1-Math.exp(-Math.max(.01,dt)*14));
  dirty=true;
 }
 if(shade!==target){
  const dir=Math.sign(target-shade);
  shade=reduce.matches?target:shade+dir*Math.min(Math.abs(target-shade),Math.max(.01,dt)/1.28);
  dirty=true;
 }
 if(dirty){
  gl.uniform1f(params[3],shade*shade*(3-2*shade));
  gl.uniform1f(params[1],Math.min(1,elapsed/12));
  gl.uniform1f(params[2],lon+drift);
  gl.drawArrays(gl.TRIANGLES,0,3);dirty=false;canvas.classList.add('lit');
 }
 if(!paused||goal!==lon||shade!==target)frame=requestAnimationFrame(draw);else prev=0;
}
function sync(){
 if(failed)return;
 if(!shown()){cancelAnimationFrame(frame);frame=0;prev=0;return}
 if(!requested){
  if(location.protocol==='file:')return;
  if(quiet()){motion.hidden=false;signal();return}
  start();return;
 }
 if(!loaded||frame)return;
 frame=requestAnimationFrame(draw);
}
async function start(){
 if(requested||failed)return;
 requested=true;
 try{
  setup();
  await Promise.all([texture('day',0),texture('night',1)]);
  if(failed)return;
  loaded=true;motion.hidden=area.hidden=step.hidden=false;signal();sync();
 }catch{fallback()}
}
function stop(){paused=true;auto=false;signal()}
turn.onclick=()=>{
 if(requested&&!loaded)return;
 if(!requested){paused=false;auto=false;start();signal();return}
 auto=false;paused=!paused;signal();sync();
};
night.onclick=()=>{
  target=1-target;stop();
  night.classList.toggle('night',!!target);
  night.querySelector('span').textContent=target?'Dawn':'Night';
  night.setAttribute('aria-label',target?'Dawn · return to sunlight':'Night · show city lights');

  night.title=target?'Return to dawn':'Show Earth at night';
  document.querySelector('.ev-image').setAttribute('aria-label',target?'Illustrated Earth at night with illuminated cities':'Illustrated Earth at sunrise');
  sync();
 };
 function stepBy(amount){stop();goal+=amount;sync()}
id('ap-left').onclick=()=>stepBy(-Math.PI/6);
id('ap-right').onclick=()=>stepBy(Math.PI/6);
area.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 drag={x:e.clientX,y:e.clientY,angle:goal,key:e.pointerId,started:false};
});
area.addEventListener('pointerleave',e=>{if(drag&&!drag.started)drag=null});
area.addEventListener('pointermove',e=>{
 if(!drag||drag.key!==e.pointerId)return;
 if(e.pointerType==='mouse'&&!e.buttons){drag=null;return}
 const dx=e.clientX-drag.x;
 if(!drag.started){
  if(Math.abs(dx)<6)return;
  if(Math.abs(dx)<Math.abs(e.clientY-drag.y)){drag=null;return}
  drag.started=true;area.setPointerCapture(e.pointerId);stop();
 }
 goal=drag.angle-dx/area.clientWidth*Math.PI;sync();
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(ev,()=>{drag=null});
canvas.addEventListener('webglcontextlost',fallback);
reduce.addEventListener('change',()=>{if(reduce.matches&&requested)stop();sync()});
// A returning visitor may already have a saved story in the first screen.
new ResizeObserver(()=>{sized=false;sync()}).observe(canvas);
for(const modal of document.querySelectorAll('dialog'))new MutationObserver(sync).observe(modal,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',sync);
for(const e of ['hashchange','pageshow'])addEventListener(e,sync);
addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;prev=0});
function watch(){
 // An edge touching the viewport has no visible pixels. Avoid starting the
 // Earth renderer and its texture downloads on the adjoining light study.
 new IntersectionObserver(rows=>{
  visible=rows[rows.length-1].intersectionRatio>=.01;
  sync();
 },{threshold:.01}).observe(top);
}
if(document.readyState==='complete')watch();else addEventListener('load',watch,{once:true});
})();
