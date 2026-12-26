(() => {
'use strict';
let state={selected:null,expanded:[],view:'list',query:''},controller=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&quot;'}[c]));
const tr=(lang,en,zh)=>lang==='zh'?zh:en;
function destroy(){controller?.abort();controller=null}
async function mount(main,kind,lang){
 destroy();controller=new AbortController();const signal=controller.signal;
 main.innerHTML=`<section class="kg-explorer"><a href="#/">← Insights</a><h1>${kind==='assistant'?tr(lang,'Knowledge Assistant','知識探索助手'):tr(lang,'Knowledge Graph Explorer','知識圖譜探索')}</h1><p>${tr(lang,'Published Insights search, not a generative AI answer.','已發布 Insights 搜尋，非生成式 AI 回答。')}</p><div class="kg-controls"><label>${tr(lang,'Search','搜尋')} <input id="kg-query" type="search"></label><button id="kg-go" type="button">${tr(lang,'Search','搜尋')}</button><a href="${kind==='assistant'?'#/knowledge-graph':'#/knowledge'}">${kind==='assistant'?'Graph Explorer':'Knowledge Assistant'}</a>${kind==='graph'?'<button id="kg-toggle" type="button">Graph / List</button><button id="kg-reset" type="button" aria-label="Reset graph">↻ Reset</button>':''}</div><p id="kg-status" role="status" aria-live="polite"></p><div id="kg-results"></div></section>`;
 const result=main.querySelector('#kg-results'),status=main.querySelector('#kg-status'),input=main.querySelector('#kg-query');input.value=state.query;
 let drawId=0;
 async function showDetails(node, panel, id) {
  if (!node || !panel) return;

  panel.innerHTML = `
    <h2>${esc(node.label)}</h2>
    <p>${esc(node.type)}</p>
  `;

  if (node.type === 'Article') {
    const related =
      await window.V5KnowledgeService.related(
        node.id,
        lang
      );

    if (signal.aborted || id !== drawId) {
      return;
    }

    panel.innerHTML += `
      <p><a href="${node.url}">Read article</a></p>
    `;

    panel.innerHTML += related.map(r => `
      <p>
        <a href="${r.url}">${esc(r.title)}</a>
        · ${esc(r.reason)}
      </p>
    `).join('');
  }

  if (node.type === 'Chunk' && node.source) {
    panel.innerHTML += `
      <p>
        Source lines
        ${node.source.line_start}–
        ${node.source.line_end}
      </p>
    `;
  }
}
 async function draw(){const id=++drawId;try{
  const d=await window.V5KnowledgeService.load();if(signal.aborted||id!==drawId)return;
  if(kind==='assistant'){
   const rows=await window.V5KnowledgeService.search(state.query,lang);if(signal.aborted||id!==drawId)return;
   status.textContent=rows.length+' results';result.innerHTML=rows.map(r=>`<article class="kg-card"><h2><a href="${r.url}">${esc(r.title)}</a></h2><p>${esc(r.summary)}</p><small>${esc(r.chunks[0]?.heading_path.join(' / ')||r.topic)}</small></article>`).join('')||'<p>No matching published Insights.</p>';return;
  }
  const expandedArticles = new Set(state.expanded);

const nodes = d.nodes.filter(node => {
  if (node.type !== "Chunk") {
    return true;
  }

  const articleId =
    node.source?.article_id ??
    node.id.split(":chunk:")[0];

  return expandedArticles.has(articleId);
});
  const rows=nodes.filter(n=>!state.query||n.label.toLowerCase().includes(state.query.toLowerCase())).slice(0,120);
  const selected=state.selected;
  const list=`<ul class="kg-nodes">${rows.map((n,i)=>`<li><button type="button" data-index="${i}">${esc(n.type)}: ${esc(n.label)}</button></li>`).join('')}</ul>`;
  result.innerHTML=(state.view==='graph'?'<div class="kg-graph" aria-label="Graph overview"><svg id="kg-svg" viewBox="0 0 850 480" role="img" aria-label="Knowledge relationships"></svg></div>':'')+list+'<section id="kg-details"></section>';
  if(state.view==='graph'){
   const svg=result.querySelector('#kg-svg'),ns='http://www.w3.org/2000/svg';
   const visible=rows.slice(0,45),positions=new Map();visible.forEach((n,i)=>{const angle=2*Math.PI*i/Math.max(visible.length,1);positions.set(n.id,{x:425+320*Math.cos(angle),y:240+180*Math.sin(angle)})});
   for(const edge of d.edges){const a=positions.get(edge.from),b=positions.get(edge.to);if(!a||!b)continue;const line=document.createElementNS(ns,'line');for(const [k,v] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'currentColor','stroke-opacity':'.25'}))line.setAttribute(k,v);svg.append(line)}
   let zoom=1,offsetX=0,offsetY=0,drag=null;
   function viewport(){svg.setAttribute('viewBox',`${offsetX} ${offsetY} ${850/zoom} ${480/zoom}`)}
   svg.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.6,Math.min(3,zoom*(e.deltaY<0?1.1:.9)));viewport()},{passive:false,signal});
   svg.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY};svg.setPointerCapture(e.pointerId)},{signal});
   svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect();offsetX=drag.ox-(e.clientX-drag.x)*850/zoom/r.width;offsetY=drag.oy-(e.clientY-drag.y)*480/zoom/r.height;viewport()},{signal});
   svg.addEventListener('pointerup',()=>{drag=null},{signal});
   for(const n of visible){const pos=positions.get(n.id),circle=document.createElementNS(ns,'circle');for(const [k,v] of Object.entries({cx:pos.x,cy:pos.y,r:n.id===selected?10:6,fill:n.type==='Article'?'#ae8858':'#417d9a'}))circle.setAttribute(k,v);const title=document.createElementNS(ns,'title');title.textContent=n.label;circle.append(title);svg.append(circle)}
  }
  status.textContent=rows.length+' visible nodes';
  const selectedNode = rows.find(
  node => node.id === state.selected
);

if (selectedNode) {
  const panel = result.querySelector('#kg-details');

  await showDetails(selectedNode, panel, id);

  if (signal.aborted || id !== drawId) {
    return;
  }
}
  result.querySelectorAll('[data-index]').forEach(button => {
  button.addEventListener('click', async () => {
    const node = rows[Number(button.dataset.index)];

    if (!node) return;

    state.selected = node.id;

    if (node.type === 'Article') {
      const index = state.expanded.indexOf(node.id);

      if (index >= 0) {
        state.expanded.splice(index, 1);
      } else {
        state.expanded.push(node.id);
      }

      await draw();
      return;
    }

    const panel = result.querySelector('#kg-details');

    await showDetails(node, panel, id);

    if (!signal.aborted && id === drawId) {
      status.textContent = 'Selected ' + node.label;
    }
  }, { signal });
});
 }catch(e){if(!signal.aborted&&id===drawId){status.textContent=tr(lang,'Knowledge data unavailable.','知識資料無法載入。');result.textContent=e.message}}}
 main.querySelector('#kg-go').addEventListener('click',()=>{state.query=input.value.trim();draw()},{signal});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){state.query=input.value.trim();draw()}},{signal});
 main.querySelector('#kg-toggle')?.addEventListener('click',()=>{state.view=state.view==='list'?'graph':'list';draw()},{signal});
 main.querySelector('#kg-reset')?.addEventListener('click',()=>{state={selected:null,expanded:[],view:state.view,query:''};input.value='';draw()},{signal});
 await draw();
}
window.V5KnowledgeUI={mount,destroy};
})();
