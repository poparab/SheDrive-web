/**
 * faq-store.js — the FAQ, shared by the rider app, the driver app and the admin portal.
 *
 * Each app has its own list. An Operations officer or lead writes it in admin-v2
 * (`admin-v2/faq.html`): question and answer in Arabic and English, published or
 * hidden, in the order the app shows it. The apps show the published entries only.
 *
 * In the mockups the list lives in localStorage (`shedrive.faq`), so an edit made in
 * the admin portal shows in the app on the same site straight away. Until the first
 * edit, the seed below is the list.
 *
 * Design-review switches (query string), read by loadFaqs():
 *   ?state=empty    no entries
 *   ?state=loading  never resolves
 *   ?state=error    the request fails
 */

export const FAQ_KEY = 'shedrive.faq';
export const FAQ_APPS = ['rider', 'driver'];
export const FAQ_LIMITS = { question: 150, answer: 1000 };

const SEED = [
  // ── Rider ──
  {
    app: 'rider',
    question: { en: 'How do I pay for my trip?', ar: 'كيف أدفع ثمن رحلتي؟' },
    answer: {
      en: 'You see the fare before you confirm the ride. Pay your driver in cash when the trip ends.',
      ar: 'ترين الأجرة قبل تأكيد الرحلة، وتدفعينها نقداً للسائقة عند انتهاء الرحلة.',
    },
  },
  {
    app: 'rider',
    question: { en: 'Can I cancel a trip?', ar: 'هل يمكنني إلغاء الرحلة؟' },
    answer: {
      en: 'Yes. A cancellation fee applies only if your driver has arrived or has already spent a while on the way to you, and the app tells you before you confirm.',
      ar: 'نعم. تُطبَّق رسوم الإلغاء فقط إذا وصلت السائقة أو قضت وقتاً في الطريق إليك، ويخبرك التطبيق بذلك قبل التأكيد.',
    },
  },
  {
    app: 'rider',
    question: { en: 'What happens when I press SOS?', ar: 'ماذا يحدث عند الضغط على زر الطوارئ؟' },
    answer: {
      en: 'Your emergency contacts get an SMS with a live link to your location. You can also call the police (122) or an ambulance (123) from the same screen.',
      ar: 'تصل جهات اتصال الطوارئ رسالة نصية فيها رابط مباشر لموقعك، ويمكنك أيضاً الاتصال بالشرطة (122) أو الإسعاف (123) من نفس الشاشة.',
    },
  },
  {
    app: 'rider',
    question: { en: 'How do I add emergency contacts?', ar: 'كيف أضيف جهات اتصال للطوارئ؟' },
    answer: {
      en: 'Open the menu, then Emergency contacts. You can save up to 5 contacts.',
      ar: 'افتحي القائمة ثم جهات اتصال الطوارئ. يمكنك حفظ حتى 5 جهات اتصال.',
    },
  },
  {
    app: 'rider',
    question: { en: 'How do I delete my account?', ar: 'كيف أحذف حسابي؟' },
    answer: {
      en: 'Open your profile and choose Delete account. You have 30 days to restore it by signing in with the same number.',
      ar: 'افتحي ملفك الشخصي واختاري حذف الحساب. لديك 30 يوماً لاستعادته بتسجيل الدخول بنفس الرقم.',
    },
  },
  // ── Driver ──
  {
    app: 'driver',
    question: { en: 'When do I get paid?', ar: 'متى أستلم أرباحي؟' },
    answer: {
      en: 'Your earnings are paid to your payout method at the end of each payout cycle.',
      ar: 'تُحوَّل أرباحك إلى وسيلة الصرف الخاصة بك في نهاية كل دورة صرف.',
    },
  },
  {
    app: 'driver',
    question: { en: 'How do I change my payout method?', ar: 'كيف أغيّر وسيلة الصرف؟' },
    answer: {
      en: 'Open your profile, then Payout method. The change applies straight away.',
      ar: 'افتحي ملفك الشخصي ثم وسيلة الصرف. يُطبَّق التغيير فوراً.',
    },
  },
  {
    app: 'driver',
    question: { en: 'What happens when I press SOS?', ar: 'ماذا يحدث عند الضغط على زر الطوارئ؟' },
    answer: {
      en: 'Your emergency contacts get an SMS with a live link to your location. You can also call the police (122) or an ambulance (123) from the same screen.',
      ar: 'تصل جهات اتصال الطوارئ رسالة نصية فيها رابط مباشر لموقعك، ويمكنك أيضاً الاتصال بالشرطة (122) أو الإسعاف (123) من نفس الشاشة.',
    },
  },
  {
    app: 'driver',
    question: { en: 'Why can’t I delete my account?', ar: 'لماذا لا يمكنني حذف حسابي؟' },
    answer: {
      en: 'An account cannot be deleted during a trip or while you owe SheDrive a balance. Settle the balance first.',
      ar: 'لا يمكن حذف الحساب أثناء رحلة أو إذا كان عليك رصيد مستحق لـ SheDrive. سدّدي الرصيد أولاً.',
    },
  },
];

function seedEntries() {
  const order = { rider: 0, driver: 0 };
  return SEED.map((entry, i) => ({
    id: `faq-${i + 1}`,
    ...entry,
    published: true,
    order: ++order[entry.app],
    updatedAt: '2026-11-15T09:00:00.000Z',
  }));
}

function readAll() {
  try {
    const list = JSON.parse(localStorage.getItem(FAQ_KEY));
    if (Array.isArray(list)) return list;
  } catch {
    /* fall through to the seed */
  }
  return seedEntries();
}

function writeAll(list) {
  try {
    localStorage.setItem(FAQ_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked — the change lasts for this page only */
  }
}

const byOrder = (a, b) => a.order - b.order;

/** Every entry of one app, in display order. */
export function getFaqs(app, { publishedOnly = false } = {}) {
  return readAll()
    .filter((e) => e.app === app && (!publishedOnly || e.published))
    .sort(byOrder);
}

/** Async read used by the screens, honouring ?state=empty|loading|error. */
export function loadFaqs(app, options = {}) {
  const state = new URLSearchParams(location.search).get('state');
  if (state === 'loading') return new Promise(() => {});
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (state === 'error') reject(new Error('FAQ could not be loaded'));
      else resolve(state === 'empty' ? [] : getFaqs(app, options));
    }, 250);
  });
}

/** Create (no id) or update an entry. A new entry goes to the end of its app's list. */
export function saveFaq({ id, app, question, answer, published }) {
  const list = readAll();
  const now = new Date().toISOString();
  const existing = id && list.find((e) => e.id === id);
  if (existing) {
    Object.assign(existing, { question, answer, published, updatedAt: now });
    if (existing.app !== app) {
      existing.app = app;
      existing.order = Math.max(0, ...list.filter((e) => e.app === app && e !== existing).map((e) => e.order)) + 1;
    }
    writeAll(list);
    return existing;
  }
  const entry = {
    id: `faq-${Date.now().toString(36)}`,
    app,
    question,
    answer,
    published,
    order: Math.max(0, ...list.filter((e) => e.app === app).map((e) => e.order)) + 1,
    updatedAt: now,
  };
  list.push(entry);
  writeAll(list);
  return entry;
}

export function setFaqPublished(id, published) {
  const list = readAll();
  const entry = list.find((e) => e.id === id);
  if (!entry) return;
  entry.published = published;
  entry.updatedAt = new Date().toISOString();
  writeAll(list);
}

export function deleteFaq(id) {
  writeAll(readAll().filter((e) => e.id !== id));
}

/** Swap an entry with its neighbour in its app's order. `step` is -1 (up) or 1 (down). */
export function moveFaq(id, step) {
  const list = readAll();
  const entry = list.find((e) => e.id === id);
  if (!entry) return;
  const siblings = list.filter((e) => e.app === entry.app).sort(byOrder);
  const other = siblings[siblings.indexOf(entry) + step];
  if (!other) return;
  [entry.order, other.order] = [other.order, entry.order];
  writeAll(list);
}
