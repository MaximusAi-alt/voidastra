/* VOID • geometry for a face-on explanation, not an ephemeris.
 * GRAVITY Collaboration, A&A 647, A59 (2021), Table 2.
 * https://arxiv.org/pdf/2101.12098#page=12
 * Model time is measured from closest approach. No present-day sky position.
 */
'use strict';
(function(root){
 const AU_KM=149597870.7, DAY_S=86400, YEAR=365.25;
 const TAU=2*Math.PI, P=16.0458*YEAR, a=0.124982*8274.9, e=0.884215;
 const b=a*Math.sqrt(1-e*e), n=TAU/P;
 function point(days){
  if(!Number.isFinite(days))throw new TypeError('time in days required');
  const M=n*(days-P*Math.round(days/P));
  // Bracket each Newton step. The derivative is bounded below by 1-e.
  let E=M,low=-Math.PI,high=Math.PI;
  for(let k=0;k<40;k++){
   const f=E-e*Math.sin(E)-M;
   if(Math.abs(f)<1e-14)break;
   if(f>0)high=E;else low=E;
   const candidate=E-f/(1-e*Math.cos(E));
   E=candidate>=low&&candidate<=high?candidate:(low+high)/2;
  }
  const s=Math.sin(E),c=Math.cos(E),denom=1-e*c;
  const x=a*(c-e),y=b*s;
  return {days,E,x,y,r:a*denom,v:Math.hypot(a*s,b*c)*n*AU_KM/(denom*DAY_S)};
 }
 const model=Object.freeze({P,a,e,b,year:YEAR,point});
 if(typeof module==='object'&&module.exports)module.exports=model;
 else root.VoidKepler=model;
})(globalThis);
