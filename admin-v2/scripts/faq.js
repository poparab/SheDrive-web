/**
 * faq.js — FAQ for the rider and driver apps (admin-v2/faq.html).
 *
 * One tab per app. An Operations officer or lead adds, edits, publishes or hides,
 * reorders and deletes questions; each question and answer is written in English
 * and Arabic. The apps show the published ones in this order (rider/help.html,
 * driver/help.html) — a change applies straight away, no approval.
 *
 * Data: shared/scripts/faq-store.js (shared with the two apps, so an edit here shows
 * in the app on the same site). ?state=empty|loading|error works as on every list.
 */

import { adminAuth } from './admin-auth.js';
import { formatDateTime } from './format.js';
import { loadBootstrap } from './design-init.js';
import { qs, qsa } from '../../shared/scripts/utils.js';
import { t, lang } from './admin-i18n.js';
import {
  loadFaqs,
  saveFaq,
  deleteFaq,
  moveFaq,
  setFaqPublished,
  FAQ_LIMITS,
} from '../../shared/scripts/faq-store.js';

if (!adminAuth.requireAdmin()) {
  throw new Error('Redirecting to sign-in');
}

const shell = qs('ad-shell');
const table = qs('#faq-table');
const toast = (message) => shell.showToast(message, 'success');

let app = new URLSearchParams(location.search).get('app') === 'driver' ? 'driver' : 'rider';
let rows = [];

// The kit puts the main action at the end of the title row.
qs('#ad-page-actions')?.appendChild(qs('#add-faq'));

// ── Tabs ──────────────────────────────────────────────

const tabs = qsa('#faq-tabs [role="tab"]');

function showTab(next, { focus = false } = {}) {
  app = next;
  tabs.forEach((tab) => {
    const on = tab.dataset.app === app;
    tab.classList.toggle('active', on);
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    if (on && focus) tab.focus();
  });
  const url = new URL(location.href);
  url.searchParams.set('app', app);
  history.replaceState(null, '', url);
  load();
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => showTab(tab.dataset.app));
  tab.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showTab(tab.dataset.app === 'rider' ? 'driver' : 'rider', { focus: true });
  });
});

// ── Grid ──────────────────────────────────────────────

function lamp(tone, label) {
  const wrap = document.createElement('div');
  wrap.className = `status-${tone}-lamp`;
  const dot = document.createElement('div');
  dot.className = 'lamp';
  wrap.append(dot, document.createTextNode(label));
  return wrap;
}

function iconButton({ tone, icon, label, disabled, onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `btn grid-options-btn ${tone}`;
  btn.title = label;
  btn.setAttribute('aria-label', label);
  btn.innerHTML = `<i class="${icon}" aria-hidden="true"></i>`;
  btn.disabled = Boolean(disabled);
  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    onClick();
  });
  return btn;
}

/** The question in the admin's language first, the other language under it. */
function questionCell(row) {
  const first = lang() === 'ar' ? 'ar' : 'en';
  const second = first === 'ar' ? 'en' : 'ar';
  const wrap = document.createElement('div');
  wrap.className = 'list__name';
  const primary = document.createElement('p');
  primary.className = 'list__name-primary mb-0';
  primary.lang = first;
  primary.dir = first === 'ar' ? 'rtl' : 'ltr';
  primary.textContent = row.question[first];
  const secondary = document.createElement('p');
  secondary.className = 'faq-other-lang mb-0';
  secondary.lang = second;
  secondary.dir = second === 'ar' ? 'rtl' : 'ltr';
  secondary.textContent = row.question[second];
  wrap.append(primary, secondary);
  return wrap;
}

table.columns = [
  {
    key: 'order',
    label: t('faq.colOrder'),
    className: 'faq-order',
    render: (row) => {
      const index = rows.indexOf(row);
      const wrap = document.createElement('div');
      wrap.className = 'd-flex gap-1 align-items-center';
      const number = document.createElement('span');
      number.className = 'faq-order__number';
      number.textContent = String(index + 1);
      wrap.append(
        number,
        iconButton({
          tone: 'view-icon',
          icon: 'fa-solid fa-arrow-up',
          label: t('faq.moveUp'),
          disabled: index === 0,
          onClick: () => move(row, -1),
        }),
        iconButton({
          tone: 'view-icon',
          icon: 'fa-solid fa-arrow-down',
          label: t('faq.moveDown'),
          disabled: index === rows.length - 1,
          onClick: () => move(row, 1),
        }),
      );
      return wrap;
    },
  },
  { key: 'question', label: t('faq.colQuestion'), render: questionCell },
  {
    key: 'published',
    label: t('common.status'),
    className: 'ad-table__nowrap',
    render: (row) => (row.published ? lamp('active', t('faq.published')) : lamp('disabled', t('faq.hidden'))),
  },
  {
    key: 'updatedAt',
    label: t('faq.colUpdated'),
    className: 'ad-table__nowrap',
    render: (row) => formatDateTime(row.updatedAt),
  },
  {
    key: 'actions',
    label: t('common.actions'),
    className: 'ad-table__nowrap',
    render: (row) => {
      const wrap = document.createElement('div');
      wrap.className = 'd-flex gap-1';
      wrap.append(
        iconButton({ tone: 'edit-icon', icon: 'fa-solid fa-pen', label: t('faq.edit'), onClick: () => openEditor(row) }),
        row.published
          ? iconButton({ tone: 'pause-icon', icon: 'fa-solid fa-eye-slash', label: t('faq.hide'), onClick: () => publish(row, false) })
          : iconButton({ tone: 'approved-icon', icon: 'fa-solid fa-eye', label: t('faq.publish'), onClick: () => publish(row, true) }),
        iconButton({ tone: 'delete-icon', icon: 'fa-solid fa-trash', label: t('faq.delete'), onClick: () => confirmDelete(row) }),
      );
      return wrap;
    },
  },
];

table.pageSize = 1000;
table.emptyState = {
  icon: '?',
  heading: t('faq.emptyHeading'),
  message: t('faq.emptyMessage'),
};

async function load() {
  table.setLoading();
  const forApp = app;
  try {
    const result = await loadFaqs(forApp);
    if (forApp !== app) return;
    rows = result;
    table.setData({ rows, total: rows.length, page: 1, pageSize: 1000, totalPages: 1 });
  } catch (error) {
    if (forApp !== app) return;
    table.setError(error.message, load);
  }
}

function move(row, step) {
  moveFaq(row.id, step);
  load();
}

function publish(row, on) {
  setFaqPublished(row.id, on);
  toast(t(on ? 'faq.publishedDone' : 'faq.hiddenDone'));
  load();
}

// ── Dialogs (Bootstrap) ───────────────────────────────

const editorEl = qs('#faqModal');
const deleteEl = qs('#faqDeleteModal');
[editorEl, deleteEl].forEach((el) => document.body.appendChild(el));

async function modal(el) {
  await loadBootstrap();
  return window.bootstrap.Modal.getOrCreateInstance(el);
}

const form = qs('#faq-form');
const fields = {
  app: qs('#faq-app'),
  questionEn: qs('#faq-q-en'),
  questionAr: qs('#faq-q-ar'),
  answerEn: qs('#faq-a-en'),
  answerAr: qs('#faq-a-ar'),
  published: qs('#faq-published'),
};
const TEXT_FIELDS = [
  ['questionEn', 'question'],
  ['questionAr', 'question'],
  ['answerEn', 'answer'],
  ['answerAr', 'answer'],
];
let editingId = null;

function setFieldError(name, message) {
  const input = fields[name];
  qs(`#${input.getAttribute('aria-describedby')}`).textContent = message;
  input.classList.toggle('is-invalid', Boolean(message));
  input.setAttribute('aria-invalid', String(Boolean(message)));
}

function validate(name, kind) {
  const value = fields[name].value.trim();
  if (!value) return t(kind === 'question' ? 'faq.questionEmpty' : 'faq.answerEmpty');
  if (value.length > FAQ_LIMITS[kind]) return t('faq.tooLong', { max: FAQ_LIMITS[kind] });
  return '';
}

async function openEditor(row = null) {
  editingId = row?.id ?? null;
  form.reset();
  TEXT_FIELDS.forEach(([name]) => setFieldError(name, ''));
  qs('#faqModalTitle').textContent = t(row ? 'faq.editTitle' : 'faq.addTitle');
  fields.app.value = row?.app ?? app;
  fields.questionEn.value = row?.question.en ?? '';
  fields.questionAr.value = row?.question.ar ?? '';
  fields.answerEn.value = row?.answer.en ?? '';
  fields.answerAr.value = row?.answer.ar ?? '';
  fields.published.checked = row ? row.published : true;
  const instance = await modal(editorEl);
  editorEl.addEventListener('shown.bs.modal', () => fields.questionEn.focus(), { once: true });
  instance.show();
}

qs('#add-faq').addEventListener('click', () => openEditor());

TEXT_FIELDS.forEach(([name, kind]) =>
  fields[name].addEventListener('input', () => {
    if (fields[name].classList.contains('is-invalid')) setFieldError(name, validate(name, kind));
  }),
);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  let firstInvalid = null;
  TEXT_FIELDS.forEach(([name, kind]) => {
    const message = validate(name, kind);
    setFieldError(name, message);
    if (message && !firstInvalid) firstInvalid = fields[name];
  });
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }

  const saved = saveFaq({
    id: editingId,
    app: fields.app.value,
    question: { en: fields.questionEn.value.trim(), ar: fields.questionAr.value.trim() },
    answer: { en: fields.answerEn.value.trim(), ar: fields.answerAr.value.trim() },
    published: fields.published.checked,
  });
  (await modal(editorEl)).hide();
  toast(t(editingId ? 'faq.savedDone' : 'faq.addedDone'));
  if (saved.app !== app) showTab(saved.app);
  else load();
});

let deleting = null;

async function confirmDelete(row) {
  deleting = row;
  qs('#faqDeleteText').textContent = row.question[lang() === 'ar' ? 'ar' : 'en'];
  (await modal(deleteEl)).show();
}

qs('#faq-delete-confirm').addEventListener('click', async () => {
  if (!deleting) return;
  deleteFaq(deleting.id);
  deleting = null;
  (await modal(deleteEl)).hide();
  toast(t('faq.deletedDone'));
  load();
});

showTab(app);
