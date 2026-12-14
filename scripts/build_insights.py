#!/usr/bin/env python3
"""Build public Insights index from Markdown using only Python standard library.
Git first-added commit date is the upload date; fallback to metadata uploaded_at for local builds.
"""
import datetime as dt
import json
import subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
CONTENT=ROOT/'content'; OUTPUT=ROOT/'data'/'insights-manifest.json'
TOPICS={'leadership','transformation','ai','governance'}

def parse(path):
    text=path.read_text(encoding='utf-8')
    if not text.startswith('---\n'): raise ValueError(f'{path}: missing frontmatter')
    _,header,body=text.split('---\n',2)
    meta={}
    for line in header.splitlines():
        if not line.strip(): continue
        if ':' not in line:raise ValueError(f'{path}: malformed metadata: {line}')
        k,v=line.split(':',1);meta[k.strip()]=v.strip().strip('"').strip("'")
    required=['id','code','topic','lang','title','summary','author','status']
    for k in required:
        if not meta.get(k):raise ValueError(f'{path}: missing {k}')
    if meta['topic'] not in TOPICS or meta['lang'] not in ('en','zh') or meta['status'] not in ('draft','published'):
        raise ValueError(f'{path}: invalid topic/lang/status')
    code=int(meta['code'])
    if code<0:raise ValueError('code must be non-negative')
    pub=meta.get('published_at','')
    if meta['status']=='published' and not pub:raise ValueError(f'{path}: published article needs published_at')
    if pub:dt.date.fromisoformat(pub)
    # GitHub Actions checks out full history. First add commit is the upload date.
    try:
        result=subprocess.run(['git','log','--follow','--diff-filter=A','--format=%as','--',str(path.relative_to(ROOT))],cwd=ROOT,capture_output=True,text=True,check=True)
        dates=[x for x in result.stdout.splitlines() if x.strip()]
        uploaded=dates[-1] if dates else ''
    except (subprocess.SubprocessError,ValueError):uploaded=''
    if not uploaded:uploaded=meta.get('uploaded_at','')
    if uploaded:dt.date.fromisoformat(uploaded)
    # Avoid fake upload date. Date stays blank when not in git history and not supplied.
    return {**meta,'code':code,'uploaded_at':uploaded,'body':body.strip()}

rows=[parse(p) for p in sorted(CONTENT.glob('**/*.md'))]
seen=set()
for a in rows:
    key=(a['topic'],a['id'],a['lang'])
    if key in seen:raise ValueError(f'duplicate article language: {key}')
    seen.add(key)
# Sort by larger code first, then newer first-added Git commit date, then stable slug.
rows.sort(key=lambda x:(-x['code'], -(dt.date.fromisoformat(x['uploaded_at']).toordinal() if x['uploaded_at'] else 0),x['id'],x['lang']))
OUTPUT.parent.mkdir(parents=True,exist_ok=True)
OUTPUT.write_text(json.dumps({'schema':1,'articles':rows},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f'Built {len(rows)} language variants -> {OUTPUT.relative_to(ROOT)}')
