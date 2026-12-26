/* Insights V3: local-only article open counts. Does not modify insights.js. */
(() => {
  'use strict';
  const main = document.getElementById('main');
  if (!main) return;
  const prefix = 'insights_views_';
  let lastRoute = null;

  function route() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (parts.length < 2) return null;
    try { return { topic: decodeURIComponent(parts[0]), id: decodeURIComponent(parts[1]) }; }
    catch { return null; }
  }
  function currentLanguage() {
    return document.documentElement.lang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }
  function findArticle() {
    const r = route();
    if (!r || !main.querySelector('.article')) return null;
    const codeText = main.querySelector('.article .eyebrow')?.textContent || '';
    const match = codeText.match(/(?:Code|編碼)\s*(\d+)/i);
    if (!match) return null;
    return { code: match[1], lang: currentLanguage(), route: r.topic + '/' + r.id };
  }
  function countArticleOpen() {
    const a = findArticle();
    if (!a) {
      if (!route()) lastRoute = null;
      else if (main.querySelector('.list')) lastRoute = null;
      return;
    }
    // Same article, even after language switch or re-render, counts only once.
    if (lastRoute === a.route) return;
    lastRoute = a.route;
    const key = prefix + a.code;
    //const key = prefix + a.code + '_' + a.lang;
    try {
      const previous = Number(localStorage.getItem(key)) || 0;
      localStorage.setItem(key, String(Math.max(0, previous) + 1));
    } catch (err) { console.warn('Local view count unavailable:', err); }
  }
  function updateList() {
    const list = main.querySelector('.list');
    if (!list) return;
    const lang = currentLanguage();
    for (const row of list.querySelectorAll('.row')) {
      const text = row.textContent || '';
      const match = text.match(/(?:Code|編碼):\s*(\d+)/i);
      if (!match) continue;
      const key = prefix + match[1];
      //const key = prefix + match[1] + '_' + lang;
      let views = 0;
      try { views = Math.max(0, Number(localStorage.getItem(key)) || 0); } catch {}
      const span = [...row.querySelectorAll('.meta span')].find(el => /Views: Not available|瀏覽次數：尚無資料|Local views|本機瀏覽次數/.test(el.textContent || ''));
      if (!span) continue;
      const value = (lang === 'zh' ? '本機瀏覽次數：' : 'Local views: ') + views;
      if (span.textContent !== value) span.textContent = value;
    }
  }
  function update() {
    const isKnowledgeRoute =
        /^#\/(knowledge|knowledge-graph)(?:\/|$)/
            .test(location.hash);

    if (isKnowledgeRoute) {
        lastRoute = null;
        return;
    }

    countArticleOpen();
    updateList();
}
  // DOM changes from the existing Insights app, including asynchronous manifest load.
  new MutationObserver(update).observe(main, { childList: true, subtree: true });
  window.addEventListener('hashchange', () => queueMicrotask(update));
  update();
})();
