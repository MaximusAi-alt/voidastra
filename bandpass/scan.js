(()=>{
 const view=document.getElementById('coverage');
 if(!view)return;
 const one=s=>view.querySelector(s),scan=one('#bp-scan');
 const rows=[...view.querySelectorAll('.bp-row')].map(row=>({
  row,label:row.querySelector('b').textContent,state:row.querySelector('span'),
  spans:[...row.querySelectorAll('i')].map(el=>[+el.dataset.lo,+el.dataset.hi])
 }));
 const stops=[...view.querySelectorAll('button')];
 // A bookmark carries one wavelength. The original article tab retains its
 // own search context and Back destination.
 const wavelengths=new URLSearchParams(location.search).getAll('um');
 if(location.hash==='#coverage'&&wavelengths.length===1&&/^[2-5]\.[0-9]{2}$/.test(wavelengths[0])){
  const mark=Number(wavelengths[0].replace('.',''));
  if(mark>=Number(scan.min)&&mark<=Number(scan.max))scan.value=String(mark);
 }
 const pin=document.createElement('a');
 pin.target='_blank';pin.rel='noopener';
 one('#bp-why').after(pin);
 function draw(){
  const x=scan.valueAsNumber,wave=(x/100).toFixed(2),names=[];
  view.style.setProperty('--pos',((x-240)/2.8)+'%');
  let gap=false;
  for(const {row,label,state,spans} of rows){
   const hit=spans.some(([a,b])=>x*10>=a&&x*10<=b);
   const between=!hit&&x*10>spans[0][0]&&x*10<spans.at(-1)[1];
   const flag=hit?'In range':between?'Gap':'Outside';
   if(hit)names.push(label);
   if(between)gap=true;
   row.dataset.state=state.textContent=flag;
  }
  pin.href='read-quest-webb-timeseries.html?um='+wave+'#coverage';
  pin.textContent='Open '+wave+' µm in a new tab ↗';
  const count=names.length+' of 4 modes';
  one('.bp-read strong').textContent=wave+' µm';
  one('.bp-read span').textContent=count;
  const detail=gap?'Light falls in the gap between the two G395H detectors. NIRCam and PRISM span that wavelength.':
    names.length===4?'All four modes overlap here. They split light into different widths of wavelength bins, so compare their resolution too.':
    x===430?'Both NIRSpec modes span 4.30 µm. Open the measured spectrum below to see the carbon dioxide feature.':
    names.length===1?'Only PRISM reaches this far into the infrared in these observations.':
    'The selected wavelength falls within the ranges of '+names.join(', ').replace(/, ([^,]+)$/,' and $1')+'.';
  one('#bp-why').textContent='At '+wave+' µm, '+detail[0].toLowerCase()+detail.slice(1);
  scan.setAttribute('aria-valuetext',wave+' micrometres. '+count+'. '+names.join(', ')+(gap?'. G395H detector gap.':'.'));
  for(const stop of stops)stop.setAttribute('aria-pressed',String(+stop.dataset.at===x));
 }
 scan.addEventListener('input',draw);
 for(const stop of stops)stop.onclick=()=>{scan.value=stop.dataset.at;draw();scan.focus({preventScroll:true})};
 one('#bp-controls').hidden=false;
 draw();addEventListener('pageshow',draw);
})();
