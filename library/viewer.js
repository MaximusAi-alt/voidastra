(()=>{
 const $=id=>document.getElementById(id);
 const dialog=$('viewer'),pane=$('field'),image=$('frame'),button=$('inspect'),range=$('magnification');
 if(!dialog?.showModal||!window.PointerEvent)return;
 let z=1,x=0,y=0,w=0,h=0,points=new Map(),last=null;
 function draw(){
   const sx=Math.max(0,(w*z-pane.clientWidth)/2),sy=Math.max(0,(h*z-pane.clientHeight)/2);
   x=Math.max(-sx,Math.min(sx,x));y=Math.max(-sy,Math.min(sy,y));
   image.style.width=w+'px';image.style.height=h+'px';
   image.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+z+')';
   $('factor').textContent=Number(z.toFixed(1))+'×';
   range.value=z;
 }
 function fit(){
  if(!image.naturalWidth||!dialog.open)return;
  const ratio=Math.min(pane.clientWidth/image.naturalWidth,pane.clientHeight/image.naturalHeight);
  w=image.naturalWidth*ratio;h=image.naturalHeight*ratio;draw();
 }
 function zoom(value,ox=0,oy=0){
   const next=Math.min(5,Math.max(1,value));x=ox+(x-ox)*next/z;y=oy+(y-oy)*next/z;z=next;draw();
 }
 function reset(){z=1;x=y=0;fit()}
 button.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();dialog.showModal();document.documentElement.classList.add('inspecting');
  image.src=button.href;reset();pane.focus();
 };
 image.onload=fit;window.addEventListener('resize',fit);
 $('closeViewer').onclick=()=>dialog.close();
 dialog.onclose=()=>{document.documentElement.classList.remove('inspecting');points.clear();last=null;button.focus({preventScroll:true})};
 $('resetViewer').onclick=reset;range.oninput=()=>zoom(+range.value);
 function centre(){
  const [a,b]=Array.from(points.values());if(!a)return null;
  const box=pane.getBoundingClientRect();
  return {x:(b?(a.x+b.x)/2:a.x)-box.left-box.width/2,y:(b?(a.y+b.y)/2:a.y)-box.top-box.height/2,d:b?Math.hypot(b.x-a.x,b.y-a.y):0}
 }
 pane.onpointerdown=e=>{
  if(points.size>=2)return;
  pane.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});last=centre();
 };
 pane.onpointermove=e=>{
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const now=centre();
  if(last.d>1&&now.d)zoom(z*now.d/last.d,last.x,last.y);
  x+=now.x-last.x;y+=now.y-last.y;draw();last=now;
 };
 pane.onlostpointercapture=pane.onpointerup=pane.onpointercancel=e=>{points.delete(e.pointerId);last=centre()};
 pane.onkeydown=e=>{
  const d={ArrowLeft:[55,0],ArrowRight:[-55,0],ArrowUp:[0,55],ArrowDown:[0,-55]}[e.key];
  if(d){x+=d[0];y+=d[1];draw()}
  else if(['+','=','-'].includes(e.key))zoom(z+(e.key==='-'?-.5:.5));
  else if(e.key==='Home')reset();
  else return;
  e.preventDefault();
 };
})();
