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
 uniform float focus,air,ring,tex,fade,shortAxis,fillLight;
 // Flatten the two small Martian moons in object space, also transforming
 // their normals so the light rolls across the correct limb.
 vec3 warp(vec3 v){return v+pole*(shortAxis-1.)*dot(pole,v);}
 float detail;
 // Filter in ring-plane units. The area under the original symmetric smoothstep
 // is inner + outer. Lower its peak as the footprint widens to conserve that area.
 float strand(float delta,float inner,float outer,float pixel){
   float area=inner+outer;
   float span=sqrt(area*area+pixel*pixel);
   return (area/span)*(1.-smoothstep(inner,span-inner,abs(delta)));
 }
 float band(float r,float pixel) {
   if(r<1.19||r>2.33)return 0.;
   if(ring>1.5) return .65*strand(r-1.95,.002,.014,pixel)+.43*strand(r-1.79,.003,.016,pixel)+.27*strand(r-2.15,.003,.013,pixel);
   float w=.83+.08*sin(r*193.)*(1.-smoothstep(.009,.022,pixel))+.04*cos(r*38.);
   float fine=detail*(1.-smoothstep(.001,.004,pixel));
   if(fine>.001)w+=fine*(.04*sin(r*671.)+.06*cos(r*1327.));
   float grain=.93+.07*sin(r*126.+sin(r*36.)*5.)*(1.-smoothstep(.008,.025,pixel));
   float h=max(.00001,pixel*.62);
   float b=.27+.73*smoothstep(1.51-h,1.51+h,r)-.925*smoothstep(1.94-h,1.94+h,r)
            +.655*smoothstep(2.025-h,2.025+h,r)-.61*smoothstep(2.29-h,2.29+h,r);
   float gapA=smoothstep(2.201-h,2.201+h,r)-smoothstep(2.219-h,2.219+h,r);
   float gapB=smoothstep(1.392-h,1.392+h,r)-smoothstep(1.428-h,1.428+h,r);
   b*=1.-.67*(gapA+gapB);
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
   detail=1.-smoothstep(.001,.005,aa);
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
     // Across longitude zero the two neighbours are adjacent in a repeating map.
     // The raw gradient spans the entire texture and picks the coarsest mip there.
     vec2 uv=vec2(lon,lat);
#ifdef WRAPPED_GRADIENT
     vec2 dx=dFdx(uv),dy=dFdy(uv);
     dx.x-=floor(dx.x+.5);
     dy.x-=floor(dy.x+.5);
     vec3 surface=texture2DGradEXT(albedo,uv,dx,dy).rgb;
#else
     // The two equivalent coordinates put their discontinuities half a turn apart.
     vec3 primary=texture2D(albedo,uv).rgb;
     vec3 shifted=texture2D(albedo,vec2(fract(lon+.5)-.5,lat)).rgb;
     vec3 surface=abs(lon-.5)>.25?shifted:primary;
#endif
     vec3 c=mix(tone,surface,tex);
     float diffuse=pow(max(0.,(daylight+.06)/1.06),.58);
     float eclipse=1.;
     if(ring>.5&&abs(dot(sun,pole))>.001){
       float k=-dot(n,pole)/dot(sun,pole);
       if(k>0.){
         vec3 castPoint=n+sun*k;
         float r=length(castPoint);
         float shade=0.;
         if(ring>1.5){
           shade=band(r,0.)*.3+.35*(band(r-.012,0.)+band(r+.012,0.));
         }else if(r>1.10 && r<2.42){
           // Project the radial gradient back through sunlight to the sphere,
           // then through the view. Keep the width of the former three taps:
           // .62 * .036 / sqrt(5) matches the rms offset .012 * sqrt(.7).
           vec3 grad=(castPoint-pole*(dot(castPoint,sun)/dot(sun,pole)))/r;
           grad+=n*(dot(grad,ray)/max(face,.025));
           vec2 dr=grad.xy*(z*ray.z)/focus;
           float pixel=sqrt(.036*.036+min(.13*.13,dot(dr,dr)));
           float edgeWidth=.62*pixel;
           float cover=smoothstep(1.19-edgeWidth,1.19+edgeWidth,r)
                      *(1.-smoothstep(2.33-edgeWidth,2.33+edgeWidth,r));
           shade=cover*band(clamp(r,1.19,2.33),pixel);
         }
         eclipse=1.-.74*shade;
       }
     }
     // Separate surface illumination, grazing light and the much thinner outer limb.
     // The colours are illustrative, with all three driven by the same sun direction.
     float edge=1.-clamp(face,0.,1.);
     float glow=edge*edge*edge;
     float limb=smoothstep(-.28,.42,daylight);
     float dusk=1.-smoothstep(.01,.25,abs(daylight));
     vec3 aircolor=normalize(tone)*vec3(.89,1.19,1.68);
     vec3 scattering=mix(aircolor,vec3(1.0,.60,.31),.54*dusk);
     // Optional camera-side fill for an illustrated map, never a night-light texture.
     float ambient=.027+.049*face;
     ambient+=fillLight*(.16+.34*face)*(1.-smoothstep(-.1,.35,daylight));
     vec3 ink=c*(ambient+1.09*diffuse*eclipse);
     ink+=air*scattering*(.044*edge+glow*.57)*(.08+limb*.99);
     ink+=glow*(.025+.045*limb)+air*glow*glow*limb*vec3(.38,.52,.56);
     float cover=1.-smoothstep(1.-aa,1.+aa,d);
     float gap=max(d-1.,0.);
     float haze=air*(.06+.91*limb)*(.76*exp(-gap*81.)+.24*exp(-gap*25.));
     a=cover+(1.-cover)*haze;
     rgb=mix(scattering,ink,cover/max(.001,a));
   }
   if(ring>.5 && abs(dot(ray,pole))>.0001){
     float k=dot(body,pole)/dot(ray,pole);
     vec3 p=ray*k-body;
     float r=length(p);
     if(k>0.&&(d>=1.||k<z)&&r<2.34&&r>1.17){
       // Differentiate the ray-plane intersection with respect to screen x and y.
       // This accounts for inclined and off-centre rings without shader extensions.
       vec2 dr=(p.xy-pole.xy*(dot(p,ray)/dot(ray,pole)))*(p.z+body.z)/(r*focus);
       float footprint=min(length(dr),.3);
       float b=band(r,footprint);
       float shadow=dot(p,sun)<0.?smoothstep(.955,1.03,length(p-dot(p,sun)*sun)):1.;
       vec3 ice=ring>1.5?vec3(.68,.91,1.):mix(vec3(.65,.52,.39),vec3(1.,.91,.75),.5+.36*sin(31.*r)+.14*sin(431.*r)*(1.-smoothstep(.004,.011,footprint)));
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
   const grad=gl.getExtension('OES_standard_derivatives')&&gl.getExtension('EXT_shader_texture_lod');
   const prefix=grad?'#extension GL_OES_standard_derivatives : enable\n#extension GL_EXT_shader_texture_lod : enable\n#define WRAPPED_GRADIENT\n':'';
   program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vert));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,prefix+frag));gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   position=gl.getAttribLocation(program,'point');
   buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
   for(const key of ['screen','focus','body','pole','zero','sun','tone','air','ring','tex','fade','shortAxis','fillLight'])uniform[key]=gl.getUniformLocation(program,key);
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
   ctx.save();ctx.translate(x,y);ctx.imageSmoothingQuality="high";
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
   const [sx,sy,sz]=o.sun,air=atmosphere[i],light=Math.atan2(-sy,sx);
   if(air>.05&&r>8){
     ctx.save();ctx.rotate(light);
     const halo=ctx.createRadialGradient(.032*r,0,r*.95,.032*r,0,1.048*r);
     halo.addColorStop(0,tones[i]);halo.addColorStop(.37,tones[i]);halo.addColorStop(1,tones[i]+'00');
     ctx.globalAlpha=o.fade*air*.8;ctx.fillStyle=halo;
     ctx.fillRect(-1.12*r,-1.12*r,2.24*r,2.24*r);ctx.restore();
   }
   ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.clip();
   ctx.fillStyle=tones[i];ctx.fillRect(-r,-r,2*r,2*r);
   if(item?.ready){
     const img=item.image;
     const mid=front[i]+o.orbit/(2*Math.PI);
     const n=Math.min(500,Math.ceil(2*r));
     for(let j=0;j<n;j++){
       const f=2*(j+.5)/n-1,x0=(mid+Math.asin(f)/(2*Math.PI)+2)%1;
       const hh=r*1.42;
       ctx.drawImage(img,x0*(img.width-3),0,3,img.height,2*j*r/n-r,-hh,2*r/n+1,2*hh);
     }
   }
   ctx.rotate(light);
   const phase=Math.max(-1,Math.min(1,-sz));
   const k=ctx.createRadialGradient(.35*r,0,0,.35*r,0,r*1.37);
   k.addColorStop(0,'#03061100');k.addColorStop(.5,'#02061114');k.addColorStop(1,'#0205139c');
   ctx.fillStyle=k;ctx.fillRect(-1.5*r,-1.5*r,3*r,3*r);
   // The projected terminator has a signed semi-axis equal to the phase cosine.
   // Overlap translucent ellipses to soften the night edge without reading file pixels.
   ctx.fillStyle='#010410';
   for(let j=0;j<10;j++){
     const x=Math.min(1,Math.max(-1,-phase+(4.5-j)*.032));
     ctx.globalAlpha=o.fade*(o.fill?.058:.22);
     ctx.beginPath();ctx.moveTo(-r,-r);ctx.lineTo(0,-r);
     ctx.ellipse(0,0,Math.max(.0001,Math.abs(x))*r,r,0,-Math.PI/2,Math.PI/2,x<0);
     ctx.lineTo(-r,r);ctx.closePath();ctx.fill();
   }
   if(air>.05&&r>8){
     const rim=ctx.createRadialGradient(-.09*r,0,.8*r,-.09*r,0,1.105*r);
     rim.addColorStop(0,tones[i]+'00');rim.addColorStop(.78,tones[i]+'24');rim.addColorStop(1,tones[i]);
     ctx.globalAlpha=o.fade*air*.77;ctx.fillStyle=rim;ctx.fillRect(-1.5*r,-1.5*r,3*r,3*r);
   }
   ctx.restore();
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
     if(o.fade<=0)continue;
     const outer=i===5||i===6?2.34:1.16;
     if(!gl){
       const pad=r*outer;
       if(x+pad>=0&&x-pad<=w&&y+pad>=0&&y-pad<=h)basic(o,item);
       continue;
     }
     let x1=0,y1=0,x2=width,y2=height;
     const [bx,by,bz]=o.body,q=bz*bz-outer*outer;
     if(bz>outer){
       const factor=focal*dpr/q;
       const mx=cx*dpr+bx*bz*factor,my=(h-cy)*dpr+by*bz*factor;
       const rx=outer*Math.sqrt(q+bx*bx)*factor+2,ry=outer*Math.sqrt(q+by*by)*factor+2;
       x1=Math.max(0,Math.floor(mx-rx));x2=Math.min(width,Math.ceil(mx+rx));
       y1=Math.max(0,Math.floor(my-ry));y2=Math.min(height,Math.ceil(my+ry));
       if(x2<=x1||y2<=y1)continue;
     }
     upload(item||cache.values().next().value);
     gl.scissor(x1,y1,x2-x1,y2-y1);
     gl.uniform3fv(uniform.body,o.body);gl.uniform3fv(uniform.sun,o.sun);
     gl.uniform3fv(uniform.pole,o.pole);gl.uniform3fv(uniform.zero,o.zero);
     const c=parseInt(tones[i].slice(1),16);
     gl.uniform3f(uniform.tone,(c>>16)/255,((c>>8)&255)/255,(c&255)/255);
     gl.uniform1f(uniform.tex,item?.uploaded?1:0);gl.uniform1f(uniform.ring,i===5?1:i===6?2:0);
     gl.uniform1f(uniform.shortAxis,i===9?1.32:i===10?1.22:1);
     gl.uniform1f(uniform.fillLight,o.fill?1:0);
     gl.uniform1f(uniform.air,atmosphere[i]);gl.uniform1f(uniform.fade,o.fade);
     gl.drawArrays(gl.TRIANGLES,0,3);
   }
 }
 return {draw,keep,prepareTour,front,mode:gl?'webgl':'canvas',loaded:i=>cache.get(i)?.ready,failed:i=>cache.get(i)?.failed};
};
