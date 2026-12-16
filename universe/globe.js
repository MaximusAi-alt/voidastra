// Orthographic spheres for a single, shared linear scale. Only rasterise when
// the selected texture changes. Sliding and resizing reuse the two canvases.
window.renderDisc=(()=>{
 const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
 function project(c,w,img){
   const d=c.width=c.height=Math.min(2048,Math.max(1080,Math.ceil(Math.max(innerWidth,innerHeight)*Math.min(devicePixelRatio,2)*.70)));
   const g=c.getContext('2d');
   const scratch=document.createElement('canvas'),sw=scratch.width=Math.min(img.naturalWidth,2*d),sh=scratch.height=sw/2;
   const raw=scratch.getContext('2d',{willReadFrequently:true});
   raw.drawImage(img,0,0,sw,sh);
   let source;
   try{source=raw.getImageData(0,0,sw,sh).data}catch{
     // Local file policies may prevent reading pixels. Keep the diameter and lighting.
     const left=w.u*sw-sw/4;
     g.drawImage(scratch,left,0,sw/2,sh,0,0,d,d);
     const shade=g.createRadialGradient(.27*d,.28*d,.03*d,.27*d,.28*d,.79*d);
     shade.addColorStop(0,'#fff1');shade.addColorStop(.5,'#0001');shade.addColorStop(1,'#010410fa');
     g.fillStyle=shade;g.fillRect(0,0,d,d);return;
   }
   scratch.width=scratch.height=0;
   const out=g.createImageData(d,d),pixels=out.data;
   const blue=['earth','neptune','uranus'].includes(w.id);
   for(let y=0;y<d;y++){
     const ny=1-(2*y+1)/d,v=Math.floor((.5-Math.asin(ny)/Math.PI)*sh)*sw;
     const edge=Math.sqrt(Math.max(0,1-ny*ny)),x0=Math.floor((1-edge)*d*.5);
     for(let x=x0;x<d-x0;x++){
       const nx=(2*x+1)/d-1,nz=Math.sqrt(Math.max(0,edge*edge-nx*nx));
       const u=w.u+Math.atan2(nx,nz)/(2*Math.PI);
       const i=(v+Math.floor((u+1)%1*sw))*4,j=(y*d+x)*4;
       const light=clamp(-nx*.62+ny*.39+nz*.683,0,1);
       const lit=.075+1.015*Math.sqrt(light),rim=(1-nz)**3*(.18+light)* (blue?155:82);
       pixels[j]=source[i]*lit+rim*(blue?.46:1);
       pixels[j+1]=source[i+1]*lit+rim*(blue?.81:.94);
       pixels[j+2]=source[i+2]*lit+rim*(blue?1.25:.93)+3;
       pixels[j+3]=255;
     }
   }
   g.putImageData(out,0,0);
 }
 return (disc,w)=>{
   if(disc.dataset.id===w.id&&disc.dataset.state!=='failed')return;
   disc.dataset.id=w.id;disc.dataset.state='loading';
   const c=disc.querySelector('canvas');c.hidden=true;c.width=c.height=1;
   const img=new Image(),file=w.id==='earth'?'horizon/globe.webp':(w.parent?'moons/':'planets/')+w.id+'.webp';
   let retried=false;
   img.onload=()=>{
     if(disc.dataset.id!==w.id)return;
     try{if(w.id==='earth'){
       c.width=c.height=4096;c.getContext('2d').drawImage(img,0,0,4096,4096);
     }else project(c,w,img);c.hidden=false;disc.dataset.state='ready'}
     catch{disc.dataset.state='failed'}
   };
   img.onerror=()=>{
     if(disc.dataset.id!==w.id)return;
     if(!retried&&/^https?:/.test(location.protocol)){retried=true;img.src=file+'?retry=1';return}
     disc.dataset.state='failed';
   };
   img.src=file;
 };
})();
