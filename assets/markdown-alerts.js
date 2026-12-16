/* Insights Markdown Alerts V3: standalone adapter for the existing lightweight parser. */
(() => {
  'use strict';
  const main = document.getElementById('main');
  if (!main) return;
  const types = {
    NOTE: ['Note','注意','#0969da','#eef5ff'],
    TIP: ['Tip','建議','#1a7f37','#eef9f0'],
    IMPORTANT: ['Important','重要','#8250df','#f5efff'],
    WARNING: ['Warning','警告','#9a6700','#fff8e6'],
    CAUTION: ['Caution','小心','#cf222e','#fff0f0']
  };
  const css = document.createElement('style');
  css.textContent = '.insights-md-alert{border-left:4px solid var(--alert-color);background:var(--alert-bg);border-radius:0 6px 6px 0;padding:16px 20px;margin:24px 0}.insights-md-alert__title{font-size:14px;font-weight:700;color:var(--alert-color);margin-bottom:8px}.insights-md-alert__body{font-size:16px;line-height:1.85;color:#252525;overflow-wrap:anywhere}.insights-md-alert__body p{margin:0 0 10px}.insights-md-alert__body p:last-child{margin-bottom:0}';
  document.head.appendChild(css);

  function parse(node) {
    if (node.tagName !== 'P') return null;
    const text = (node.textContent || '').trim();
    // Accept > [!TIP], [!TIP], and whitespace collapsed by the current Markdown parser.
    const marker = text.match(/^(?:>\s*)?\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?=\s|$)/i);
    if (marker) return { kind:'start', type:marker[1].toUpperCase(), body:text.slice(marker[0].length).replace(/\s+>\s*/g,'\n').trim() };
    if (/^>\s*/.test(text)) return {kind:'continuation',body:text.replace(/^>\s*/,'').replace(/\s+>\s*/g,'\n').trim()};
    return null;
  }
  function addText(container, value) {
    const parts = value.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    for (const part of parts) {
      if (!part) continue;
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        const b=document.createElement('strong');b.textContent=part.slice(2,-2);container.appendChild(b);
      } else if (/^\*[^*]+\*$/.test(part)) {
        const em=document.createElement('em');em.textContent=part.slice(1,-1);container.appendChild(em);
      } else container.appendChild(document.createTextNode(part));
    }
  }
  function makeBox(type, paragraphs) {
    const c=types[type];
    const box=document.createElement('aside');box.className='insights-md-alert';box.setAttribute('role','note');
    box.style.setProperty('--alert-color',c[2]);box.style.setProperty('--alert-bg',c[3]);
    const title=document.createElement('div');title.className='insights-md-alert__title';
    title.textContent=document.documentElement.lang.toLowerCase().startsWith('zh')?c[1]:c[0];
    const body=document.createElement('div');body.className='insights-md-alert__body';
    for(const paragraph of paragraphs){
      const p=document.createElement('p');
      paragraph.split('\n').forEach((line,i)=>{if(i)p.appendChild(document.createElement('br'));addText(p,line)});
      body.appendChild(p);
    }
    box.append(title,body);return box;
  }
  function transform() {
    const body=main.querySelector('.article-body');if(!body)return;
    const nodes=[...body.children];
    for(let i=0;i<nodes.length;i++){
      const first=parse(nodes[i]);if(!first||first.kind!=='start')continue;
      const consumed=[nodes[i]], paragraphs=[first.body];
      for(let j=i+1;j<nodes.length;j++){
        const next=parse(nodes[j]);
        if(!next||next.kind!=='continuation')break;
        consumed.push(nodes[j]);paragraphs.push(next.body);
      }
      const box=makeBox(first.type,paragraphs);
      consumed[0].replaceWith(box);consumed.slice(1).forEach(n=>n.remove());
      i+=consumed.length-1;
    }
  }
  // Handles navigation and re-rendering without touching insights.js.
  let pending=false;
  new MutationObserver(()=>{
    if(pending)return;
    pending=true;
    queueMicrotask(()=>{pending=false;transform()});
  }).observe(main,{childList:true,subtree:false});
  transform();
})();
