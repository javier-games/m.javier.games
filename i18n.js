// The page in English, Japanese or Spanish. Loaded in the head, before anything paints: it picks the language
// (the one chosen last time, if any, else the first of the phone's languages it has, else English) and sets <html lang>;
// I18N.apply() then fills every [data-i18n] element (its label), [data-r] (a résumé field, by its path) and [data-r-html]
// (the parts made of several: the role line with its dots, the intro with its line breaks), the title and the labels. The choice is shared with javier.games through a cookie on the parent domain,
// like the theme's; localStorage is the fallback.
(() => {
// the words: this site's labels (content/ui.json) and the résumé (content/resume.json, from exp-resume), set by text.js,
// which content/text.js writes from them
const { ui: T, resume: R } = window.TEXT;
const LANGS = R.langs;
const DOMAIN = /(^|\.)javier\.games$/.test(location.hostname) ? '; domain=javier.games' : '';
const readChoice = () => {
    const m = document.cookie.match(/(?:^|; )lang=(en|ja|es)/);
    if (m) return m[1];
    try { const v = localStorage.getItem('lang'); return LANGS.includes(v) ? v : null; } catch (e) { return null; }
};
const saveChoice = (v) => {
    document.cookie = 'lang=' + v + DOMAIN + '; path=/; max-age=31536000; samesite=lax' + (location.protocol === 'https:' ? '; secure' : '');
    try { localStorage.setItem('lang', v); } catch (e) {}
};
const fromPhone = () => (navigator.languages || [navigator.language || 'en']).map((l) => String(l).slice(0, 2).toLowerCase()).find((l) => LANGS.includes(l)) || 'en';

let lang = readChoice() || fromPhone();
document.documentElement.lang = lang;

const t = (k) => (T[lang] && T[lang][k]) ?? T.en[k] ?? k;
// a résumé value in the language ({en, ja, es}, or one for all), with {{exp-years}} filled: the full years since the
// career start, as the résumé documents count them
const years = () => { const [y, m] = R.careerStart.split('-').map(Number), n = new Date(); return n.getFullYear() - y - (n.getMonth() + 1 < m ? 1 : 0); };
const r = (v) => String((v && typeof v === 'object' ? v[lang] ?? v.en : v) ?? '').replace(/\{\{\s*exp-years\s*\}\}/g, years());
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// a résumé field by its path ("experience.0.roles.1.title")
const at = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), R);
// the parts made of several résumé fields: the role line (headline • places) and the intro (its line breaks kept)
const HTML = {
    role: () => [r(R.headline)].concat(R.basedIn[lang] || R.basedIn.en).map((s) => esc(s.toUpperCase())).join('<span>•</span>'),
    intro: () => esc(r(R.intro)).replace(/\n/g, ' <br>'),
};
function apply() {
    document.documentElement.lang = lang;
    document.title = t('title');
    const d = document.querySelector('meta[name="description"]'); if (d) d.content = t('desc');
    document.querySelectorAll('[data-i18n]').forEach((e) => { e.textContent = t(e.dataset.i18n); });
    document.querySelectorAll('[data-i18n-html]').forEach((e) => { e.innerHTML = t(e.dataset.i18nHtml); });
    document.querySelectorAll('[data-i18n-aria]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.i18nAria)));
    document.querySelectorAll('[data-r]').forEach((e) => { const v = r(at(e.dataset.r)); e.textContent = e.hasAttribute('data-upper') ? v.toUpperCase() : v; });
    document.querySelectorAll('[data-r-html]').forEach((e) => { e.innerHTML = HTML[e.dataset.rHtml](); });
    document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
    dispatchEvent(new Event('langchange'));
}
function set(v) {
    if (!LANGS.includes(v) || v === lang) return;
    lang = v; saveChoice(v); apply();
    window.stats('lang/' + v, null, true);
}
addEventListener('pageshow', () => { const c = readChoice(); if (c && c !== lang) { lang = c; apply(); } });   // switched on the other site meanwhile
window.I18N = { t, r, resume: R, apply, set, get lang() { return lang; }, LANGS };
})();
