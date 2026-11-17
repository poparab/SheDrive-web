/**
 * faq.js — controller for the FAQ screen, shared by the rider and driver apps.
 *
 * Shows the app's published questions (shared/scripts/faq-store.js), in the order
 * set in the admin portal, in the active language. Each question opens in place.
 * Each app's page script just calls mountFaq(role).
 *
 * Design-review switches: ?state=empty | loading | error (see faq-store.js).
 */

import { getLanguage, I18N_EVENT } from './i18n.js';
import { qs } from './utils.js';
import { loadFaqs } from './faq-store.js';

const CHEVRON =
  '<svg class="faq-item__chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

function show(el, on) {
  el.hidden = !on;
}

export function mountFaq(role) {
  const list = qs('#faq-list');
  const loading = qs('#faq-loading');
  const empty = qs('#faq-empty');
  const error = qs('#faq-error');
  let entries = [];

  function render() {
    const lang = getLanguage();
    const open = new Set([...list.querySelectorAll('.faq-item[open]')].map((el) => el.dataset.id));
    list.replaceChildren(
      ...entries.map((entry) => {
        const item = document.createElement('details');
        item.className = 'faq-item';
        item.dataset.id = entry.id;
        item.open = open.has(entry.id);

        const question = document.createElement('summary');
        question.className = 'faq-item__question';
        const text = document.createElement('span');
        text.className = 'faq-item__text';
        text.textContent = entry.question[lang] || entry.question.ar;
        question.append(text);
        question.insertAdjacentHTML('beforeend', CHEVRON);

        const answer = document.createElement('p');
        answer.className = 'faq-item__answer';
        answer.textContent = entry.answer[lang] || entry.answer.ar;

        item.append(question, answer);
        return item;
      }),
    );
  }

  async function load() {
    show(error, false);
    show(empty, false);
    show(loading, true);
    try {
      entries = await loadFaqs(role, { publishedOnly: true });
    } catch {
      show(loading, false);
      show(error, true);
      return;
    }
    show(loading, false);
    show(empty, entries.length === 0);
    render();
  }

  qs('#faq-retry').addEventListener('click', load);
  document.addEventListener(I18N_EVENT, render);
  load();
}
