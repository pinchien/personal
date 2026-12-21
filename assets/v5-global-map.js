/* V5 Phase 4 revised: career-owned regions, grouped company panel, persistent selection. */
(() => {
  'use strict';
  const mounted = new WeakSet();
  const regionNames = () => window.V5GlobalRegions || {};
  const language = () => document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  const text = (en, zh) => language() === 'zh' ? zh : en;
  let selectedRegionId = 'US';
  function getEntries() {
    if (typeof jobs === 'undefined' || !Array.isArray(jobs)) return [];
    const regions = regionNames(), byRegion = new Map();
    jobs.forEach((row, index) => {
      if (!Array.isArray(row) || !Array.isArray(row[6]?.regions)) return;
      const meta = row[6];
      for (const code of new Set(meta.regions)) {
        if (!regions[code]) { console.warn('V5 Global Map: unknown region', code, meta.jobId || index); continue; }
        if (!byRegion.has(code)) byRegion.set(code, new Map());
        const companies = byRegion.get(code);
        const key = meta.companyId || `role-${meta.jobId || index}`;
        if (!companies.has(key)) companies.set(key, {name:meta.company?.[language()] || meta.company?.en || row[language()==='zh'?2:1], jobs:[]});
        companies.get(key).jobs.push({id:meta.jobId || String(index),period:row[0],title:row[language()==='zh'?2:1],description:row[language()==='zh'?4:3]});
      }
    });
    return [...byRegion].map(([code, companies]) => [code,[...companies.values()]])
      .sort((a,b)=>regions[a[0]][language()].localeCompare(regions[b[0]][language()]));
  }
  function el(tag,cls,value) {
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(value!==undefined)n.textContent=value;
    return n;
  }
  function init(host) {
    if(mounted.has(host)) return;
    mounted.add(host);
    const dictionary=regionNames(), entries=getEntries();
    // Taipei is a city marker, not a claimed CV collaboration location.
    if(dictionary.TPE && !entries.some(([code])=>code==='TPE')) entries.push(['TPE',[]]);
    const shell=el('div','v5-global'), left=el('div'), mobile=el('div','v5-global-regions');
    const map=el('div','v5-global-map');
    const img=el('img');img.src='assets/world-map.svg';img.alt=text('World map with collaboration markers','標示跨國合作地區的世界地圖');
    map.append(img);
    const panel=el('section','v5-global-panel');
    panel.setAttribute('aria-label',text('Collaboration details','合作經歷詳情'));
    const status=el('p','v5-global-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const note=el('p','v5-global-note',text('Cross-border collaboration does not imply formal line management of overseas teams.','跨國合作不代表對海外團隊具有正式直線管理權限。'));
    let selected=entries.some(([code])=>code===selectedRegionId)?selectedRegionId:entries[0]?.[0];
    let expanded=null;
    const controls=new Map();
    function paintPanel() {
      panel.replaceChildren();
      if(!selected) {panel.append(el('p','',text('No collaboration locations listed.','目前沒有合作地區資料。')));return;}
      const companies=entries.find(([code])=>code===selected)?.[1] || [];
      const title=dictionary[selected][language()];
      panel.append(el('h3','',title));
      if(dictionary[selected].markerOnly){panel.append(el('p','',text('Taipei location marker. No CV collaboration has been assigned to this city.','台北位置標記，目前未將任何職涯合作經歷指定至此城市。')));return;}
      panel.append(el('p','',text(`${companies.length} company / experience group(s)`,`${companies.length} 個公司／經歷群組`)));
      companies.forEach((company,index)=>{
        const button=el('button','v5-global-company',company.name);
        button.type='button';button.setAttribute('aria-expanded',String(expanded===index));
        const detail=el('div','v5-global-company-detail');
        detail.hidden=expanded!==index;
        company.jobs.forEach(job=>{
          const item=el('article','v5-global-role');
          item.append(el('small','',job.period),el('h4','',job.title),el('p','',job.description));
          detail.append(item);
        });
        button.addEventListener('click',()=>{
          expanded=expanded===index?null:index;
          paintPanel();
          panel.querySelectorAll('.v5-global-company')[index]?.focus();
        });
        button.addEventListener('keydown',event=>{
          if(event.key==='Escape'&&expanded!==null){event.preventDefault();expanded=null;paintPanel();panel.querySelectorAll('.v5-global-company')[index]?.focus();}
        });
        panel.append(button,detail);
      });
    }
    function choose(code) {
      selected=code;selectedRegionId=code;expanded=null;
      controls.forEach((buttons,key)=>buttons.forEach(button=>button.setAttribute('aria-pressed',String(key===code))));
      paintPanel();
      status.textContent=text(`${dictionary[code].en} selected`,`已選取${dictionary[code].zh}`);
    }
    entries.forEach(([code])=>{
      const region=dictionary[code],label=region[language()];
      const pin=el('button','v5-global-pin');pin.type='button';pin.title=label;pin.setAttribute('aria-label',label);
      if(region.markerOnly)pin.classList.add('v5-global-city-pin');
      pin.style.left=`${(region.lon+180)/360*100}%`;
      pin.style.top=`${(90-region.lat)/180*100}%`;
      pin.addEventListener('click',()=>choose(code));map.append(pin);
      const listButton=el('button','v5-global-region',label);
      if(region.markerOnly)listButton.classList.add('v5-global-city-region');listButton.type='button';
      listButton.addEventListener('click',()=>choose(code));mobile.append(listButton);
      controls.set(code,[pin,listButton]);
    });
    left.append(mobile,map,note);shell.append(left,panel);
    host.replaceChildren(shell,status);
    if(selected)choose(selected);else paintPanel();
  }
  function register() {
    if(!window.V5Lifecycle?.register){console.warn('V5 Global Map requires V5Lifecycle');return;}
    window.V5Lifecycle.register('global-map','#app .v5-global-root',init);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',register,{once:true});else register();
})();
