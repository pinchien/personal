import importlib.util, json, tempfile, unittest, os
from pathlib import Path
from datetime import datetime,timezone,timedelta
HERE=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('builder',HERE/'scripts/build_knowledge.py')
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)
os.environ['PHASE7_TEST_FALLBACK']='1'
class Phase7Tests(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name);(self.root/'data').mkdir()
 def tearDown(self):self.temp.cleanup()
 def write(self,rows):
  (self.root/'data/insights-manifest.json').write_text(json.dumps({'schema':1,'articles':rows}),encoding='utf-8')
 def article(self,**kwargs):
  return dict(topic='ai',id='test',lang='zh',status='published',published_at='2020-01-01',title='Test',summary='Test summary',body='# Test\n\nSome text.',**kwargs)
 def test_published_build(self):
  self.write([self.article()]);self.assertEqual(builder.build(self.root),1)
  m=json.loads((self.root/'data/knowledge/manifest.json').read_text());self.assertEqual(len(m['files']),5)
 def test_draft_rejected(self):
  a=self.article();a['status']='draft';self.write([a]);self.assertRaises(ValueError,builder.build,self.root)
 def test_future_rejected(self):
  a=self.article();a['published_at']=(datetime.now(timezone.utc).date()+timedelta(days=3)).isoformat();self.write([a]);self.assertRaises(ValueError,builder.build,self.root)
 def test_verified_concept_edges(self):
  a=self.article();b=dict(a,id='second',title='Second',lang='en')
  self.write([a,b])
  (self.root/'data/knowledge-concepts-source.json').write_text(json.dumps({'concepts':[{'id':'verified','label':'Verified','articles':[{'topic':'ai','id':'test'},{'topic':'ai','id':'second'}]}]}))
  builder.build(self.root)
  edges=json.loads((self.root/'data/knowledge/graph-edges.json').read_text())['items']
  self.assertTrue(any(e['type']=='supported_by' for e in edges))
  rec=json.loads((self.root/'data/knowledge/recommendation-index.json').read_text())['items']
  self.assertTrue(rec)
 def test_unpublished_concept_reference_rejected(self):
  self.write([self.article()])
  (self.root/'data/knowledge-concepts-source.json').write_text(json.dumps({'concepts':[{'id':'bad','label':'Bad','articles':[{'topic':'ai','id':'missing'}]}]}))
  self.assertRaises(ValueError,builder.build,self.root)
 def test_chunk_source(self):
  self.write([self.article()]);builder.build(self.root)
  nodes=json.loads((self.root/'data/knowledge/graph-nodes.json').read_text())['items'];self.assertTrue(any(n['type']=='Chunk' and n['source']['line_start']>0 for n in nodes))
if __name__=='__main__':unittest.main()
