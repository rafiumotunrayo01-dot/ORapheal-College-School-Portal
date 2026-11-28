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
// Send people who are already logged in straight to the portal
async function skipIfLoggedIn() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) location.replace('portal.html');
}
