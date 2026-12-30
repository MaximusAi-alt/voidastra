// Illustrated journey. Globe rendered from credited cartography, other bodies procedural.
'use strict';
window.makeObjects = function (ctx,redraw) {
  let seed=3361;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const {sin,cos,exp,abs,sqrt,atan2,PI}=Math, tau=PI*2, limit=t=>Math.min(1,Math.max(0,t));
  const canvas=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const sprites=new Map();
  function glow(color) {
    if(sprites.has(color))return sprites.get(color);
    const img=canvas(100),g=img.getContext('2d'),fill=g.createRadialGradient(50,50,0,50,50,50);
    for(const [r,a] of [[0,'ff'],[.1,'c2'],[.3,'60'],[.6,'1c'],[1,'00']])fill.addColorStop(r,color+a);
    g.fillStyle=fill;g.fillRect(0,0,100,100);
    sprites.set(color,img);return img;
  }
  function haze(x,y,r,color,a) {
    ctx.globalAlpha=limit(a);
    ctx.drawImage(glow(color),x-r,y-r,2*r,2*r);
  }
  // An original lens-like silhouette with layered emission bands, not a ray-traced solution.
  function disc(){
    const c=canvas(1280,640),g=c.getContext('2d'),im=g.createImageData(c.width,c.height),b=im.data;
    for(let j=0,k=0;j<640;j++)for(let i=0;i<1280;i++,k+=4){
      const x=(i-640)/151,y=(j-320)/151,r=sqrt(x*x+y*y);
      const side=1-.65*x/(r+.6),ay=abs(y);
      const line=y-.21/(1+.7*x*x),thick=.043+.036*abs(x);
      const ring=abs(r-1.012);
      const spread=r>1?exp(-ring*4.7):0;
      const t=atan2(y,x),grain=random()-.5;
      const texture=.78+.14*sin(124*r+3*t+sin(7*t))+.18*grain+.08*sin(53*r-4*t);
      const filament=(.69+.16*sin(line*343/(1+x*x*.19)+x*4)+.13*sin(line*127+x*4)+grain*.22);
      const band=exp(-abs(line)/thick)*exp(-abs(x)*.71)*filament;
      const disk=band*2.55+exp(-abs(line)/.014-abs(x)*.91)*1.6;
      const lens=(.25*exp(-ring*14)+spread*texture*(y<0?.76:.25)+1.84*exp(-ring*100)+.45*exp(-abs(r-1.048)*138));
      const edge=limit((4.13-abs(x))*1.4)*limit((2.07-ay)*2);
      // The receding bands are broader near the outside of the arc.
      const roll=abs(y+sqrt(Math.max(0,1.48-x*x*.69)));
      const ripples=.55+.22*sin(roll*85+5*x)+.12*sin(roll*163+3*t)+.27*grain;
      const arch=(y<0&&r>1&&abs(x)<1.46)?exp(-roll*5.4)*ripples*limit((1.46-abs(x))*3):0;
      const light=side*(disk+lens*(.83+.17*sin(t*2))+.12*spread+.29*arch)*edge;
      const ink=limit((1.018-r)*90);
      const alpha=Math.max(ink,limit(light*3.7));
      if(alpha<=.001)continue;
      b[k]=255*(1-exp(-light*3.9))/alpha;
      b[k+1]=255*(1-exp(-light*1.54))/alpha;
      b[k+2]=255*(1-exp(-light*.68))/alpha;
      b[k+3]=255*alpha;
    }
    g.putImageData(im,0,0);return c;
  }
  function planet(){
    const c=canvas(640),g=c.getContext('2d'),image=g.createImageData(640,640),b=image.data;
    // Procedural weather and reflected light on a sphere, without a geographic map.
    const field=new Float32Array(65536);
    for(let n=0;n<field.length;n++)field[n]=random();
    function noise(x,y){
      const ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy;
      const u=a*a*(3-2*a),v=b*b*(3-2*b),start=(iy*256+ix)&65535;
      return (field[start]*(1-u)+field[(start+1)&65535]*u)*(1-v)+(field[(start+256)&65535]*(1-u)+field[(start+257)&65535]*u)*v;
    }
    function layers(x,y){
      let v=0,weight=.5;
      for(let o=0;o<7;o++){
        v+=noise(x,y)*weight;
        const u=1.71*x-1.14*y;
        y=1.14*x+1.71*y;x=u;weight*=.52;
      }
      return v;
    }
    for(let j=0,k=0;j<640;j++)for(let i=0;i<640;i++,k+=4){
      const x=(i-320)/318,y=(j-320)/318,r2=x*x+y*y;
      if(r2>1)continue;
      const z=sqrt(1-r2),sun=.56*z-.68*x-.47*y,day=limit(sun*1.4+.045)**.65,air=(1-z)**5*(.2+.8*limit(sun+1));
      const u=atan2(x,z)*3.2+32,v=Math.asin(y)*6+18;
      const a=layers(u,v),bump=layers(u+4*a,v-1.4*a);
      const sea=layers(u*1.6-2.4,v*.86);
      const fog=layers(u*2.7+6*bump,v*1.8-6*a+4*bump);
      const cloud=limit((fog-.41)*3.1)**1.4;
      const land=limit((sea-.58)*9)*(1-cloud);
      const glint=exp(-14*((x+.44)**2+(y+.23)**2));
      const cap=limit((abs(y+x*.25)-.88)*8);
      b[k]=2+day*(5+195*cloud+55*land+51*glint+100*cap)+88*air;
      b[k+1]=4+day*(53+166*cloud+22*land+91*glint+108*cap)+158*air;
      b[k+2]=12+day*(133+113*cloud-82*land+100*glint+104*cap)+236*air;
      b[k+3]=255;
    }
    g.putImageData(image,0,0);return c;
  }
  const colors=['#71baff','#ff9350','#ff964d','#ec8c97','#ff8c3e','#88c6ff','#fff0bf','#ffad51'];
  const normal=()=>random()+random()+random()-1.5;
  // The disc, star-forming ridge and remnant are projected 3D point clouds.
  function cloud(n) {
    const count=n===5?16500:9500,points=new Float32Array(count*5);
    for(let j=0;j<points.length;j+=5){
      let t=random()*tau,r=random(),x,y,z,f;
      if(n===5){
        r=r**1.55*1.38;
        t=3.7*Math.log(.08+r)+(random()<.5?0:PI)+normal()*(random()<.6?.48:3);
        x=cos(t)*r+.055*normal();y=sin(t)*r+.055*normal();z=normal()*(.055+.09*exp(-r*6));f=r<.23?0:random()<.68?1:2;
      }else if(n===1){
        r=[.13,.31,.52,.67,.88,1.04,1.25][Math.floor(random()*7)]+normal()*.068;
        x=cos(t)*r;y=sin(t)*r;z=.043*normal();f=r<.5?0:1;
      }else if(n===2){
        x=normal()*1.35;z=normal()*.63;
        y=.37*sin(2.8*x)+.11*sin(10*x+z)+.055*sin(21*x)+.05*sin(33*x)+normal()*.15-r*r*.83;
        f=r>.86?2:r<.18?0:1;
      }else{
        const latitude=Math.asin(random()*2-1);
        r=.94+.16*cos(10*t+latitude*4)+.09*sin(8*latitude+t*2)+normal()*.076;
        x=r*cos(t)*cos(latitude);z=r*sin(t)*cos(latitude);y=r*sin(latitude)*.8;
        f=random()<.25?0:random()<.5?1:2;
      }
      points.set([x,y,z,f,.09+random()**4*.72],j);
    }return points;
  }
  const clouds={},palette=['#ffe5b5','#85bcff','#f29fb2'];
  let dark,earth,atlas;
  function earthDisc(){
    if(atlas)return;
    // Both sizes use the same projected artwork. Never replace the master
    // with the smaller disc, even if the large one is already in cache.
    const preview=new Image();
    atlas=new Image();
    let failures=0;
    preview.onload=()=>{if(!earth){earth=preview;redraw()}};
    atlas.onload=()=>{earth=atlas;redraw()};
    atlas.onerror=preview.onerror=()=>{
      if(++failures===2){earth=planet();redraw()}
    };
    preview.fetchPriority='high';
    preview.src='compass/discs/earth.webp';
    atlas.src='horizon/globe.webp';
  }
  function drawEarth(r,fade,moving){
    earthDisc();
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=fade;
    if(earth){
      // Keep the 4K source in motion and use the costlier filter at rest.
      ctx.imageSmoothingQuality=moving?'medium':'high';
      ctx.drawImage(earth,-r,-r,r*2,r*2);
      return;
    }
    // A shaded sphere keeps the limb readable until the first image arrives.
    const day=ctx.createRadialGradient(-.45*r,-.55*r,.04*r,0,0,r);
    day.addColorStop(0,'#cce9ff');
    day.addColorStop(.42,'#397cc3');
    day.addColorStop(.82,'#0a2044');
    day.addColorStop(.985,'#050f24');
    day.addColorStop(1,'#81cfff');
    ctx.fillStyle=day;
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
  }
  // Light from stylised streams travels across the near side, then over
  // the projected upper arc. The strokes are illustrative, not observations.
  function streams(radius,fade,time){
    if(radius<26)return;
    const f=fade*limit((radius-26)/34);
    ctx.save();ctx.scale(radius,radius);
    ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let lane=0;lane<18;lane++){
      const a=1.17+lane*.091;
      const start=lane*2.4+time*.79/(a*sqrt(a));
      let lastX,lastY;
      for(let k=0;k<=13;k++){
        const t=start+k*.028,x=cos(t)*a,depth=sin(t);
        const y=depth<0?depth*(1.08+lane*.018):depth*(.185+.003*lane);
        if(k>0){
          ctx.beginPath();ctx.moveTo(lastX,lastY);ctx.lineTo(x,y);
          ctx.lineWidth=.003+.005*(1-k/16);
          ctx.globalAlpha=f*(.08+.48*k/13)*(.67-.17*x);
          ctx.strokeStyle=lane%3?'#f69455':'#ffe6bc';ctx.stroke();
        }
        lastX=x;lastY=y;
      }
    }
    ctx.restore();
  }
  return function draw(n,x,y,r,angle,fade,time=0,discVisible=true,moving=false) {
    if(r<.45)return;
    ctx.save();ctx.translate(x,y);
    ctx.globalCompositeOperation='lighter';haze(0,0,r*2.9,colors[n],fade*.32);
    if(r<5){haze(0,0,9,colors[n],fade*.7);haze(0,0,3,'#ffffff',fade);ctx.restore();return}
    if(n===4){
      dark??=disc();ctx.rotate(-.246+Math.sin(angle)*.08);
      haze(-r*.9,0,1.9*r,'#ff631c',fade*.36);
      ctx.scale(1,.14);haze(0,0,r*5,'#ff7731',fade*.72);ctx.scale(1,1/.14);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fade;
      ctx.drawImage(dark,-r*640/151,-r*320/151,r*1280/151,r*640/151);
      streams(r,fade,time);
    }else if(n===0){
      haze(0,0,r*1.18,'#7cd8ff',fade);
      if(discVisible)drawEarth(r,fade,moving);
    }else if(n===6||n===7){
      haze(0,0,r*1.82,colors[n],fade*.7);haze(0,0,.33*r,'#ffeacc',fade);
      ctx.rotate(angle);
      const gold=n===7;
      ctx.strokeStyle=gold?'#ffac5e':'#a9cfff';
      for(let j=0;j<96;j++){
        const t=j*tau/96;
        const brightness=.53+.18*sin(4*t+.51)+.15*cos(2*t+.4)+.08*sin(7*t);
        const radius=r*(1+.025*sin(3*t)+.012*sin(t*4));
        for(let l=0;l<3;l++){
          ctx.beginPath();ctx.lineCap='round';
          ctx.lineWidth=Math.max(.52,r*(.011+.07*l)*brightness);
          ctx.globalAlpha=fade*brightness*(l===0?.95:.21/l);
          ctx.arc(0,0,radius,t,t+tau/96);ctx.stroke();
        }
        haze(radius*cos(t),radius*sin(t),r*(.09+.15*brightness),gold?'#ff8933':'#98ceff',fade*brightness**3*.6);
      }
    }else{
      const a=clouds[n]??=cloud(n),theta=.35*angle+(.75+n*.42);
      const tilt=(n===5?1.13:n===1?.7:.12)+.21*sin(angle);
      const ca=cos(theta),sa=sin(theta),ct=cos(tilt),st=sin(tilt);
      ctx.rotate(n===5?-.54:n===1?.42:n===2?-.18:.5);
      const step=r<22?13:r<58?4:1;
      if(n===3)haze(0,0,r*1.2,'#659dff',fade*.94);
      for(let j=0;j<a.length;j+=step*5){
        const xx=a[j],yy=a[j+1],zz=a[j+2],t=n===2?xx:xx*ca+yy*sa,b=n===2?yy:yy*ca-xx*sa;
        const depth=1/(1-.18*(b*st+zz*ct)),u=t*depth*r,v=-(b*ct-zz*st)*depth*r;
        const col=a[j+3],color=col===1&&n!==5?colors[n]:palette[col];
        const brightness=a[j+4]*fade;
        if(j%35===0)haze(u,v,Math.max(2,r*(n===5?.095:.18)),color,brightness*(n===5?.18:.3));
        ctx.fillStyle=color;ctx.globalAlpha=brightness;
        const dot=Math.max(.6,r*.009)*Math.sqrt(step)*depth;
        ctx.fillRect(u,v,dot,dot);
      }
      if(n===1||n===5){haze(0,0,r*.47,'#ffae68',fade);haze(0,0,r*.25,'#fffbe8',fade)}
    }
    ctx.restore();
  };
};
