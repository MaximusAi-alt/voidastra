// Carry only the original Library question into the neighbouring articles.
(() => {
 const back=document.getElementById('back');
 if(!back)return;
 const query=new URL(back.href).searchParams.get('q');
 if(!query)return;
 for(const link of document.querySelectorAll('#related .pair-step')){
  const url=new URL(link.href);
  url.searchParams.set('q',query);
  link.href=url.href;
 }
})();
