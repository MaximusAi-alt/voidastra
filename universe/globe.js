// Use the same pre-rendered 4096-square portraits as the atlas. Avoid a second 64 MB canvas per world.
window.renderDisc=(disc,w)=>{
 if(disc.dataset.id===w.id&&disc.dataset.state!=='failed')return;
 disc.dataset.id=w.id;disc.dataset.state='loading';
 const c=disc.querySelector('canvas');c.hidden=true;c.width=c.height=1;
 disc.style.backgroundImage='';
 const img=new Image(),file=w.id==='earth'?'horizon/globe.webp':'meridian/'+w.id+'.webp';
 let retry=false;
 img.onload=()=>{if(disc.dataset.id!==w.id)return;
  disc.style.backgroundImage='url("'+img.src+'")';disc.style.backgroundSize='100% 100%';disc.dataset.state='ready'};
 img.onerror=()=>{if(disc.dataset.id!==w.id)return;
  if(!retry&&/^https?:/.test(location.protocol)){retry=true;img.src=file+'?retry=1';return}
  disc.dataset.state='failed'};
 img.src=file;
};
