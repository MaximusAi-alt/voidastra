'use strict';
// Each sightline intersects a sphere and, where present, a ring plane in camera space.
// Distances and axes are an art-directed model, not an ephemeris.
window.createWorlds=function(canvas,records,invalidate) {
 const tones=['#a49486','#f0c386','#4593df','#ba5837','#d6aa7a','#ffdc9f','#93d8dd','#648cce'];
 const atmosphere=[.025,.38,.7,.21,.19,.19,.44,.54];
 const front=[.435,.54,.551,.298,.405,.49,.32,.47];
 let gl=null,program,position,uniform={},buffer;
 for(const v of records.slice(8)){
   tones.push(v.tone);atmosphere.push(v.id==='titan'?.63:v.id==='triton'?.08:.012);front.push(v.id==='mimas'?.285:.5);
 }
 const cache=new Map(),tourFiles=new Map();
 const path=i=>i===2?'horizon/terra.webp':(i<8?'planets/':'moons/')+records[i].id+'.webp?v=meridian';
 // Hold only compressed images while the tour runs. Keep decoded textures bounded by keep().
 function prepareTour(stops){
   if(!/^https?:$/.test(location.protocol)||navigator.connection?.saveData)return;
   stops.slice(0,3).forEach(i=>{
     if(cache.has(i)||tourFiles.has(i))return;
     const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),5000);
     const file=fetch(path(i),{signal:ctrl.signal}).then(r=>r.ok?r.blob():null)
       .catch(()=>null).then(blob=>{
         clearTimeout(timer);
         if(!blob)tourFiles.delete(i);
         return blob;
       });
     tourFiles.set(i,file);
   });
 }
 const vert='attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}';
 const frag=`
 precision highp float;
 uniform sampler2D albedo;
 uniform vec2 screen;
 uniform vec3 body,sun,pole,zero,tone;
 uniform float focus,air,ring,tex,fade,shortAxis;
 // Flatten the two small Martian moons in object space, also transforming
 // their normals so the light rolls across the correct limb.
 vec3 warp(vec3 v){return v+pole*(shortAxis-1.)*dot(pole,v);}
 float band(float r) {
   if(r<1.19||r>2.33)return 0.;
   if(ring>1.5) return .65*(1.-smoothstep(.002,.014,abs(r-1.95)))+.43*(1.-smoothstep(.003,.016,abs(r-1.79)))+.27*(1.-smoothstep(.003,.013,abs(r-2.15)));
   float w=.83+.08*sin(r*193.)+.04*sin(r*671.)+.06*cos(r*1327.)+.04*cos(r*38.);
   float grain=.93+.07*sin(r*126.+sin(r*36.)*5.);
   float b=r<1.51?.27:r<1.94?1.:r<2.025?.075:r<2.29?.73:.12;
   if(abs(r-2.21)<.009||abs(r-1.41)<.018)b*=.33;
   return b*w*grain;
 }
 void main(){
   vec3 ray=normalize(vec3(gl_FragCoord.xy-screen,focus));
   vec3 localRay=warp(ray),localBody=warp(body);
   float ratio=length(localRay);
   localRay/=ratio;
   float axis=dot(localRay,localBody);
   vec3 miss=localBody-axis*localRay;
   float d=length(miss);
   float aa=clamp(length(body)/focus,.0003,.35);
   float z=axis-sqrt(max(0.,1.-d*d));
   float a=0.;vec3 rgb=vec3(0.);
   if(axis>0. && d<1.16){
     vec3 normalUV=normalize(z*localRay-localBody);
     vec3 n=normalize(warp(normalUV));
     float daylight=dot(n,sun);
     float face=max(0.,dot(n,-ray));
     vec3 east=cross(zero,pole);
     float lat=.5-asin(clamp(dot(normalUV,pole),-1.,1.))/3.14159265;
     float lon=fract(atan(dot(east,normalUV),dot(zero,normalUV))/6.2831853);
     vec3 c=mix(tone,texture2D(albedo,vec2(lon,lat)).rgb,tex);
     float diffuse=pow(max(0.,(daylight+.06)/1.06),.58);
     float eclipse=1.;
     if(ring>.5&&abs(dot(sun,pole))>.001){
       float k=-dot(n,pole)/dot(sun,pole);
       if(k>0.){
         float r=length(n+sun*k);
         float shade=band(r)*.3+.35*(band(r-.012)+band(r+.012));
         eclipse=1.-.74*shade;
       }
     }
     float glow=pow(1.-face,3.6);
     float limb=smoothstep(-.47,.5,daylight);
     vec3 aircolor=normalize(tone)*vec3(1.05,1.35,1.75);
     vec3 ink=c*(.034+.053*pow(face,.6)+1.1*diffuse*eclipse);
     ink+=glow*(air*aircolor+vec3(.07))*(.14+limb*.89);
     float cover=1.-smoothstep(1.-aa,1.+aa,d);
     float haze=air*exp(-max(d-1.,0.)*46.)*(.16+.73*limb);
     a=cover+(1.-cover)*haze;
     rgb=mix(aircolor,ink,cover/max(.001,a));
   }
   if(ring>.5 && abs(dot(ray,pole))>.0001){
     float k=dot(body,pole)/dot(ray,pole);
     vec3 p=ray*k-body;
     float r=length(p);
     if(k>0.&&(d>=1.||k<z)&&r<2.34&&r>1.17){
       float b=band(r);
       float shadow=dot(p,sun)<0.?smoothstep(.955,1.03,length(p-dot(p,sun)*sun)):1.;
       vec3 ice=ring>1.5?vec3(.68,.91,1.):mix(vec3(.65,.52,.39),vec3(1.,.91,.75),.5+.36*sin(31.*r)+.14*sin(431.*r));
       vec3 light=ice*(.16+shadow*(.53+.37*abs(dot(pole,sun))+.36*b));
       float opacity=clamp(b*1.19,0.,1.);
       float mixA=opacity+a*(1.-opacity);
       rgb=(light*opacity+rgb*a*(1.-opacity))/max(.001,mixA);a=mixA;
     }
   }
   if(a<.004)discard;
   gl_FragColor=vec4(rgb,a*fade);
 }`;
 function init(){
   const compile=(type,src)=>{
     const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
     return s;
   };
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   position=gl.getAttribLocation(program,'point');
   buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
   for(const key of ['screen','focus','body','pole','zero','sun','tone','air','ring','tex','fade','shortAxis'])uniform[key]=gl.getUniformLocation(program,key);
   gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   gl.enable(gl.SCISSOR_TEST);
   gl.clearColor(0,0,0,0);
 }
 if(location.protocol!=='file:'){
   gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:'low-power'});
   if(gl) {
     try{init()}catch(error){console.warn(error.message);const fresh=canvas.cloneNode();canvas.replaceWith(fresh);canvas=fresh;gl=null}
   }
 }
 const ctx=gl?null:canvas.getContext('2d');
 const blank=new Uint8Array([255,255,255,255]);
 function upload(item){
   const g=gl;
   if(!item.texture){
     item.texture=g.createTexture();
     g.bindTexture(g.TEXTURE_2D,item.texture);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,blank);
   }
   g.bindTexture(g.TEXTURE_2D,item.texture);
   if(item.ready&&!item.uploaded) {
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,item.image);
     g.generateMipmap(g.TEXTURE_2D);
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
     const ext=g.getExtension('EXT_texture_filter_anisotropic');
     if(ext)g.texParameterf(g.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,g.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
     item.uploaded=true;
   }
 }
 function load(i){
   if(cache.has(i))return cache.get(i);
   const image=new Image(),slot={image,ready:false,uploaded:false};
   cache.set(i,slot);
   let localURL='',retried=false;
   slot.release=()=>{
     if(localURL){URL.revokeObjectURL(localURL);localURL=''}
   };
   image.onload=()=>{
     slot.release();
     if(cache.get(i)!==slot)return;
     const limit=gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):4096;
     const res=Math.min(4096,limit);
     if(res<image.naturalWidth){
       const scaled=document.createElement('canvas');scaled.width=res;scaled.height=res/2;
       scaled.getContext('2d').drawImage(image,0,0,res,res/2);slot.image=scaled;
     }
     slot.ready=true;invalidate();
   };
   image.onerror=()=>{
     slot.release();
     if(cache.get(i)!==slot)return;
     if(!retried&&/^https?:$/.test(location.protocol)){
       retried=true;tourFiles.delete(i);image.src=path(i)+(i===2?'?':'&')+'retry=1';return;
     }
     slot.failed=true;invalidate();
   };
   const file=tourFiles.get(i);
   if(file)file.then(blob=>{
     if(cache.get(i)!==slot)return;
     if(blob)localURL=URL.createObjectURL(blob);
     image.src=localURL||path(i);
   });
   else image.src=path(i);
   return slot;
 }
 function keep(indices){
   for(const [i,slot] of cache)if(!indices.includes(i)){
     if(gl&&slot.texture)gl.deleteTexture(slot.texture);
     slot.image.onload=null;slot.image.onerror=null;slot.release();cache.delete(i);
   }
   for(const i of indices)load(i);
 }
 if(gl){
   canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
   canvas.addEventListener('webglcontextrestored',()=>{init();for(const slot of cache.values()){slot.texture=null;slot.uploaded=false}invalidate()});
 }
 function basic(o,item){
   const {x,y,r,i}=o;
   ctx.save();ctx.translate(x,y);
   const sat=i===5,ice=i===6;
   if(i===9||i===10)ctx.scale(1,i===9?.76:.82);
   function ring(half){
     ctx.save();ctx.rotate(ice?1.39:-.32);
     ctx.scale(1,ice?.34:.39);
     for(let j=0;j<96;j++){
       const size=1.22+j*.011;
       if((size>1.94&&size<2.03)||(ice&&j%22!==0))continue;
       ctx.strokeStyle=ice?'#89afbc':j%5?'#dbc6a5':'#998871';
       ctx.globalAlpha=(size<1.51?.23:.8)*o.fade;
       ctx.lineWidth=Math.max(.55,r*.011);ctx.beginPath();ctx.arc(0,0,r*size,half,half+Math.PI);ctx.stroke();
     }ctx.restore();
   }
   ctx.globalAlpha=o.fade;
   if(sat||ice)ring(Math.PI);
   ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();
   ctx.fillStyle=tones[i];ctx.fillRect(-r,-r,2*r,2*r);
   if(item?.ready){
     const img=item.image;
     const mid=front[i]+o.orbit/(2*Math.PI);
     const n=Math.min(500,Math.ceil(2*r));
     for(let j=0;j<n;j++){
       const f=2*(j+.5)/n-1,x0=(mid+Math.asin(f)/(2*Math.PI)+2)%1;
       const hh=r*(.79+.21*Math.sqrt(1-f*f));
       ctx.drawImage(img,x0*(img.width-3),0,3,img.height,2*j*r/n-r,-hh,2*r/n+1,2*hh);
     }
   }
   const k=ctx.createRadialGradient(-.5*r,-.35*r,0,-.65*r,-.43*r,r*1.56);
   k.addColorStop(0,'#fff0');k.addColorStop(.47,'#0001');k.addColorStop(.78,'#010611b8');k.addColorStop(1,'#010615f5');
   ctx.fillStyle=k;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
   if(sat||ice)ring(0);ctx.restore();
 }
 function draw(bodies,w,h,dpr,focal,cx,cy){
   const width=Math.round(w*dpr),height=Math.round(h*dpr);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   if(gl){
     gl.viewport(0,0,width,height);gl.scissor(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT);
     gl.uniform2f(uniform.screen,cx*dpr,(h-cy)*dpr);gl.uniform1f(uniform.focus,focal*dpr);
   }else{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)}
   for(const o of bodies){
     const {x,y,r,i}=o,item=cache.get(i);
     const scale=i===5||i===6?2.85:1.48;
     const pad=r*scale*(1+Math.abs(x-cx)/focal+Math.abs(y-cy)/focal);
     if(x+pad<0||x-pad>w||y+pad<0||y-pad>h||o.fade<=0)continue;
     if(!gl){basic(o,item);continue}
     upload(item||cache.values().next().value);
     const x1=Math.max(0,Math.floor((x-pad)*dpr)),y1=Math.max(0,Math.floor((h-y-pad)*dpr));
     gl.scissor(x1,y1,Math.max(1,Math.min(width,Math.ceil((x+pad)*dpr))-x1),Math.max(1,Math.min(height,Math.ceil((h-y+pad)*dpr))-y1));
     gl.uniform3fv(uniform.body,o.body);gl.uniform3fv(uniform.sun,o.sun);
     gl.uniform3fv(uniform.pole,o.pole);gl.uniform3fv(uniform.zero,o.zero);
     const c=parseInt(tones[i].slice(1),16);
     gl.uniform3f(uniform.tone,(c>>16)/255,((c>>8)&255)/255,(c&255)/255);
     gl.uniform1f(uniform.tex,item?.uploaded?1:0);gl.uniform1f(uniform.ring,i===5?1:i===6?2:0);
     gl.uniform1f(uniform.shortAxis,i===9?1.32:i===10?1.22:1);
     gl.uniform1f(uniform.air,atmosphere[i]);gl.uniform1f(uniform.fade,o.fade);
     gl.drawArrays(gl.TRIANGLES,0,3);
   }
 }
 return {draw,keep,prepareTour,front,mode:gl?'webgl':'canvas',loaded:i=>cache.get(i)?.ready,failed:i=>cache.get(i)?.failed};
};
