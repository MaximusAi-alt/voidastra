(()=>{
 const params=new URLSearchParams(location.search);
 const query=params.get('q'),trail=!query&&params.get('trail')==='comets';
 if(!query&&!trail)return;
 // Reading links carry only the original Library context.
 for(const link of document.querySelectorAll('#ice-path a[data-story],a[href="library.html"],#back')){
  const story=link.hasAttribute('data-story');
  if(trail&&!story){link.setAttribute('href','library.html#paths');continue}
  const target=new URL(link.href);
  target.searchParams.set(trail?'trail':'q',trail?'comets':query.slice(0,100));
  link.setAttribute('href',target.pathname.split('/').pop()+target.search+(story?target.hash:'#chapters'));
 }
})();
