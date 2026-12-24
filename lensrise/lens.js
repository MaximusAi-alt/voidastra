(()=>{
 const el=id=>document.getElementById('ml-'+id);
 const gap=el('gap'),time=el('time');
 if(!gap||!time)return;
 function gain(b,t){
  const q=b*b+t*t;
  return (q+2)/Math.sqrt(q*(q+4));
 }
 const y=a=>190-26*(a-1);
 let last;
 function draw(){
  const b=gap.valueAsNumber,t=time.valueAsNumber,a=gain(b,t).toFixed(2),peak=gain(b,0).toFixed(2);
  if(b!==last){
   const line=Array.from({length:241},(_,n)=>[(36+1.1*n).toFixed(1),y(gain(b,(n-120)/40)).toFixed(3)].join(' '));
   const path='M'+line.join('L');
   el('curve').setAttribute('d',path);el('fill').setAttribute('d',path+' L300 190H36Z');
   el('track').setAttribute('d','M78 '+(55-30*b)+'H258l-6 -4m6 4l-6 4');
   el('mass').setAttribute('cy',55-30*b);
   el('offset').value=b.toFixed(2);
   gap.setAttribute('aria-valuetext',b.toFixed(2)+(b===1?' Einstein radius. ':' Einstein radii. ')+'Peak brightness '+peak+' times normal.');
   el('summary').textContent='At a closest approach of '+b.toFixed(2)+(b===1?' Einstein radius':' Einstein radii')+', the star appears '+peak+' times as bright at the peak.';
   last=b;
  }
  el('mass').setAttribute('cx',168+30*t);
  el('now').setAttribute('cx',168+44*t);el('now').setAttribute('cy',y(gain(b,t)));
  el('clock').value=(t<0?'−':t>0?'+':'')+Math.abs(t).toFixed(2);
  const when=t===0?'At the peak':Math.abs(t).toFixed(2)+(Math.abs(t)===1?' crossing time ':' crossing times ')+(t<0?'before':'after')+' the peak';
  el('light').querySelector('strong').textContent=a+'×';
  el('desc').textContent=el('summary').textContent+' '+when+', brightness is '+a+' times normal.';
  time.setAttribute('aria-valuetext',when+', brightness '+a+' times normal.');
 }
 gap.oninput=time.oninput=draw;
 el('peak').onclick=()=>{time.value=0;draw()};
 draw();el('controls').hidden=false;
 window.addEventListener('pageshow',draw);
})();
