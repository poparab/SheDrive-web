/*
 * webview.js — language and FAQ search for the pages the apps open in a web view.
 *
 * Language: the app opens the page with ?lang=ar or ?lang=en (the app's current language).
 * Without it the page follows the phone's language, and Arabic is the fallback.
 * The toggle in the header switches in place and keeps the choice in the URL.
 *
 * FAQ: each question has an id, so support can send a link straight to one answer
 * (e.g. faq.html?lang=ar#cancel-fee) — the page opens it and scrolls to it.
 */

const LANGS = ['ar', 'en'];

function pickLanguage() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(fromUrl)) return fromUrl;
  const phone = (navigator.language || '').slice(0, 2).toLowerCase();
  return LANGS.includes(phone) ? phone : 'ar';
}

function applyLanguage(lang) {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  const title = document.querySelector(`meta[name="title-${lang}"]`);
  if (title) document.title = title.content;
  document.querySelectorAll('[data-set-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.setLang === lang));
  });
}

function setLanguage(lang) {
  applyLanguage(lang);
  const url = new URL(location.href);
  url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
  const search = document.querySelector(`[data-faq-search][data-lang="${lang}"]`);
  if (search) filterFaq(search);
}

// ── FAQ ──────────────────────────────────────────────

const normalise = (text) =>
  text
    .toLowerCase()
    .replace(/[ً-ْـ]/g, '') // Arabic diacritics and tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

function filterFaq(input) {
  const scope = input.closest('.wv-main__lang');
  const term = normalise(input.value.trim());
  let shown = 0;
  scope.querySelectorAll('.wv-group').forEach((group) => {
    let inGroup = 0;
    group.querySelectorAll('.wv-qa').forEach((qa) => {
      const match = !term || normalise(qa.textContent).includes(term);
      qa.hidden = !match;
      if (match) inGroup += 1;
      if (term && match) qa.open = true;
      if (!term) qa.open = false;
    });
    group.hidden = inGroup === 0;
    shown += inGroup;
  });
  const empty = scope.querySelector('.wv-empty');
  if (empty) empty.hidden = shown > 0;
  const chips = scope.querySelector('.wv-chips');
  if (chips) chips.hidden = Boolean(term);
}

function openFromHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  const lang = document.documentElement.lang;
  const target =
    document.querySelector(`[data-lang="${lang}"] [id="${id}-${lang}"]`) || document.getElementById(id);
  if (!target) return;
  if (target.tagName === 'DETAILS') target.open = true;
  requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
}

applyLanguage(pickLanguage());

document.querySelectorAll('[data-set-lang]').forEach((btn) =>
  btn.addEventListener('click', () => setLanguage(btn.dataset.setLang))
);

document.querySelectorAll('[data-faq-search]').forEach((input) => {
  input.addEventListener('input', () => filterFaq(input));
  input.addEventListener('search', () => filterFaq(input));
});

window.addEventListener('hashchange', openFromHash);
openFromHash();
