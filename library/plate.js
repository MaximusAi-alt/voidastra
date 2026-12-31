'use strict';
(()=>{
 if(!window.HTMLDialogElement?.prototype.showModal)return;
 document.documentElement.classList.add('plate-ready');
 let owner,box,port,zoom;
 const element=(tag,name,text)=>{
  const node=document.createElement(tag);
  node.className=name;
  if(text)node.textContent=text;
  return node;
 };
 function size(large){
  const photo=port.querySelector('img');
  if(!photo)return;
  port.classList.toggle('native-size',large);
  zoom.textContent=large?'Fit image':'View at 1,280 px';
  if(large){
   port.scrollLeft=(port.scrollWidth-port.clientWidth)/2;
   port.scrollTop=(port.scrollHeight-port.clientHeight)/2;
  }
 }
 function leave(){
  if(!box?.open)return;
  if(history.state?.voidPlate)history.back();
  else box.close();
 }
 function open(button,remember){
  if(box?.open)return;
  const figure=button.closest('.messier-plate'),source=figure.querySelector('img');
  if(!source.naturalWidth||!button.isConnected)return;
  owner=button;
  box=element('dialog','plate-room');
  box.setAttribute('aria-label',figure.dataset.title);
  const top=element('div','plate-tools');
  const exit=element('button','plate-close','Close');
  exit.type='button';exit.onclick=leave;
  zoom=element('button','plate-zoom','View at 1,280 px');
  zoom.type='button';
  zoom.onclick=e=>{
   size(!port.classList.contains('native-size'));
   if(!e.detail&&port.classList.contains('native-size'))port.focus({preventScroll:true});
  };
  top.append(zoom,exit);
  port=element('div','plate-port');
  port.tabIndex=0;
  port.setAttribute('role','region');
  port.setAttribute('aria-label','Image. In the enlarged view, scroll or use arrow keys to pan.');
  port.addEventListener('keydown',event=>{
   if(event.altKey||event.metaKey||event.ctrlKey||event.shiftKey||!port.classList.contains('native-size'))return;
   const pan={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[event.key];
   if(!pan)return;
   event.preventDefault();
   port.scrollLeft+=pan[0]*56;
   port.scrollTop+=pan[1]*56;
  });
  port.append(source.cloneNode());
  const caption=element('div','plate-notes');
  caption.append(element('strong','plate-label',figure.dataset.title),element('p','',figure.dataset.note),figure.querySelector('.byline').cloneNode(true));
  box.append(top,port,caption);
  document.body.append(box);
  box.addEventListener('cancel',e=>{e.preventDefault();leave()});
  box.addEventListener('close',event=>{
   event.target.remove();
   if(box!==event.target)return;
   if(owner.isConnected)owner.focus({preventScroll:true});
   box=owner=zoom=port=null;
  },{once:true});
  box.showModal();
  // In portrait the full Sombrero is already visible in the reader. Open
  // its centre at the native JPEG width, with Fit available immediately.
  if(figure.dataset.messier==='104'&&port.clientWidth<620&&port.clientHeight>port.clientWidth)size(true);
  exit.focus({preventScroll:true});
  if(remember)try{history.pushState({...history.state,voidPlate:figure.dataset.messier},'')}catch{}
 }
 function update(e){
  const id=history.state?.voidPlate;
  if(!id){if(box?.open)box.close();return}
  if(box?.open)return;
  const owner=[...document.querySelectorAll('.messier-plate')].find(item=>item.dataset.messier===id);
  if(!owner)return;
  const ready=()=>{if(history.state?.voidPlate===id&&owner.isConnected)open(owner.querySelector('button'),false)};
  if(owner.querySelector('img').complete)ready();
  else owner.querySelector('img').addEventListener('load',ready,{once:true});
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('.plate-open');
  if(button)open(button,true);
 });
 const check=i=>{
  const frame=i.closest('.messier-plate');
  if(!frame||!i.complete)return;
  frame.classList.toggle('plate-failed',!i.naturalWidth);
  frame.classList.toggle('plate-loaded',!!i.naturalWidth);
 };
 for(const event of ['load','error'])document.addEventListener(event,e=>{if(e.target instanceof HTMLImageElement)check(e.target)},true);
 document.querySelectorAll('.messier-plate img').forEach(check);
 addEventListener('pageshow',update);
 addEventListener('popstate',update);
})();
