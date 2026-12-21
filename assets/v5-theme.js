/* V5 Phase 6 revised. Load synchronously in <head> BEFORE stylesheets.
 * Creates accessible theme controls after DOM is ready, without calling render().
 */
(() => {
  'use strict';
  if (window.V5Theme) return;
  const KEY = 'angel-v5-theme';
  const modes = ['light','dark','auto'];
  const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function read() {
    try { const value = localStorage.getItem(KEY); return modes.includes(value) ? value : 'auto'; }
    catch { return 'auto'; }
  }
  let preference = read();
  const actual = () => preference === 'auto' ? (media?.matches ? 'dark' : 'light') : preference;
  const isZh = () => document.documentElement.lang.toLowerCase().startsWith('zh');
  const labels = {light:['Light','淺色'],dark:['Dark','深色'],auto:['Auto','自動']};
  let picker = null, trigger = null, options = null;
  function apply() {
    const theme = actual();
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    document.querySelectorAll('.v5-theme-option').forEach(button => {
      button.setAttribute('aria-pressed',String(button.dataset.value === preference));
    });
    updateLabels();
  }
  function updateLabels() {
    if (!trigger) return;
    const index = isZh() ? 1 : 0;
    trigger.setAttribute('aria-label', isZh() ? `主題：${labels[preference][index]}` : `Theme: ${labels[preference][index]}`);
    trigger.setAttribute('title', isZh() ? '選擇主題' : 'Choose theme');
    options?.querySelectorAll('button').forEach(button => {button.textContent = labels[button.dataset.value][index];});
  }
  function setPreference(mode, save = true) {
    if (!modes.includes(mode)) return false;
    preference = mode;
    if (save) { try {localStorage.setItem(KEY, mode);} catch {} }
    apply();
    return true;
  }
  function close(restoreFocus = false) {
    if (!options || options.hidden) return;
    options.hidden = true;
    trigger.setAttribute('aria-expanded','false');
    if (restoreFocus) trigger.focus();
  }
  function init() {
    const nav = document.querySelector('header .nav');
    if (!nav || nav.querySelector('.v5-theme-picker')) return;
    const languageButton = nav.querySelector('#langbtn, #langBtn, .lang');
    const target = languageButton?.parentElement || nav.lastElementChild;
    if (!target) return;
    picker = document.createElement('div'); picker.className = 'v5-theme-picker';
    trigger = document.createElement('button'); trigger.type = 'button';
    trigger.className = 'v5-theme-trigger'; trigger.textContent = '◐';
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-controls','v5-theme-options');
    options = document.createElement('div'); options.id = 'v5-theme-options';
    options.className = 'v5-theme-options'; options.hidden = true;
    options.setAttribute('role','group');
    options.setAttribute('aria-label',isZh() ? '主題模式' : 'Theme mode');
    modes.forEach(mode => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'v5-theme-option';
      button.dataset.value = mode; button.setAttribute('aria-pressed','false');
      button.addEventListener('click', () => {setPreference(mode);close(true);});
      options.appendChild(button);
    });
    picker.append(trigger,options);
    if (languageButton) target.insertBefore(picker,languageButton);
    else target.appendChild(picker);
    trigger.addEventListener('click', () => {
      const opening = options.hidden;
      options.hidden = !opening;
      trigger.setAttribute('aria-expanded',String(opening));
      if (opening) options.querySelector(`[data-value="${preference}"]`)?.focus();
    });
    picker.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !options.hidden) {event.preventDefault();close(true);}
    });
    document.addEventListener('pointerdown',event => {if (!picker.contains(event.target)) close();});
    document.addEventListener('focusin',event => {if (!picker.contains(event.target)) close();});
    new MutationObserver(() => {updateLabels();options.setAttribute('aria-label',isZh() ? '主題模式' : 'Theme mode');})
      .observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    apply();
  }
  // Synchronous execution before CSS avoids the incorrect-theme flash.
  apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
  if (media) {
    if (media.addEventListener) media.addEventListener('change',()=>{if(preference==='auto')apply();});
    else if (media.addListener) media.addListener(()=>{if(preference==='auto')apply();});
  }
  window.addEventListener('storage',event=>{if(event.key===KEY)setPreference(read(),false);});
  window.V5Theme = Object.freeze({getPreference:()=>preference,getResolved:actual,setPreference});
})();
