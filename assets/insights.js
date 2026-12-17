(()=>{'use strict';
const topics=[{id:'leadership',en:'Leadership',zh:'領導與人才發展',descEn:'People, collaboration and leading change.',descZh:'人才發展、跨國協作與變革領導。'},{id:'transformation',en:'Transformation',zh:'企業與數位轉型',descEn:'Strategy, change and sustainable execution.',descZh:'技術策略、組織變革與永續執行。'},{id:'ai',en:'AI & Innovation',zh:'人工智慧與創新',descEn:'Practical AI and measurable value.',descZh:'AI 實務應用與可衡量的價值。'},{id:'governance',en:'Business & Governance',zh:'商業管理與治理',descEn:'Accountability, risk and governance.',descZh:'商業責任、風險與企業治理。'}];
let language = new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en',
    articles = [],
    featuredConfig = null;
const main=document.getElementById('main'),langBtn=document.getElementById('langBtn'),homeLink=document.getElementById('homeLink');
const label=(en,zh)=>language==='zh'?zh:en;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(topic,id)=>'#/'+encodeURIComponent(topic)+(id?'/'+encodeURIComponent(id):'');
function route(){const parts=location.hash.replace(/^#\/?/,'').split('/').filter(Boolean).map(decodeURIComponent);return {topic:parts[0],id:parts[1]}}
function variants(topic){const map=new Map();articles.filter(a=>a.topic===topic).forEach(a=>{const old=map.get(a.id)||{};old[a.lang]=a;map.set(a.id,old)});return [...map.values()].map(pair=>pair[language]||pair.en||pair.zh).sort((a,b)=>b.code-a.code||(b.uploaded_at||'').localeCompare(a.uploaded_at||'')||a.id.localeCompare(b.id))}
function topicsPage(){
  const featuredApi = window.V5FeaturedInsights;
  const featuredItems = featuredApi && featuredConfig
    ? featuredApi.selectFeatured(featuredConfig, articles, language)
    : [];
  const featuredHtml = featuredApi
    ? featuredApi.renderFeatured(featuredItems, language)
    : '';
  main.innerHTML=`<section class="hero"><div class="eyebrow">${label('INSIGHTS & PERSPECTIVES','專業觀點與洞察')}</div><h1 class="serif">${label('Perspectives on Technology, Leadership & Transformation','科技、領導與企業轉型觀點')}</h1><p>${label('Explore four areas of strategic thinking.','探索四大專業主題。')}</p>
  </section>${featuredHtml}<div class="grid" style="margin-bottom:90px">
  ${topics.map((t,i)=>`<a class="topic" href="${link(t.id)}"><div class="eyebrow">0${i+1} / ${label('TOPIC','專業主題')}</div><h2 class="serif">${esc(label(t.en,t.zh))}</h2><p>${esc(label(t.descEn,t.descZh))}</p><div class="bottom"><span>${variants(t.id).length} ${label('articles','篇文章')}</span><span>${label('View list →','查看清單 →')}</span></div></a>`).join('')}</div>`}
function listPage(topic){const t=topics.find(x=>x.id===topic);if(!t){topicsPage();return}const items=variants(topic);main.innerHTML=`<a class="back" href="#/">← ${label('All topics','所有主題')}</a><section class="hero"><div class="eyebrow">${esc(label(t.en.toUpperCase(),t.zh))}</div><h1 class="serif">${esc(label(t.en,t.zh))}</h1><p>${esc(label(t.descEn,t.descZh))}</p><p class="muted">${label('Sorted by article code (descending), then upload date (newest first)','依文章編碼由大到小排序，同編碼依上傳日期由新到舊排序')}</p></section><div class="list">${items.map(a=>`<a class="row" href="${link(topic,a.id)}"><span class="pill">${a.status==='published'?label('PUBLISHED','已發表'):label('DRAFT · NOT PUBLISHED','草稿 · 尚未發表')}</span><h2 class="serif">${esc(a.title)}</h2><p>${esc(a.summary)}</p><div class="meta"><span>${label('Code','編碼')}: ${a.code}</span><span>${label('Uploaded','上傳日期')}: ${esc(a.uploaded_at||label('Not available','尚無資料'))}</span><span>${a.status==='published'?label('Published','發表日期')+': '+esc(a.published_at):label('Not published','尚未發表')}</span><span>${label('Views: Not available','瀏覽次數：尚無資料')}</span><span>→</span></div></a>`).join('')||`<div class="error">${label('No articles yet.','目前尚無文章。')}</div>`}</div>`}
function inline(text){return esc(text).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>')}
function markdown(src){const lines=src.split(/\r?\n/);let out=[],para=[],list=[];const flush=()=>{if(para.length){out.push('<p>'+inline(para.join(' '))+'</p>');para=[]}if(list.length){out.push('<ul>'+list.map(x=>'<li>'+inline(x)+'</li>').join('')+'</ul>');list=[]}};for(const line of lines){let m;if(!line.trim()){flush();continue}if((m=line.match(/^(#{1,4})\s+(.+)$/))){flush();let n=Math.min(m[1].length+1,5);out.push(`<h${n}>${inline(m[2])}</h${n}>`)}else if((m=line.match(/^[-*]\s+(.+)$/))){if(para.length)flush();list.push(m[1])}else{if(list.length)flush();para.push(line.trim())}}flush();return out.join('\n')}
function articlePage(topic,id){const a=variants(topic).find(x=>x.id===id);if(!a){listPage(topic);return}const t=topics.find(x=>x.id===topic);const isPublished=a.status==='published';main.innerHTML=`<a class="back" href="${link(topic)}">← ${label('Back to article list','返回文章清單')}</a><article class="article"><div class="eyebrow">${esc(label(t?.en.toUpperCase()||topic,t?.zh||topic))} · ${label('Code','編碼')} ${a.code}</div><h1 class="serif">${esc(a.title)}</h1><p class="lead">${esc(a.summary)}</p><p class="meta">${esc(a.author)} · ${label('Uploaded','上傳日期')}: ${esc(a.uploaded_at||label('Not available','尚無資料'))}${isPublished?' · '+label('Published','發表日期')+': '+esc(a.published_at):' · '+label('Editorial draft preview','編輯草稿預覽')}</p>${!isPublished?`<div class="notice">${label('DRAFT PREVIEW · This article is not published. Upload date is not publication date.','草稿預覽 · 此文章尚未正式發表，上傳日期不等於發表日期。')}</div>`:''}<div class="article-body">${markdown(a.body.replace(/^# .+\n?/,''))}</div>
<div class="share">
  <button id="copyLink" type="button">
    ${label('Copy article link','複製文章連結')}
  </button>

  <button id="shareArticle" type="button">
    ${label('Share article','分享文章')}
  </button>
</div>
<div class="related"><div class="eyebrow">${label('RELATED ARTICLES','相關文章')}</div>
${variants(topic)
  .filter(x =>
    x.id !== id &&
    x.status === 'published'
  )
  .slice(0, 3)
  .map(x => `
    <a href="${link(topic, x.id)}">
      ${esc(x.title)} →
    </a>
  `)
  .join('') || label(
    'No related articles yet.',
    '目前沒有其他相關文章。'
  )}
</div></article>`;
                               document.getElementById('copyLink').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);document.getElementById('copyLink').textContent=label('Copied','已複製')}catch{document.getElementById('copyLink').textContent=label('Copy from address bar','請從網址列複製')}})
                                // V5 Phase 5B - Native Article Sharing
                                const shareButton = document.getElementById('shareArticle');
                                
                                if (shareButton) {
                                  shareButton.addEventListener('click', async () => {
                                    const shareData = {
                                      title: a.title,
                                      text: a.summary,
                                      url: window.location.href
                                    };
                                
                                    if (typeof navigator.share === 'function') {
                                      try {
                                        await navigator.share(shareData);
                                        return;
                                      } catch (error) {
                                        // User canceled sharing. No fallback is needed.
                                        if (error.name === 'AbortError') return;
                                        console.warn('[V5] Native sharing failed:', error);
                                      }
                                    }
                                
                                    // Fallback: copy the article URL.
                                    try {
                                      await navigator.clipboard.writeText(shareData.url);
                                
                                      shareButton.textContent = label(
                                        'Link copied',
                                        '連結已複製'
                                      );
                                    } catch (error) {
                                      shareButton.textContent = label(
                                        'Copy link from address bar',
                                        '請從網址列複製連結'
                                      );
                                    }
                                  });
                                }
                               
                                // V5 Phase 5B - Article Table of Contents
                                  const tocApi = window.V5ArticleTOC;
                                  const article = main.querySelector('article.article');
                                  const articleBody = article?.querySelector('.article-body');
                                
                                  if (tocApi && article && articleBody) {
                                    const headings = tocApi.extractHeadings(articleBody);
                                
                                    if (headings.length > 0) {
                                      const tocHtml = tocApi.renderTOC(headings, language);
                                
                                      articleBody.insertAdjacentHTML('beforebegin', tocHtml);
                                
                                      tocApi.bindTOC(article);
                                    }
                                  }
                              }
function render() {
  document.documentElement.lang = language === 'zh' ? 'zh-TW' : 'en';
  langBtn.textContent = language === 'zh' ? 'EN' : '繁中';
  homeLink.textContent = label('← Back to website', '← 返回個人網站');

  const progressApi = window.V5ReadingProgress;
  const backToTopApi = window.V5BackToTop;

  // Clean up previous article tracking before DOM replacement.
  progressApi?.stopProgress();
  backToTopApi?.removeButton();

  const r = route();

  if (r.id) {
    articlePage(r.topic, r.id);
  } else if (r.topic) {
    listPage(r.topic);
  } else {
    topicsPage();
  }

  window.scrollTo(0, 0);

  // Start tracking only when an article is displayed.
  const article = main.querySelector('article.article');

  if (article && progressApi) {
    progressApi.startProgress(article);
  }
    if (article && backToTopApi) {
      backToTopApi.createButton(language);
    }
}

langBtn.addEventListener('click',()=>{language=language==='en'?'zh':'en';const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);render()});window.addEventListener('hashchange',render);
Promise.all([
  fetch('../data/insights-manifest.json').then(response => {
    if (!response.ok) {
      throw new Error('Insights manifest missing');
    }
    return response.json();
  }),

  fetch('../data/featured-insights.json')
    .then(response => {
      if (!response.ok) {
        throw new Error('Featured Insights configuration missing');
      }
      return response.json();
    })
    .catch(error => {
      console.warn('[V5] Featured Insights unavailable:', error);
      return { schema: 1, featured: [] };
    })
])
.then(([manifest, featured]) => {
  articles = manifest.articles || [];
  featuredConfig = featured;
  render();
})
.catch(error => {
  main.innerHTML = `<div class="error">${label(
    'Insights data is not built. Check GitHub Actions build step.',
    '文章資料尚未產生，請檢查 GitHub Actions 的建置步驟。'
  )}</div>`;
  console.error(error);
});
})();
