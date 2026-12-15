/* A scale drawing in the orbital plane. The focus is fixed for each mode.
   No raster is passed through this code. The star and mass are symbols. */
'use strict';
window.s2Drawing=function svgOrbit(svg,model){
 const {a,b,e,P,point,year}=model;
 const area=svg.querySelector('#geometry');
 function item(tag,attrs,text,host=area){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [prop,value] of Object.entries(attrs))el.setAttribute(prop,value);
  if(text)el.textContent=text;
  host.append(el);
  return el;
 }
 const circle=(cx,cy,r,props,host)=>item('circle',{cx,cy,r,...props},null,host);
 const line=(d,stroke,width,extra)=>item('path',{d,stroke,'stroke-width':width,fill:'none',...extra});
 const label=(x,y,text,fill='#edf6ff',anchor='start')=>item('text',{x,y,fill,'text-anchor':anchor},text);
 const fmt=p=>p.map(n=>n.toFixed(3)).join(',');
 const segments=(fn,a,b,n)=>Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n));
 let detail,star,beam,trace,tag,pt,focus;
 function reset(close){
  detail=close;area.replaceChildren();
  // One uniform px/AU ratio on both axes. Clockwise placement is diagrammatic.
  const angle=(close?0:-31)*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
  const unit=close?1.53:282/a;
  focus=close?[212,270]:[320+e*282*cos,270+e*282*sin];
  const project=(x,y)=>[focus[0]+(x*cos-y*sin)*unit,focus[1]+(x*sin+y*cos)*unit];
  pt=t=>{const p=point(t);return project(p.x,p.y)};
  const path=(f,start,end,n)=>'M'+segments(t=>fmt(f(t)),start,end,n).join('L');
  const orbitByAngle=E=>project(a*(Math.cos(E)-e),b*Math.sin(E));
  const base=close?path(pt,-32,32,220):path(orbitByAngle,0,2*Math.PI,460)+'Z';
  const [x,y]=focus;
  // Metrical rings, each 500 AU apart (or 50 in the close pass).
  const grid=close?50:500;
  for(let i=1;i<=(close?3:4);i++){
   circle(x,y,unit*grid*i,{fill:'none',stroke:'#86b6db','stroke-width':1.55,'stroke-dasharray':'2.8 8',opacity:.26});
  }
  circle(x,y,close?85:60,{fill:'url(#mass-halo)'});
  line(base,'#a4bbd9',1.65,{opacity:.78});
  if(close){
   for(let d=-30;d<=30;d+=5){
    const q=pt(d);circle(...q,d%10===0?4:2.7,{fill:'#bdddf3'});
    if(d%10===0)label(q[0]+(Math.abs(d)===30?52:37),q[1]+7,d===0?'Closest':(d>0?'+':'−')+Math.abs(d)+' days','#bfd1df');
   }
  }else{
   // Opposite one-year arcs and sectors. Corresponding swept areas are equal.
   for(const [centre,tint] of [[0,'#ffb576'],[P/2,'#87dcff']]){
    const arc=path(pt,centre-year/2,centre+year/2,128);
    item('path',{d:arc+'L'+fmt(focus)+'Z',fill:tint,opacity:.17});
    line(arc,tint,4,{'stroke-linecap':'round'});
    for(const sign of [-1,1]){
     const q=pt(centre+sign*year/2);
     line('M'+fmt(q)+'L'+fmt(focus),tint,1.2,{opacity:.6});
    }
   }
   for(let j=0;j<32;j++)circle(...pt(P*j/32),j%2===0?3.3:1.85,{fill:j%2===0?'#e1ecf2':'#a3a6b3'});
  }
  beam=line('','#e9f3ff',1.85,{opacity:.66,'stroke-dasharray':'5 6'});
  trace=line('','#ffdda0',3.35,{'stroke-linecap':'round'});
  circle(x,y,13.5,{fill:'#010306',stroke:'#b1ddff','stroke-width':2.3});
  circle(x,y,20,{fill:'none',stroke:'#9ed8ff','stroke-width':1.2,opacity:.46});
  if(close){
   label(x-27,y+6,'Sgr A*','#bee5ff','end');
  }else{
   line('M'+fmt([x-24,y])+'h-39','#89a9ce',1.4);
   label(x-73,y+14,'Sgr A*','#c0ddff','end');
  }
  const length=unit*grid;
  const sx=close?56:424,sy=483;
  line('M'+sx+' '+sy+'h'+length+'m0 -6v12M'+sx+' '+(sy-6)+'v12','#abc6da',2);
  label(sx+length/2,sy-16,grid+' AU','#d3e5f3','middle');
  star=item('g',{});
  circle(0,0,42,{fill:'url(#s2-halo)'},star);
  circle(0,0,7.3,{fill:'#fffbed',stroke:'#ffd898','stroke-width':2},star);
  tag=label(0,0,'S2','#ffe5bc','middle');
  tag.id='s2-name';tag.style.cssText='font-size:23px;font-weight:620;paint-order:stroke;stroke:#172331;stroke-width:7px';
 }
 function render(days,close){
  if(close!==detail)reset(close);
  const q=pt(days),tail=close?4:year*.61;
  const lower=close?Math.max(-30,days-tail):days-tail;
  trace.setAttribute('d','M'+segments(t=>fmt(pt(t)),lower,days,42).join('L'));
  beam.setAttribute('d','M'+fmt(focus)+'L'+fmt(q));
  star.setAttribute('transform','translate('+fmt(q)+')');
  const [x,y]=q;
  let dx=0,dy=y>270?48:-33;
  if(close){dx=-38;dy=y>270?19:-13}
  else if(y>405){dx=x>165?45:-12;dy=48}
  else if(x>475&&y<170){dx=42;dy=3}
  else if(y<90){dx=x<320?-44:44;dy=-5}
  tag.setAttribute('x',Math.max(33,Math.min(606,x+dx)));
  tag.setAttribute('y',Math.max(53,Math.min(500,y+dy)));
 }
 return render;
};
