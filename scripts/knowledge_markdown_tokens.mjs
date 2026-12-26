/** Build-time Markdown token extraction using the existing markdown-it 15.1.0 dependency. */
import fs from 'node:fs';
import MarkdownIt from 'markdown-it';
import footnote from 'markdown-it-footnote';
import taskLists from 'markdown-it-task-lists';
import { full as emoji } from 'markdown-it-emoji';
const source=fs.readFileSync(0,'utf8');
const md=new MarkdownIt({html:false,linkify:true,typographer:true}).use(footnote).use(taskLists).use(emoji);
const tokens=md.parse(source,{}),chunks=[];let headings=[],headingLevel=0;
function plain(token){if(!token)return '';if(token.children)return token.children.map(x=>x.content||'').join('');return token.content||''}
function cleanContainerAlert(token) {
  if (token.type !== 'inline') {
    return null;
  }

  const source = token.content.trim();

  const match = source.match(
    /^:::(NOTE|TIP|IMPORTANT|WARNING|CAUTION)[ \t]*\r?\n([\s\S]*?)\r?\n:::[ \t]*$/i
  );

  if (!match) {
    return null;
  }

  return match[2].trim();
}
for(let i=0;i<tokens.length;i++){
 const t=tokens[i];
 if(t.type==='heading_open'){
  const level=Number(t.tag.slice(1));const title=plain(tokens[i+1]).trim();headings=headings.slice(0,level-1);headings[level-1]=title;headingLevel=level;continue;
 }
 if(!['inline','fence','code_block','html_block'].includes(t.type))continue;
 if(t.type==='inline'&&i>0&&tokens[i-1].type==='heading_open')continue;
 if(t.type==='html_block')continue;
 const containerContent = cleanContainerAlert(t);

const content = (
  containerContent !== null
    ? containerContent
    : plain(t)
).trim();

if (!content) continue;
 const lines=t.map||[0,0];
 chunks.push({heading_path:headings.filter(Boolean),line_start:lines[0]+1,line_end:lines[1],text:content.slice(0,2400),token_type:t.type});
}
process.stdout.write(JSON.stringify(chunks));
