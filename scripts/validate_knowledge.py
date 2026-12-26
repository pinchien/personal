#!/usr/bin/env python3
import json,sys
from pathlib import Path
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path.cwd()
p=root/'data/knowledge';meta=json.loads((p/'manifest.json').read_text(encoding='utf-8'))
for name in meta['files']:
 d=json.loads((p/name).read_text(encoding='utf-8'))
 for key in ['build_id','source_revision','schema_version']:
  assert d[key]==meta[key],f'version mismatch {name}'
manifest=json.loads((root/'data/insights-manifest.json').read_text(encoding='utf-8'))
from datetime import datetime,timezone,date
for a in manifest['articles']:
 assert a['status']=='published' and date.fromisoformat(a['published_at'])<=datetime.now(timezone.utc).date(),'nonpublic article'
allowed={(a['topic'],a['id'],a['lang']) for a in manifest['articles']}
for item in json.loads((p/'search-index.json').read_text(encoding='utf-8'))['items']:
 assert tuple(item['id'].split(':')[1:4]) in allowed,'orphan search entry'
print('PASS: public-only and consistent knowledge version')
