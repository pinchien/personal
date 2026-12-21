/* Angel Chien V5 Phase 3 - Career Timeline enhancement.
 * Loads after the original inline application script and v5-lifecycle.js.
 * Keeps jobs as the single source for job entries. No global render override.
 */
(() => {
  'use strict';
  const mounted = new WeakSet();
  const stageIds = ['engineering', 'teams', 'product', 'transformation'];
  let instance = 0;
  const startYear = value => {
    const match = String(value).match(/\b(?:19|20)\d{2}\b/);
    return match ? Number(match[0]) : null;
  };
  const stageFor = year => year === null ? null : year >= 2025 ? 3 : year >= 2021 ? 2 : year >= 2010 ? 1 : 0;
  function getJobs() {
    if (typeof jobs === 'undefined' || !Array.isArray(jobs)) return [];
    return jobs.map((row, index) => {
      if (!Array.isArray(row) || row.length < 5) return null;
      const year = startYear(row[0]);
      // Optional sixth field allows explicit stageId for exceptional careers.
      const override = typeof row[5] === 'string' ? stageIds.indexOf(row[5]) : -1;
      return { id: `${String(row[0])}-${String(row[1])}`, index, year,
        stage: override >= 0 ? override : stageFor(year), period: String(row[0]),
        title: {en:String(row[1]),zh:String(row[2])},
        description:{en:String(row[3]),zh:String(row[4])} };
    }).filter(Boolean);
  }
  function currentLang() {
    return document.documentElement.lang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }
  function stages() {
    if (typeof D === 'undefined') return [];
    return D[currentLang()]?.timeline || [];
  }
  function currentSelection() {
    return typeof selectedTime !== 'undefined' && Number.isInteger(selectedTime)
      ? Math.max(0, Math.min(3, selectedTime)) : 3;
  }
  function setSelection(value) {
    if (typeof selectedTime !== 'undefined') selectedTime = value;
  }
  function appendText(parent, tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    parent.appendChild(node);
    return node;
  }
  function drawPanel(panel, index) {
    const language = currentLang();
    const stage = stages()[index];
    panel.replaceChildren();
    if (!stage) return;
    appendText(panel, 'p', stage[2], 'v5-career-summary');
    const list = appendText(panel, 'div', '', 'v5-career-jobs');
    const entries = getJobs().filter(job => job.stage === index)
      .sort((a,b) => (b.year ?? -1) - (a.year ?? -1) || a.index-b.index);
    entries.forEach(job => {
      const article = document.createElement('article');
      article.className = 'v5-career-job';
      appendText(article, 'small', job.period);
      appendText(article, 'h3', job.title[language]);
      appendText(article, 'p', job.description[language]);
      list.appendChild(article);
    });
    if (!entries.length) appendText(list, 'p', language === 'zh' ? '此階段目前沒有職務資料。' : 'No roles listed for this stage.');
  }
  function enhance(button) {
    const group = button.parentElement;
    if (!group || mounted.has(group) || !group.classList.contains('grid4')) return;
    const buttons = Array.from(group.children).filter(el => el.matches('button.time'));
    const panel = group.nextElementSibling;
    if (buttons.length !== 4 || !panel?.classList.contains('time-detail')) return;
    mounted.add(group);
    const uid = `v5-career-${++instance}`;
    group.classList.add('v5-career-tabs');
    group.setAttribute('role','tablist');
    group.setAttribute('aria-label', currentLang() === 'zh' ? '職涯發展階段' : 'Career development stages');
    panel.classList.add('v5-career-detail');
    panel.id = `${uid}-panel`;
    panel.setAttribute('role','tabpanel');
    panel.tabIndex = 0;
    buttons.forEach((tab,i) => {
      tab.removeAttribute('onclick'); // Prevent original full render()
      tab.type = 'button';
      tab.id = `${uid}-tab-${i}`;
      tab.dataset.careerStage = String(i);
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-controls', panel.id);
    });
    function select(index, focus=false) {
      if (!Number.isInteger(index) || index<0 || index>=buttons.length) return;
      setSelection(index);
      buttons.forEach((tab,i) => {
        const active = i===index;
        tab.classList.toggle('active',active);
        tab.setAttribute('aria-selected',String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby',buttons[index].id);
      drawPanel(panel,index);
      if (focus) buttons[index].focus();
    }
    group.addEventListener('click', event => {
      const tab = event.target.closest('button[data-career-stage]');
      if (!tab || !group.contains(tab)) return;
      select(Number(tab.dataset.careerStage));
    });
    group.addEventListener('keydown', event => {
      const tab = event.target.closest('button[data-career-stage]');
      if (!tab || !group.contains(tab)) return;
      const index = Number(tab.dataset.careerStage);
      let next;
      switch(event.key) {
        case 'ArrowRight': case 'ArrowDown': next=(index+1)%buttons.length; break;
        case 'ArrowLeft': case 'ArrowUp': next=(index+buttons.length-1)%buttons.length; break;
        case 'Home': next=0; break;
        case 'End': next=buttons.length-1; break;
        case 'Enter': case ' ': event.preventDefault(); select(index); return;
        default: return;
      }
      event.preventDefault(); select(next,true);
    });
    select(currentSelection());
  }
  function register() {
    if (window.V5Lifecycle?.register) {
      window.V5Lifecycle.register('career-timeline', '#app .time', enhance);
    } else {
      console.warn('Career Timeline requires v5-lifecycle.js');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',register,{once:true});
  else register();
})();
