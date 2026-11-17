/**
 * help.js — driver FAQ.
 *
 * The screen is shared with the rider app; see shared/scripts/faq.js.
 * The questions are written in the admin portal (admin-v2/faq.html).
 */

import { auth } from '../../shared/scripts/auth.js';
import { initI18n, setLanguage } from '../../shared/scripts/i18n.js';
import { qsa } from '../../shared/scripts/utils.js';
import { mountFaq } from '../../shared/scripts/faq.js';

auth.requireAuth();
await initI18n();

qsa('[data-lang-btn]').forEach((btn) =>
  btn.addEventListener('click', () => setLanguage(btn.getAttribute('data-lang-btn')))
);

mountFaq('driver');
