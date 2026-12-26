(() => {
  'use strict';
  let state = { selected: null, expanded: [], view: 'list', query: '' };
  let controller = null;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tr = (lang, en, zh) => lang === 'zh' ? zh : en;
  const colors = { Domain:'#264e73', Topic:'#14849b', Concept:'#7655b4', Article:'#a77830', Chunk:'#27815a' };
  const svgNS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs = {}) => { const el = document.createElementNS(svgNS, tag); Object.entries(attrs).forEach(([k,v]) => el.setAttribute(k,String(v))); return el; };
  function destroy() { controller?.abort(); controller = null; }
  async function mount(main, kind, lang) {
    destroy();
    controller = new AbortController();
    const signal = controller.signal;
    let drawId = 0;
    main.innerHTML = `<section class="kg-explorer"><a href="#/">← Insights</a><h1>${kind === 'assistant' ? tr(lang,'Knowledge Assistant','知識探索助手') : tr(lang,'Knowledge Graph Explorer','知識圖譜探索')}</h1><p>${tr(lang,'Published Insights search, not a generative AI answer.','已發布 Insights 搜尋，非生成式 AI 回答。')}</p><div class="kg-controls"><label>${tr(lang,'Search','搜尋')} <input id="kg-query" type="search"></label><button id="kg-go" type="button">${tr(lang,'Search','搜尋')}</button><a href="${kind === 'assistant' ? '#/knowledge-graph' : '#/knowledge'}">${kind === 'assistant' ? tr(lang,'Graph Explorer','知識圖譜') : tr(lang,'Knowledge Assistant','知識探索助手')}</a>${kind === 'graph' ? `<button id="kg-toggle" type="button">Graph / List</button><button id="kg-reset" type="button">↻ Reset</button>` : ''}</div><p id="kg-status" role="status" aria-live="polite"></p><div id="kg-results"></div></section>`;
    const result = main.querySelector('#kg-results');
    const status = main.querySelector('#kg-status');
    const input = main.querySelector('#kg-query');
    input.value = state.query;

    async function draw() {
      const id = ++drawId;
      try {
        const data = await window.V5KnowledgeService.load();
        if (signal.aborted || id !== drawId) return;
        if (kind === 'assistant') {
          const found = await window.V5KnowledgeService.search(state.query, lang);
          if (signal.aborted || id !== drawId) return;
          status.textContent = `${found.length} ${tr(lang,'results','筆結果')}`;
          result.innerHTML = found.map(r => `<article class="kg-card"><h2><a href="${esc(r.url)}">${esc(r.title)}</a></h2><p>${esc(r.summary)}</p><small>${esc(r.chunks?.[0]?.heading_path?.join(' / ') || r.topic)}</small></article>`).join('') || `<p>${tr(lang,'No matching published Insights.','沒有符合的已發布文章。')}</p>`;
          return;
        }
        const expanded = new Set(state.expanded);
        const nodes = data.nodes.filter(n => n.type !== 'Chunk' || expanded.has(n.source?.article_id ?? n.id.split(':chunk:')[0]));
        const query = state.query.toLocaleLowerCase();
        const rows = nodes.filter(n => !query || String(n.label).toLocaleLowerCase().includes(query)).slice(0,120);
        const visible = rows.slice(0,45);
        const isGraph = state.view === 'graph';
        const list = `<ul class="kg-nodes">${rows.map(n => `<li><button type="button" data-node-id="${esc(n.id)}" aria-expanded="${n.type === 'Article' ? expanded.has(n.id) : 'false'}">${esc(n.type)}: ${esc(n.label)}</button></li>`).join('')}</ul>`;
        result.innerHTML = (isGraph ? `<div class="kg-legend">${Object.entries(colors).map(([type,color]) => `<span><span class="kg-legend-dot"
      style="background-color:${color}"
      aria-hidden="true"></span>${esc(type)}</span>`).join('')}</div><div class="kg-graph"><svg id="kg-svg" viewBox="0 0 850 480" role="group" aria-label="${tr(lang,'Interactive knowledge relationships','互動式知識關聯圖')}"></svg></div><details class="kg-list-collapsible"><summary>${tr(lang,'Show Node List','顯示節點清單')} (${rows.length})</summary>${list}</details>` : list) + '<section id="kg-details"></section>';
        const panel = result.querySelector('#kg-details');

        async function details(node) {
          if (!node || signal.aborted || id !== drawId) return;
          panel.innerHTML = `<h2>${esc(node.label)}</h2><p>${esc(node.type)}</p>`;
          if (node.type === 'Article') {
            const related = await window.V5KnowledgeService.related(node.id, lang);
            if (signal.aborted || id !== drawId) return;
            panel.innerHTML += `<p><a href="${esc(node.url)}">${tr(lang,'Read article','閱讀文章')}</a></p>` + related.map(r => `<p><a href="${esc(r.url)}">${esc(r.title)}</a> · ${esc(r.reason)}</p>`).join('');
          }
          if (node.type === 'Chunk' && node.source) panel.innerHTML += `<p>${tr(lang,'Source lines','來源行數')} ${esc(node.source.line_start)}–${esc(node.source.line_end)}</p>`;
        }
        async function select(node) {
          if (!node || signal.aborted) return;
          state.selected = node.id;
          if (node.type === 'Article') {
            const at = state.expanded.indexOf(node.id);
            if (at >= 0) state.expanded.splice(at,1);
            else state.expanded.push(node.id);
            await draw();
            return;
          }
          await details(node);
          if (!signal.aborted && id === drawId) status.textContent = `${tr(lang,'Selected','已選取')} ${node.label}`;
        }
        result.querySelectorAll('[data-node-id]').forEach(button => button.addEventListener('click', () => select(rows.find(n => n.id === button.dataset.nodeId)), {signal}));

        if (isGraph) {
          const svg = result.querySelector('#kg-svg');
          const positions = new Map();
          visible.forEach((node,i) => { const angle = 2*Math.PI*i/Math.max(visible.length,1); positions.set(node.id,{x:425+310*Math.cos(angle),y:240+170*Math.sin(angle)}); });
          const viewportGroup = svgEl('g'); svg.append(viewportGroup);
          for (const edge of data.edges) {
            const a = positions.get(edge.from), b = positions.get(edge.to);
            if (a && b) viewportGroup.append(svgEl('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:'#81919e','stroke-opacity':'.5','stroke-width':1.5}));
          }
          visible.forEach(node => {
            const pos = positions.get(node.id);
            const group = svgEl('g',{class:'kg-svg-node',role:'button',tabindex:0,'aria-label':`${node.type}: ${node.label}`});
            const circle = svgEl('circle',{cx:pos.x,cy:pos.y,r:state.selected === node.id ? 11 : 9,fill:colors[node.type] || '#64748b',stroke:state.selected === node.id ? '#111827' : '#ffffff','stroke-width':2});
            const label = svgEl('text',{x:pos.x+14,y:pos.y+4,class:'kg-svg-label'});
            const short = String(node.label || '').replace(/\s+/g,' ');
            label.textContent = short.length > 24 ? short.slice(0,23)+'…' : short;
            const title = svgEl('title'); title.textContent = `${node.type}: ${node.label}`;
            group.append(circle,label,title);
            group.addEventListener('click',e => {e.stopPropagation();select(node);},{signal});
            group.addEventListener('keydown',e => {if(e.key === 'Enter' || e.key === ' '){e.preventDefault();select(node);}},{signal});
            viewportGroup.append(group);
          });
          let zoom=1,offsetX=0,offsetY=0,drag=null;
          const viewport=()=>svg.setAttribute('viewBox',`${offsetX} ${offsetY} ${850/zoom} ${480/zoom}`);
          svg.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.6,Math.min(3,zoom*(e.deltaY<0?1.1:.9)));viewport();},{passive:false,signal});
          svg.addEventListener('pointerdown',e=>{if(e.target.closest('.kg-svg-node'))return;drag={x:e.clientX,y:e.clientY,ox:offsetX,oy:offsetY};svg.setPointerCapture(e.pointerId);},{signal});
          svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect();offsetX=drag.ox-(e.clientX-drag.x)*850/zoom/r.width;offsetY=drag.oy-(e.clientY-drag.y)*480/zoom/r.height;viewport();},{signal});
          svg.addEventListener('pointerup',()=>{drag=null;},{signal});
          svg.addEventListener('pointercancel',()=>{drag=null;},{signal});
        }
        status.textContent = `${rows.length} ${tr(lang,'visible nodes','個可見節點')}`;
        const selectedNode = rows.find(n=>n.id === state.selected);
        if (selectedNode) await details(selectedNode);
      } catch(error) {
        if (!signal.aborted && id === drawId) { status.textContent = tr(lang,'Knowledge data unavailable.','知識資料無法載入。'); result.textContent = error.message; }
      }
    }
    main.querySelector('#kg-go').addEventListener('click',()=>{state.query=input.value.trim();draw();},{signal});
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){state.query=input.value.trim();draw();}},{signal});
    main.querySelector('#kg-toggle')?.addEventListener('click',()=>{state.view=state.view==='list'?'graph':'list';draw();},{signal});
    main.querySelector('#kg-reset')?.addEventListener('click',()=>{state={selected:null,expanded:[],view:state.view,query:''};input.value='';draw();},{signal});
    await draw();
  }
  window.V5KnowledgeUI={mount,destroy};
})();
