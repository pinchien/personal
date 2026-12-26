#!/usr/bin/env python3
"""Fail-closed GitHub Pages artifact staging, no repository-root upload."""
import json, shutil, sys
from pathlib import Path
root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path.cwd()
output=root/'_phase7_public'
if output.exists():shutil.rmtree(output)
output.mkdir()
# Explicitly approved production paths. Update after auditing actual V5 tree.
required=['index.html','insights/index.html','data/insights-manifest.json','data/knowledge/manifest.json']
allowed_dirs=['assets','insights','data','images','img','css','js','fonts','vendor']
allowed_root=['index.html','favicon.ico','robots.txt','sitemap.xml','manifest.webmanifest','404.html','CNAME']
for item in required:
 if not (root/item).is_file():raise SystemExit('Missing required public file: '+item)
for name in allowed_root:
 p=root/name
 if p.is_file():shutil.copy2(p,output/name)
for dirname in allowed_dirs:
 source=root/dirname
 if not source.exists():continue
 for file in source.rglob('*'):
  if not file.is_file():continue
  rel=file.relative_to(root)
  if any(x.startswith('.') or x in {'node_modules','tests','src','internal','preview','draft','__pycache__'} for x in rel.parts):continue
  if file.suffix.lower() not in {'.html','.css','.js','.json','.svg','.png','.jpg','.jpeg','.webp','.gif','.ico','.woff','.woff2','.ttf','.txt','.xml','.webmanifest'}:continue
  if 'preview' in file.name.lower() or 'internal' in file.name.lower() or 'draft' in file.name.lower():continue
  if file.suffix.lower()=='.json' and dirname!='data':continue
  target=output/rel;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(file,target)
# Data directory requires a strict per-file allowlist, not an extension-based copy.
shutil.rmtree(output/'data',ignore_errors=True)
files=['insights-manifest.json','featured-insights.json']
for f in files:
 p=root/'data'/f
 if p.exists():
  dest=output/'data'/f;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dest)
for p in (root/'data/knowledge').glob('*.json'):
 if p.name not in {'manifest.json','graph-nodes.json','graph-edges.json','search-index.json','recommendation-index.json','concepts.json'}:continue
 dest=output/'data/knowledge'/p.name;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,dest)
print('Staged public site:',output)
