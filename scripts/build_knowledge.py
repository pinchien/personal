#!/usr/bin/env python3
"""Public-only static knowledge index from the already validated public manifest."""
import json, re, hashlib, argparse, subprocess, os
from pathlib import Path
from datetime import datetime, timezone, date
ROOT=Path(__file__).resolve().parents[1]
def tokens(body):
    # Preserve original source text and heading context; skip fenced code and embeds.
    heading=[]; chunks=[]; block=[]; start=1; fence=False
    def flush(end):
        nonlocal block,start
        text='\n'.join(block).strip()
        if text and not text.startswith(('![[','<iframe')):
            chunks.append({'heading_path':heading[:], 'line_start':start,'line_end':end,'text':text[:2400]})
        block=[]
    for n,line in enumerate(body.splitlines(),1):
        if re.match(r'^\s*(```|~~~)',line):
            flush(n-1);fence=not fence;continue
        if fence:continue
        m=re.match(r'^(#{1,6})\s+(.+?)\s*#*$',line)
        if m:
            flush(n-1); level=len(m[1]);heading[:]=heading[:level-1]+[m[2].strip()];continue
        if not line.strip():flush(n-1);continue
        if not block:start=n
        block.append(line)
        if len('\n'.join(block))>1800:flush(n)
    flush(len(body.splitlines()))
    return chunks

def extract_tokens(root, body):
    if os.environ.get('PHASE7_TEST_FALLBACK') == '1':
        return tokens(body)
    script=root/'scripts/knowledge_markdown_tokens.mjs'
    result=subprocess.run(['node',str(script)],input=body,text=True,capture_output=True,cwd=root)
    if result.returncode!=0:
        raise RuntimeError('Markdown-it token adapter failed: '+result.stderr[-1000:])
    return json.loads(result.stdout)

def build(root=ROOT):
    source=root/'data/insights-manifest.json'
    manifest=json.loads(source.read_text(encoding='utf-8'))
    if manifest.get('schema')!=1 or not isinstance(manifest.get('articles'),list):raise ValueError('invalid public manifest')
    now=datetime.now(timezone.utc).date(); articles=manifest['articles']
    for a in articles:
        if a.get('status')!='published':raise ValueError('nonpublished item in public manifest')
        d=date.fromisoformat(a['published_at'])
        if d>now:raise ValueError('future-dated item in public manifest')
    digest=hashlib.sha256(source.read_bytes()).hexdigest()[:16]
    version={'schema_version':1,'build_id':digest,'source_revision':digest}
    nodes=[];edges=[];search=[];recommend=[];concepts={}
    for a in articles:
        aid=f"article:{a['topic']}:{a['id']}:{a['lang']}";tid='topic:'+a['topic'];did='domain:insights'
        nodes.extend([{'id':did,'type':'Domain','label':'Insights'},{'id':tid,'type':'Topic','label':a['topic']},{'id':aid,'type':'Article','label':a['title'],'lang':a['lang'],'url':f"#/{a['topic']}/{a['id']}"}])
        edges.extend([{'from':did,'to':tid,'type':'contains'},{'from':tid,'to':aid,'type':'contains'}])
        chunks=extract_tokens(root,a.get('body',''))
        for i,c in enumerate(chunks):
            cid=f'{aid}:chunk:{i}';nodes.append({'id':cid,'type':'Chunk','label':c['text'][:90],'source':{'article_id':aid,'line_start':c['line_start'],'line_end':c['line_end'],'heading_path':c['heading_path']}})
            edges.append({'from':aid,'to':cid,'type':'contains','evidence':cid})
        search.append({'id':aid,'canonical_id':f"{a['topic']}:{a['id']}",'topic':a['topic'],'lang':a['lang'],'title':a['title'],'summary':a['summary'],'url':f"#/{a['topic']}/{a['id']}",'chunks':[{'text':c['text'],'heading_path':c['heading_path'],'line_start':c['line_start']} for c in chunks]})
    # Curated concepts are optional; never infer unverified semantic links.
    concept_path=root/'data/knowledge-concepts-source.json'
    if concept_path.exists():
        source_concepts=json.loads(concept_path.read_text(encoding='utf-8'))
        for entry in source_concepts.get('concepts',[]):
            key=entry['id']
            if not re.fullmatch(r'[A-Za-z0-9_-]+',key):raise ValueError('Invalid concept ID')
            cid='concept:'+key
            concepts[cid]={'id':cid,'type':'Concept','label':entry['label'],'aliases':entry.get('aliases',[])}
            nodes.append(concepts[cid])
            for ref in entry.get('articles',[]):
                # Only attach to articles in the public manifest.
                matches=[a for a in articles if a['topic']==ref['topic'] and a['id']==ref['id']]
                if not matches:raise ValueError('Concept references unpublished or missing article')
                for a in matches:
                    aid=f"article:{a['topic']}:{a['id']}:{a['lang']}"
                    edges.append({'from':cid,'to':aid,'type':'supported_by','evidence':aid})
    # Build deterministic recommendations from evidence-backed shared concepts.
    article_concepts={}
    for e in edges:
        if e['type']=='supported_by':article_concepts.setdefault(e['to'],set()).add(e['from'])
    for row in search:
        peers=[]
        for candidate in search:
            if candidate['canonical_id']==row['canonical_id']:continue
            overlap=article_concepts.get(row['id'],set()) & article_concepts.get(candidate['id'],set())
            if overlap:
                peers.append({'article_id':candidate['id'],'source_article_id':row['id'],'score':len(overlap)*10,'reason':'Shared verified concepts','evidence':sorted(overlap)})
        recommend.extend(sorted(peers,key=lambda x:(-x['score'],x['article_id']))[:5])
    unique_nodes={n['id']:n for n in nodes};unique_edges={(e['from'],e['to'],e['type']):e for e in edges}
    output=root/'data/knowledge';output.mkdir(parents=True,exist_ok=True)
    files={'graph-nodes.json':list(unique_nodes.values()),'graph-edges.json':list(unique_edges.values()),'search-index.json':search,'recommendation-index.json':recommend,'concepts.json':list(concepts.values())}
    for name,items in files.items():
        (output/name).write_text(json.dumps({**version,'items':items},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (output/'manifest.json').write_text(json.dumps({**version,'files':list(files)},indent=2)+'\n',encoding='utf-8')
    return len(search)
if __name__=='__main__':print('Published variants:',build())
