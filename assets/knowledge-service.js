(() => {
'use strict';
const base='../data/knowledge/'; let cache=null;
async function load(){
 if(cache)return cache;
 const names=['manifest','graph-nodes','graph-edges','search-index','recommendation-index','concepts'];
 const all=await Promise.all(names.map(async n=>{const r=await fetch(base+n+'.json',{cache:'no-store'});if(!r.ok)throw Error('Knowledge data unavailable: '+n);return r.json()}));
 const [manifest,...parts]=all;
 for(const part of parts)for(const key of ['build_id','source_revision','schema_version'])if(part[key]!==manifest[key])throw Error('Knowledge dataset version mismatch');
 if(!parts.every(x=>Array.isArray(x.items)))throw Error('Invalid knowledge dataset');
 cache={manifest,nodes:parts[0].items,edges:parts[1].items,search:parts[2].items,recommend:parts[3].items,concepts:parts[4].items};return cache;
}
const norm=s=>String(s||'').normalize('NFKC').toLocaleLowerCase();
function dedupe(rows,lang){const map=new Map();for(const row of rows){const old=map.get(row.canonical_id);if(!old||row.lang===lang)map.set(row.canonical_id,row)}return [...map.values()]}
function score(row,terms){let total=0;for(const term of terms){if(norm(row.title).includes(term))total+=8;if(norm(row.summary).includes(term))total+=3;if(row.chunks.some(c=>norm(c.text).includes(term)))total+=1}return total}
async function search(query,lang){const q=norm(query).trim();if(!q)return [];const terms=q.split(/\s+/);return dedupe((await load()).search.map(r=>({...r,score:score(r,terms)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score||(a.lang===lang?-1:1)),lang)}
async function related(id,lang){
 const d=await load(),row=d.search.find(x=>x.id===id);if(!row)return [];
 const links=d.recommend.filter(x=>x.source_article_id===id).sort((a,b)=>b.score-a.score);
 const matches=links.map(link=>{const item=d.search.find(x=>x.id===link.article_id);return item?{...item,reason:link.reason,evidence:link.evidence,score:link.score}:null}).filter(Boolean);
 return dedupe(matches,lang).slice(0,5);
}
window.V5KnowledgeService={load,search,related};
})();
