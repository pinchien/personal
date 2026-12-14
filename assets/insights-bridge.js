/* Connect V4 homepage Insights cards and navigation to the standalone Insights hub. */
(() => {
  'use strict';
  const target=document.getElementById('app');if(!target)return;
  const link='insights/';
  document.addEventListener('click', e => {
    const btn=e.target.closest('#links button');
    if(btn && /^(Insights|專業觀點)$/i.test(btn.textContent.trim())){
      e.preventDefault();e.stopPropagation();
      location.href=link+'?lang='+(document.documentElement.lang.startsWith('zh')?'zh':'en');
    }
  }, true);
  function update(){
    const main=document.getElementById('app');
    const heading=[...main.querySelectorAll('h2')].find(x=>/Perspectives on Technology|科技、領導與企業轉型觀點/.test(x.textContent||''));
    if(!heading)return;
    const section=heading.closest('section');if(!section)return;
    const cards=section.querySelectorAll('article.card');
    const topics=['transformation','leadership','ai','governance'];
    cards.forEach((card,i)=>{
      if(card.dataset.insightsLinked)return;
      card.dataset.insightsLinked='1';
      card.style.cursor='pointer';
      card.setAttribute('tabindex','0');
      card.setAttribute('role','link');
      const go=()=>{location.href=link+'?lang='+(document.documentElement.lang.startsWith('zh')?'zh':'en')+'#/'+topics[i%topics.length]};
      card.addEventListener('click',go);
      card.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}});
      const note=document.createElement('div');note.style.cssText='font-size:12px;color:#987449;margin-top:14px';note.textContent=document.documentElement.lang.startsWith('zh')?'查看主題文章清單 →':'Explore topic articles →';card.appendChild(note);
    });
  }
  const observer=new MutationObserver(update);observer.observe(target,{childList:true});update();
})();
