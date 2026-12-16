/* Insights V3 - isolated GitHub-style alert enhancement.
 * Supports quoted lines, multiline content, quoted blank lines, and clear termination.
 * Works on rendered .article-body, without changing insights.js.
 */
(() => {
  'use strict';
  const main = document.getElementById('main');
  if (!main) return;
  const TYPES = {
    NOTE: ['Note', '注意', '#0969da', '#eef5ff'],
    TIP: ['Tip', '建議', '#1a7f37', '#eef9f0'],
    IMPORTANT: ['Important', '重要', '#8250df', '#f5efff'],
    WARNING: ['Warning', '警告', '#9a6700', '#fff8e6'],
    CAUTION: ['Caution', '小心', '#cf222e', '#fff0f0']
  };
  const css = document.createElement('style');
  css.textContent = `.insights-md-alert{border-left:4px solid var(--alert-color);background:var(--alert-bg);border-radius:0 6px 6px 0;padding:16px 20px;margin:24px 0}.insights-md-alert__title{font-size:14px;font-weight:700;color:var(--alert-color);margin-bottom:8px}.insights-md-alert__body{color:#252525;font-size:16px;line-height:1.85;overflow-wrap:anywhere}.insights-md-alert__body p{margin:0 0 10px}.insights-md-alert__body p:last-child{margin-bottom:0}`;
  document.head.appendChild(css);

  // The existing Markdown renderer flattens consecutive > lines into a paragraph.
  // A separate quoted paragraph starts after an empty source line.
  function parseParagraph(node) {
    if (node.tagName !== 'P') return null;
    const text = (node.textContent || '').trim();
    const marker = text.match(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:\s+|$)/i);
    if (marker) return { kind:'start', type:marker[1].toUpperCase(), text:text.slice(marker[0].length).replace(/\s+>\s*/g,'\n').trim() };
    if (/^>\s*/.test(text)) return { kind:'continuation', text:text.replace(/^>\s*/, '').replace(/\s+>\s*/g,'\n').trim() };
    return null;
  }
  function addInline(target, text) {
    // Text nodes only, no unsafe HTML interpolation from Markdown.
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    for (const part of parts) {
      if (!part) continue;
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        const el=document.createElement('strong');el.textContent=part.slice(2,-2);target.appendChild(el);
      } else if (/^\*[^*]+\*$/.test(part)) {
        const el=document.createElement('em');el.textContent=part.slice(1,-1);target.appendChild(el);
      } else target.appendChild(document.createTextNode(part));
    }
  }
  function makeBox(type, paragraphs) {
    const spec=TYPES[type];
    const box=document.createElement('aside');box.className='insights-md-alert';box.setAttribute('role','note');
    box.style.setProperty('--alert-color',spec[2]);box.style.setProperty('--alert-bg',spec[3]);
    const title=document.createElement('div');title.className='insights-md-alert__title';
    title.textContent=(document.documentElement.lang||'').toLowerCase().startsWith('zh')?spec[1]:spec[0];
    const content=document.createElement('div');content.className='insights-md-alert__body';
    for(const paragraph of paragraphs){
      const p=document.createElement('p');
      const lines=paragraph.split('\n');
      lines.forEach((line,i)=>{if(i)p.appendChild(document.createElement('br'));addInline(p,line)});
      content.appendChild(p);
    }
    box.append(title,content);return box;
  }
  function transform() {
    const body=main.querySelector('.article-body');if(!body)return;
    const nodes=[...body.children];
    for(let i=0;i<nodes.length;i++){
      const first=parseParagraph(nodes[i]);
      if(!first || first.kind!=='start')continue;
      const consumed=[nodes[i]], paragraphs=[first.text];
      // Continue only while subsequent source blocks still begin with '>'.
      // The first ordinary paragraph, heading or list terminates the alert.
      for(let j=i+1;j<nodes.length;j++){
        const next=parseParagraph(nodes[j]);
        if(!next || next.kind!=='continuation')break;
        consumed.push(nodes[j]);paragraphs.push(next.text);
      }
      const box=makeBox(first.type,paragraphs);
      consumed[0].replaceWith(box);
      consumed.slice(1).forEach(node=>node.remove());
      i+=consumed.length-1;
    }
  }
  // The site replaces article markup during hash navigation or language changes.
  // A queued observer is safe: transformed boxes no longer match <p> alert starts.
  let queued=false;
  new MutationObserver(()=>{
    if(queued)return;
    queued=true;
    queueMicrotask(()=>{queued=false;transform()});
  }).observe(main,{childList:true,subtree:false});
  transform();
})();
