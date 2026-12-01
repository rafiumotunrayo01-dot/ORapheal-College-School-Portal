// ORapheal College portal: shared settings and helpers.
// Only the PUBLISHABLE key is used here. Never put a secret or service role key in this file.
const SUPABASE_URL = 'https://lvfnyyfyunqqzijhdlui.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Fbll2dQ6NNqZfIIJcnFbDA_km--pDuQ';

// Design colours and fonts for Tailwind
tailwind.config = {
  theme: { extend: {
    colors: { brand: '#0745f5', gold: '#D4A017', ink: '#0F172A', page: '#F8FAFC' },
    fontFamily: { head: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'], body: ['Inter', 'system-ui', 'sans-serif'] }
  } }
};

// Supabase client (null on pages that do not load supabase-js, like the landing page)
const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

// Escape text from the database before putting it in HTML
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const naira = n => '₦' + Number(n || 0).toLocaleString('en-NG');
const fdate = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// Nigerian grading scale: A 70-100, B 60-69, C 50-59, D 45-49, E 40-44, F 0-39
const grade = t => t >= 70 ? 'A' : t >= 60 ? 'B' : t >= 50 ? 'C' : t >= 45 ? 'D' : t >= 40 ? 'E' : 'F';

// Send people who are not logged in to the login page
async function requireUser() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { location.replace('login.html'); return null; }
  return session.user;
}

// ---------- Roles ----------
// The current school term. Change this at the start of each term.
const TERM = { term: 'First', session: '2026/2027' };
// Where each role lands after logging in
const HOME = { student: 'portal.html', teacher: 'teacher.html', admin: 'admin.html' };

// Reads the logged-in user's role from user_roles ('student', 'teacher', 'admin') or null
async function getRole() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const { data, error } = await sb.from('user_roles').select('role').eq('user_id', session.user.id).maybeSingle();
  return error || !data ? null : data.role;
}
// Lets the page load only for the given role. Anyone else goes to their own dashboard.
async function requireRole(role) {
  const user = await requireUser();
  if (!user) return null;
  const r = await getRole();
  if (r === role) return user;
  if (HOME[r]) location.replace(HOME[r]);
  else { await sb.auth.signOut(); location.replace('login.html'); }
  return null;
}
// Logged-in people skip the login and sign-up pages
async function skipIfLoggedIn() {
  const r = await getRole();
  if (HOME[r]) location.replace(HOME[r]);
}
// A clear message at the top of the page. Failures include the database's own error text.
function notify(msg, ok = true) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.className = 'fixed z-50 top-4 left-1/2 -translate-x-1/2 max-w-[92vw] rounded-xl px-4 py-3 text-sm font-semibold shadow-lg ' + (ok ? 'bg-[#EAF0FF] text-brand' : 'bg-[#FBF1D3] text-[#6B4E00]');
  el.textContent = msg;
  clearTimeout(el._t); el._t = setTimeout(() => el.remove(), ok ? 4000 : 10000);
}

// ---------- Shared building blocks for teacher.html and admin.html ----------
const UI = (() => {
  const $ = id => document.getElementById(id);
  const SH = 'shadow-[0_1px_2px_rgba(15,23,42,.06),0_6px_18px_rgba(15,23,42,.05)]';
  const card = (h, c = '') => `<div class="bg-white rounded-2xl p-5 ${SH} ${c}">${h}</div>`;
  const empty = t => card(`<p class="text-center text-slate-600 py-8">${t}</p>`);
  const head = (t, s, a = '') => `<div class="flex flex-wrap items-center justify-between gap-3"><div><h1 class="font-head font-extrabold text-2xl">${t}</h1><p class="text-slate-600">${s}</p></div>${a}</div>`;
  const stat = (k, v, s, c = '') => card(`<div class="text-xs font-medium text-slate-600">${k}</div><div class="font-head font-extrabold text-2xl md:text-3xl my-0.5">${v}</div><div class="text-sm text-slate-600">${s}</div>`, c);
  const tag = t => `<span class="inline-block rounded-full bg-[#FBF1D3] text-[#6B4E00] px-3 py-0.5 text-xs font-semibold">${t}</span>`;
  const gr = g => `<span class="inline-block min-w-7 text-center rounded-lg bg-[#EAF0FF] text-brand font-bold px-1.5 py-0.5">${g}</span>`;
  const TH = 'px-2 md:px-3 py-2.5 text-left text-xs font-semibold text-slate-600 bg-slate-100';
  const TD = 'px-2 md:px-3 py-3 border-t border-slate-200 text-xs md:text-sm';
  const INP = 'block w-full mt-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-ink';
  const BT = ['bg-brand text-white border-brand', 'bg-white text-brand border-brand', 'bg-white text-[#B91C1C] border-[#FCA5A5]'];
  const btn = (t, a = '', v = 0) => `<button type="button" ${a} class="px-4 py-2 rounded-xl text-sm font-semibold border-[1.5px] ${BT[v]}">${t}</button>`;
  const set = h => { $('view').innerHTML = h; };
  async function q(t, sel, f) {
    let r = sb.from(t).select(sel); if (f) r = f(r);
    const { data, error } = await r; if (error) throw error; return data || [];
  }
  async function logout() { await sb.auth.signOut(); location.replace('login.html'); }
  // Builds the side menu (desktop), top bar and bottom menu (phone), then shows the view named in the address
  function app(c) {
    const on = 'bg-[#EAF0FF] text-brand font-semibold';
    const logo = s => `<span class="grid place-items-center ${s} rounded-xl bg-brand text-gold">O</span>`;
    document.body.innerHTML = `<div class="md:flex min-h-screen"><aside id="side" class="hidden md:flex flex-col w-64 flex-none bg-white border-r border-slate-200 p-4 gap-1 sticky top-0 h-screen"></aside><div class="flex-1 min-w-0 pb-24 md:pb-0"><header id="top" class="md:hidden sticky top-0 z-10 flex items-center gap-1 bg-white border-b border-slate-200 px-4 py-3"></header><main id="view" class="p-4 md:p-10 max-w-6xl space-y-5"></main></div></div><nav id="bnav" class="md:hidden fixed bottom-0 inset-x-0 z-10 flex gap-0.5 bg-white border-t border-slate-200 px-2 pt-2 pb-3"></nav>`;
    const nav = cur => {
      $('side').innerHTML = `<div class="flex items-center gap-2.5 font-head font-extrabold text-lg text-brand mx-1.5 mb-2">${logo('w-9 h-9')}ORapheal College</div><div class="mx-1.5 mb-4">${tag(c.role)}</div>` +
        c.items.map(([k, t]) => `<a href="#${k}" class="px-3.5 py-2.5 rounded-xl ${k == cur ? on : 'text-slate-600 font-medium'}">${t}</a>`).join('') +
        `<button onclick="UI.logout()" class="px-3.5 py-2.5 rounded-xl text-left text-slate-600 font-medium">Log out</button><div class="mt-auto p-3.5 rounded-xl bg-slate-100 text-sm"><b>${esc(c.name)}</b><br><span class="text-slate-600">${esc(c.sub)}</span></div>`;
      $('top').innerHTML = `<span class="flex items-center gap-2 font-head font-extrabold text-brand mr-auto">${logo('w-8 h-8')}ORapheal ${tag(c.role)}</span>` +
        (c.notices ? `<a href="#${c.notices}" class="px-2.5 py-1.5 rounded-lg text-sm ${cur == c.notices ? on : 'text-slate-600'}">Notices</a>` : '') +
        `<button onclick="UI.logout()" class="px-2.5 py-1.5 text-sm text-slate-600">Log out</button><span class="grid place-items-center w-9 h-9 rounded-full bg-gold text-ink font-bold">${esc(c.ini)}</span>`;
      $('bnav').innerHTML = c.bn.map(k => `<a href="#${k}" class="flex-1 text-center text-[11px] py-2.5 rounded-xl ${k == cur ? on : 'text-slate-600'}">${c.items.find(i => i[0] == k)[2]}</a>`).join('');
    };
    const route = async () => {
      const h = location.hash.slice(1), v = c.views[h] ? h : c.items[0][0];
      nav(v); set('<p class="text-slate-600">Loading…</p>');
      try { await c.views[v](); } catch (e) { console.error(e); set(empty('Something went wrong: ' + esc(e.message || e))); }
    };
    addEventListener('hashchange', route); route();
  }
  return { $, SH, card, empty, head, stat, tag, gr, TH, TD, INP, btn, set, q, logout, app };
})();
