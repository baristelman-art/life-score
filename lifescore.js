/*
  Life Score — five freedoms, rated for today.
  Shared by every page: habits, ratings, reels, sound, the day-by-day
  table and account helpers all live here so the pages never drift apart.
*/

/* ======================================================================
   Freedoms and habits
   ====================================================================== */

const DEFAULT_FREEDOMS = [
  { key: 'mental',    short: 'Mind',   label: 'Mind',           emoji: '🧠', color: '#3FA9FF',
    items: ['Overthinking what others think', 'Comparing myself to others', 'Negative self-talk', 'Dwelling on the past', 'Worrying about the future', 'Complaining'] },
  { key: 'financial', short: 'Money',  label: 'Money & career', emoji: '💰', color: '#FFD23F',
    items: ['Losing focus at work', 'Learned nothing new', 'Impulse buying', 'Shopping to feel better', 'Sports betting & gambling'] },
  { key: 'physical',  short: 'Body',   label: 'Body',           emoji: '💪', color: '#39FF88',
    items: ['Barely moved all day', 'Overeating', 'Junk food', 'Sugar & soda', 'Smoking or vaping', 'Drinking or drugs', 'Slouching'] },
  { key: 'time',      short: 'Time',   label: 'Time',           emoji: '⏳', color: '#B45CFF',
    items: ['Procrastinating', 'Doomscrolling', 'Binge-watching', 'Gaming for hours', 'Screens late at night'] },
  { key: 'social',    short: 'Social', label: 'Social life',    emoji: '🤝', color: '#22F0E6',
    items: ['Judging others', 'Gossiping', 'People-pleasing', 'Not setting boundaries', 'Talking over people', 'Isolating myself'] }
];

// Older habit names, so days saved before the rename still show up.
const HABIT_ALIASES = {
  // December 2026 wording pass
  'Overthinking what others think': ['Overthinking what others think'],
  'Complaining': ['Complaining'],
  'Losing focus at work': ['Losing focus at work'],
  'Learned nothing new': ['Learned nothing new'],
  'Impulse spending': ['Impulse buying'],
  'Shopping to feel better': ['Shopping to feel better'],
  'Barely moved all day': ['Barely moved all day'],
  'Junk food': ['Junk food'],
  'Alcohol or drugs': ['Drinking or drugs'],
  'Slouching': ['Slouching'],
  'Procrastinating': ['Procrastinating'],
  'Gaming for hours': ['Gaming for hours'],
  'Screens late at night': ['Screens late at night'],
  'Not setting boundaries': ['Not setting boundaries'],
  'Talking too much': ['Talking over people'],
  // '&' was dropped from custom lists before
  'Sugar soda': ['Sugar & soda'],
  'Sports betting gambling': ['Sports betting & gambling'],
  // older names
  'Unnecessary spending': ['Impulse buying'],
  'Gambling': ['Sports betting & gambling'],
  'Smoking, alcohol, or drugs': ['Smoking or vaping', 'Drinking or drugs'],
  'Wasting time on TV and the internet': ['Doomscrolling', 'Binge-watching'],
  'Inability to say no': ['People-pleasing'],
  'Overvaluing material things': ['Shopping to feel better'],
  'Neglecting self-development': ['Learned nothing new'],
  'Prejudice': ['Judging others']
};

// The sixth reel: all five together.
const TOTAL_REEL = { key: 'total', short: 'Total', label: 'Total', emoji: '⭐', color: '#FF4FD8' };

/* ----------------------------------------------------------------------
   Each person can edit their list: add or remove habits and freedoms.
   The list lives in this browser (localStorage) and, once logged in,
   in the account too, so it follows them to every device.
   ---------------------------------------------------------------------- */
const CONFIG_KEY = 'ls-config';
const FREE_CUSTOM_HABITS = 1;
const MAX_FREEDOMS = 8, MAX_ITEMS = 12;
const FREEDOM_COLORS = ['#3FA9FF', '#FFD23F', '#39FF88', '#B45CFF', '#22F0E6', '#FF8A4C', '#FF5C8A', '#9BE15D'];
let FREEDOMS, REELS, ALL_HABITS;

function cleanText(t, max) {
  return String(t || '').replace(/[<>"'`&\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
// Saved lists made with the old default names get the new names.
const OLD_LABELS = { 'Be Mentally Free': ['Mind', 'Mind'], 'Be Financially Free': ['Money & career', 'Money'],
  'Money career': ['Money & career', 'Money'], 'Be Physically Free': ['Body', 'Body'], 'Be Time-Free': ['Time', 'Time'], 'Be Socially Free': ['Social life', 'Social'] };
const DEFAULT_LABELS = new Set(DEFAULT_FREEDOMS.map(f => f.label));
const DEFAULT_NAMES = new Set(DEFAULT_FREEDOMS.flatMap(f => f.items));
function renamed(n) { const a = HABIT_ALIASES[n]; return a && a.length === 1 ? a[0] : n; }
// Returns a safe copy of a saved list, or null if it isn't usable.
function sanitizeFreedoms(list) {
  if (!Array.isArray(list) || !list.length || list.length > MAX_FREEDOMS) return null;
  const seen = new Set();
  const out = [];
  for (const f of list) {
    if (!f || !Array.isArray(f.items)) return null;
    const items = f.items.map(n => { const r = renamed(n); return DEFAULT_NAMES.has(r) ? r : cleanText(r, 60); }).filter(n => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).slice(0, MAX_ITEMS);
    if (!items.length) return null;
    const oldDefault = OLD_LABELS[f.label];
    const rawLabel = oldDefault ? oldDefault[0] : f.label;
    const label = (DEFAULT_LABELS.has(rawLabel) ? rawLabel : cleanText(rawLabel, 32)) || 'My freedom';
    out.push({
      key: cleanText(f.key, 24) || ('c' + out.length),
      label,
      short: (oldDefault ? oldDefault[1] : cleanText(f.short, 12)) || shortFromLabel(label),
      emoji: cleanText(f.emoji, 8) || '✨',
      color: /^#[0-9a-fA-F]{6}$/.test(f.color || '') ? f.color : FREEDOM_COLORS[out.length % FREEDOM_COLORS.length],
      items
    });
  }
  return out;
}
function shortFromLabel(label) {
  const w = String(label).replace(/^be\s+/i, '').replace(/[-\s]*free$/i, '').trim().split(/\s+/)[0] || label;
  return w.slice(0, 11);
}
function setFreedoms(list) {
  FREEDOMS = list;
  REELS = [...FREEDOMS, TOTAL_REEL];
  ALL_HABITS = FREEDOMS.flatMap(f => f.items);
}
function readLocalConfig() {
  try { return sanitizeFreedoms(JSON.parse(localStorage.getItem(CONFIG_KEY))); } catch (e) { return null; }
}
setFreedoms(readLocalConfig() || JSON.parse(JSON.stringify(DEFAULT_FREEDOMS)));

// Logged in: the account's list wins; a list made before joining moves into the account.
// Returns true when this browser's list changed (the page should reload).
async function syncConfigWithUser(user) {
  const remote = sanitizeFreedoms(user && user.user_metadata && user.user_metadata.ls_config);
  const local = localStorage.getItem(CONFIG_KEY);
  if (remote) {
    const remoteStr = JSON.stringify(remote);
    if (remoteStr !== local) { localStorage.setItem(CONFIG_KEY, remoteStr); return true; }
    return false;
  }
  if (local && readLocalConfig()) {
    try { await supabaseClient.auth.updateUser({ data: { ls_config: readLocalConfig() } }); } catch (e) {}
  }
  return false;
}

/* ======================================================================
   Ratings — today only
   ----------------------------------------------------------------------
   Each freedom is rated by the share of its habits that stayed clean
   today, so a 3-habit freedom and a 5-habit freedom are judged fairly:
     all clean → Excellent · 75%+ → Good · 50%+ → Fair
     some clean → Weak · none clean → Poor
   The Total reel averages the five shares the same way. All five
   Excellent is a JACKPOT.
   ====================================================================== */

const RATINGS = ['Poor', 'Weak', 'Fair', 'Good', 'Excellent'];

function ratingIndexFromShare(share) {
  if (share >= 1) return 4;
  if (share >= 0.75) return 3;
  if (share >= 0.5) return 2;
  if (share > 0) return 1;
  return 0;
}

// markedNames: iterable of habit names marked today.
function rateDay(markedNames) {
  const marked = new Set(markedNames || []);
  const out = {};
  let shareSum = 0;
  FREEDOMS.forEach(f => {
    const markedCount = f.items.filter(n => marked.has(n)).length;
    const share = (f.items.length - markedCount) / f.items.length;
    shareSum += share;
    out[f.key] = { marked: markedCount, total: f.items.length, share, index: ratingIndexFromShare(share) };
  });
  const allExcellent = FREEDOMS.every(f => out[f.key].index === 4);
  const avg = shareSum / FREEDOMS.length;
  out.total = { share: avg, index: allExcellent ? 4 : Math.min(3, ratingIndexFromShare(avg)), jackpot: allExcellent };
  return out;
}

/* ======================================================================
   Dates and saved check-ins
   ====================================================================== */

function localDateStr(d) {
  return (d || new Date()).toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
}

function habitNamesFromRow(row) {
  const valid = new Set(ALL_HABITS);
  const names = (row && row.habits || []).flatMap(h => {
    const n = h && h.name;
    return valid.has(n) ? [n] : (HABIT_ALIASES[n] || [n]);
  });
  return [...new Set(names.filter(n => valid.has(n)))];
}

// One row per calendar day (latest wins), oldest first; optionally only from sinceDateStr on.
function rowsByDay(rows, sinceDateStr) {
  const byDay = new Map();
  (rows || []).forEach(r => {
    const day = localDateStr(new Date(r.created_at));
    if (sinceDateStr && day < sinceDateStr) return;
    const prev = byDay.get(day);
    if (!prev || new Date(r.created_at) > new Date(prev.created_at)) byDay.set(day, r);
  });
  return [...byDay.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([day, row]) => ({ day, row }));
}

// Date the person last pressed "Start fresh", if ever.
function restartDateOf(user) {
  return (user && user.user_metadata && user.user_metadata.game_start) || null;
}

/* ======================================================================
   Day-by-day table (shared by the home page and My days)
   ====================================================================== */

function addDaysStr(dateStr, n) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return localDateStr(d);
}

// Calendar table: recent days, today, and the next 20 days left empty to fill in.
const FUTURE_DAYS = 20;
function renderDayTable(containerEl, rows, sinceDateStr, maxPastDays) {
  const todayStr = localDateStr();
  const saved = new Map(rowsByDay(rows, sinceDateStr).map(d => [d.day, d.row]));
  let start = saved.size ? [...saved.keys()][0] : todayStr;
  const earliest = addDaysStr(todayStr, -(maxPastDays || 13));
  if (start < earliest) start = earliest;
  if (sinceDateStr && start < sinceDateStr) start = sinceDateStr;

  const days = [];
  for (let d = start; d <= addDaysStr(todayStr, FUTURE_DAYS); d = addDaysStr(d, 1)) {
    const row = saved.get(d);
    const marks = row ? new Set(habitNamesFromRow(row)) : null;
    days.push({
      day: d,
      state: d > todayStr ? 'future' : (row ? 'saved' : 'missed'),
      today: d === todayStr,
      marks,
      rated: marks ? rateDay(marks) : null
    });
  }

  const label = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const cls = d => `${d.today ? ' is-today' : ''}${d.state === 'future' ? ' is-future' : ''}`;
  const chip = (d, r) => d.rated
    ? `<span class="dt-chip r${r.index}">${r.jackpot ? '🎰' : RATINGS[r.index]}</span>`
    : '<span class="dt-chip empty">·</span>';
  const dot = (d, name) => d.marks
    ? `<span class="dt-dot ${d.marks.has(name) ? 'bad' : 'ok'}" title="${d.marks.has(name) ? 'marked' : 'clean'}"></span>`
    : `<span class="dt-dot empty"></span>`;

  const head = '<tr><th class="dt-corner"></th>' + days.map(d =>
    `<th class="${cls(d).trim()}">${d.today ? 'Today' : label(d.day)}</th>`).join('') + '</tr>';

  let body = '';
  FREEDOMS.forEach(f => {
    body += `<tr class="dt-cat" style="--c:${f.color}"><td class="dt-name">${f.emoji} ${f.label}</td>` +
      days.map(d => `<td class="${cls(d).trim()}">${chip(d, d.rated && d.rated[f.key])}</td>`).join('') + '</tr>';
    f.items.forEach(name => {
      body += `<tr class="dt-row"><td class="dt-name dt-habit">${name}</td>` +
        days.map(d => `<td class="${cls(d).trim()}">${dot(d, name)}</td>`).join('') + '</tr>';
    });
  });
  body += `<tr class="dt-total" style="--c:${TOTAL_REEL.color}"><td class="dt-name">⭐ Total</td>` +
    days.map(d => `<td class="${cls(d).trim()}">${chip(d, d.rated && d.rated.total)}</td>`).join('') + '</tr>';

  containerEl.innerHTML = `<div class="dt-wrap"><table class="day-table"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
  const wrap = containerEl.querySelector('.dt-wrap');
  const th = wrap.querySelector('th.is-today');
  const nameW = wrap.querySelector('.dt-corner').offsetWidth;
  if (th) wrap.scrollLeft = Math.max(0, th.offsetLeft - nameW - th.offsetWidth * 2);
}

/* ======================================================================
   Sound — tiny Web Audio synth, with a remembered mute switch.
   Browsers only allow sound after the first tap/keypress on the page.
   ====================================================================== */

const Sound = (() => {
  // The original Life Score sounds: square-wave ticks while spinning,
  // a rising sine "ding" when a reel lands.
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('ls-muted') === '1'; } catch (e) {}

  function unlock() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
  }
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(ev =>
    document.addEventListener(ev, unlock, { passive: true, capture: true }));

  function ok() { return !muted && ctx && ctx.state === 'running'; }

  function tick() {
    if (!ok()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = 650 + Math.random() * 250;
    g.gain.value = 0.1;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05);
    o.stop(ctx.currentTime + 0.06);
  }

  // rise: the result-reel version glides up a fifth; the teaser just rings.
  function ding(freq, rise) {
    if (!ok()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.value = rise ? 0.3 : 0.26;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    const len = rise ? 0.45 : 0.32;
    if (rise) o.frequency.exponentialRampToValueAtTime(freq * 1.5, ctx.currentTime + 0.18);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + len);
    o.stop(ctx.currentTime + len);
  }

  const LAND_FREQS = [440, 494, 554, 659, 740, 880];

  return {
    tick,
    land(i, quiet) { ding(LAND_FREQS[i % LAND_FREQS.length], !quiet); },
    // Habit buttons: a ding when marked, a tick when unmarked.
    mark() { unlock(); ding(520, false); },
    unmark() { unlock(); tick(); },
    jackpot() { [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => ding(f, true), i * 120)); },
    get muted() { return muted; },
    setMuted(v) {
      muted = !!v;
      try { localStorage.setItem('ls-muted', muted ? '1' : '0'); } catch (e) {}
      document.querySelectorAll('.sound-btn').forEach(b => {
        b.textContent = muted ? '🔇' : '🔊';
        b.setAttribute('aria-label', muted ? 'Sound off — tap to turn on' : 'Sound on — tap to mute');
        b.classList.toggle('off', muted);
      });
    },
    toggle() { unlock(); this.setMuted(!muted); }
  };
})();

/* ======================================================================
   Reels — six tall 1:3 slot reels in two rows of three.
   Each reel shows three symbols: above, the result (centre), below.
   ====================================================================== */

const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function randomIndex() { return Math.floor(Math.random() * RATINGS.length); }

// One full reel face: name, icon and rating. The whole face spins;
// the five dots sit on a fixed layer on top and never spin.
function faceHtml(r, idx, text) {
  return `<div class="face r${idx}">
    <div class="reel-name">${r.short}</div>
    <div class="reel-icon">${r.emoji}</div>
    <div class="word r${idx}">${text || RATINGS[idx]}</div>
    <div class="dots-space"></div>
  </div>`;
}

function setDots(el, idx) {
  el.querySelectorAll('.reel-dots i').forEach((d, k) => d.classList.toggle('on', k <= idx));
}

function createReelBank(containerEl, opts) {
  const quiet = !!(opts && opts.quiet);
  containerEl.classList.add('reel-bank');
  containerEl.innerHTML = REELS.map(r => `
    <div class="reel" data-key="${r.key}" style="--c:${r.color}">
      <div class="reel-window">
        <div class="reel-strip">${faceHtml(r, 2)}</div>
        <div class="reel-fixed" aria-hidden="true">
          <div class="reel-name ghost">${r.short}</div>
          <div class="reel-icon ghost">${r.emoji}</div>
          <div class="word ghost">Excellent</div>
          <div class="reel-dots"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="reel-shade"></div>
      </div>
    </div>`).join('');

  const reels = REELS.map(r => ({ def: r, el: containerEl.querySelector(`.reel[data-key="${r.key}"]`) }));
  reels.forEach(({ def, el }) => {
    const idx = randomIndex();
    el.querySelector('.reel-strip').innerHTML = faceHtml(def, idx);
    el.className = `reel landed r${idx}`;
    setDots(el, idx);
  });

  function spinOne(i, idx, delay, text) {
    const { def, el } = reels[i];
    return new Promise(resolve => {
      setTimeout(() => {
        const strip = el.querySelector('.reel-strip');
        const n = REDUCED_MOTION ? 3 : 10 + i * 2;
        let html = faceHtml(def, idx, text);
        for (let k = 0; k < n; k++) html += faceHtml(def, randomIndex());
        strip.innerHTML = html;
        const h = el.querySelector('.reel-window').clientHeight;
        strip.style.transition = 'none';
        strip.style.transform = `translateY(${-n * h}px)`;
        el.className = 'reel spinning';
        strip.offsetHeight; // reflow
        const dur = REDUCED_MOTION ? 300 : 1200 + i * 180;
        strip.style.transition = `transform ${dur}ms cubic-bezier(.12,.72,.18,1.04)`;
        strip.style.transform = 'translateY(0)';

        const ticks = 14;
        let t = 0;
        const iv = setInterval(() => {
          Sound.tick();
          setDots(el, randomIndex());
          if (++t >= ticks) clearInterval(iv);
        }, dur / ticks);

        setTimeout(() => {
          clearInterval(iv);
          while (strip.children.length > 1) strip.removeChild(strip.lastChild);
          strip.style.transition = 'none';
          strip.style.transform = 'translateY(0)';
          el.className = `reel landed r${idx}` + (idx === 4 ? ' win' : '');
          setDots(el, idx);
          Sound.land(i, quiet);
          resolve();
        }, dur);
      }, delay || 0);
    });
  }

  return {
    spinAll(results, texts) {
      return Promise.all(reels.map((_, i) => spinOne(i, results[i], i * 140, texts && texts[i])));
    },
    reels
  };
}

/* ======================================================================
   Account helpers — email + password, 6-digit email code if forgotten
   ====================================================================== */

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');
}

// Returns { user, isNewAccount }. A new account needs the password typed twice:
// without a matching confirmPassword it throws an error with code 'NEED_CONFIRM'.
async function signInOrSignUp(email, password, confirmPassword) {
  if (!isValidEmail(email)) throw new Error('Enter a valid email address.');
  if (!password || password.length < 6) throw new Error('Password needs at least 6 characters.');

  const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (!signInError && signInData && signInData.user) return { user: signInData.user, isNewAccount: false };

  if (!confirmPassword) {
    const e = new Error('New here? Type your password again to create your account. Already a member? Check your password, or tap "Forgot password?".');
    e.code = 'NEED_CONFIRM';
    throw e;
  }
  if (confirmPassword !== password) {
    const e = new Error('The two passwords don\u2019t match. Please type them again.');
    e.code = 'NEED_CONFIRM';
    throw e;
  }

  const { data: signUpData, error: signUpError } = await supabaseClient.auth.signUp({ email, password });
  const alreadyRegistered = (signUpError && /already|registered|exists/i.test(signUpError.message || ''))
    || (signUpData && signUpData.user && Array.isArray(signUpData.user.identities) && signUpData.user.identities.length === 0);
  if (alreadyRegistered) {
    throw new Error('Wrong password for this email. Try again or tap "Forgot password?" below.');
  }
  if (signUpError) throw new Error(signUpError.message);
  if (!signUpData || !signUpData.session) {
    throw new Error('Account created — check your email to confirm it, then log in.');
  }
  return { user: signUpData.user, isNewAccount: true };
}

async function sendResetCode(email) {
  if (!isValidEmail(email)) throw new Error('Enter your email above first.');
  const { error } = await supabaseClient.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (error) {
    const m = (error.message || '').toLowerCase();
    if (m.includes('signup') || m.includes('not found') || m.includes('not allowed')) {
      throw new Error('No account with that email yet. Choose a password to join.');
    }
    if (m.includes('rate') || m.includes('seconds')) throw new Error('Too many codes requested — wait a minute and try again.');
    throw new Error(error.message);
  }
}

async function resetWithCode(email, code, newPassword, confirmPassword) {
  const token = String(code || '').replace(/\D/g, '');
  if (token.length < 6) throw new Error('Enter the 6-digit code from the email.');
  if (!newPassword || newPassword.length < 6) throw new Error('New password needs at least 6 characters.');
  if (confirmPassword !== newPassword) throw new Error('The two passwords don\u2019t match. Please type them again.');
  const { data, error } = await supabaseClient.auth.verifyOtp({ email, token, type: 'email' });
  if (error || !data || !data.user) throw new Error("That code didn't work — check it or request a new one.");
  const { data: upd, error: updError } = await supabaseClient.auth.updateUser({ password: newPassword });
  if (updError) throw new Error(updError.message);
  return (upd && upd.user) || data.user;
}

// Saves today's marks (one row per day; a second spin the same day replaces the first).
async function saveToday(userId, markedNames) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start); end.setDate(end.getDate() + 1);
  const payload = reportPayload(markedNames);
  const { data: existing, error: findError } = await supabaseClient
    .from('reports').select('id').eq('user_id', userId)
    .gte('created_at', start.toISOString()).lt('created_at', end.toISOString())
    .limit(1).maybeSingle();
  if (findError) return { error: findError };
  if (existing) return await supabaseClient.from('reports').update(payload).eq('id', existing.id);
  return await supabaseClient.from('reports').insert({ user_id: userId, ...payload });
}

function reportPayload(markedNames) {
  const r = rateDay(markedNames);
  return {
    habits: [...markedNames].map(name => ({ name, choice: 'quit' })),
    // Older columns kept filled so the table stays valid: number marked per freedom.
    mental_days: (r.mental && r.mental.marked) || 0,
    physical_days: (r.physical && r.physical.marked) || 0,
    financial_days: (r.financial && r.financial.marked) || 0,
    temporal_days: (r.time && r.time.marked) || 0
  };
}

async function fetchReports(userId) {
  const { data, error } = await supabaseClient
    .from('reports').select('habits, created_at').eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw new Error('Could not load your days: ' + error.message);
  return data || [];
}

/* ======================================================================
   Streaks and clean-day counters
   ----------------------------------------------------------------------
   The streak counts days you logged — good days and bad days alike —
   so being honest never breaks it. Clean days count calendar days
   since a habit last showed up (or since your first log).
   ====================================================================== */

function daysBetween(a, b) {
  return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
}

// frozenDays: days saved by the streak protector (count for the streak, not as check-ins).
function computeStats(rows, sinceDateStr, frozenDays) {
  const days = rowsByDay(rows, sinceDateStr);
  const todayStr = localDateStr();
  const logged = new Set(days.map(d => d.day));
  const loggedToday = logged.has(todayStr);
  const frozen = new Set((frozenDays || []).filter(d => !logged.has(d)));
  const counted = new Set([...logged, ...frozen]);

  let streak = 0;
  let cursor = loggedToday ? todayStr : addDaysStr(todayStr, -1);
  while (counted.has(cursor)) { streak++; cursor = addDaysStr(cursor, -1); }

  let best = 0, run = 0, prev = null;
  [...counted].sort().forEach(day => {
    run = prev && daysBetween(prev, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  });

  // Streak protector: yesterday was missed, the day before counted, today not yet logged.
  const yesterday = addDaysStr(todayStr, -1);
  const brokenYesterday = !loggedToday && days.length > 0 && !counted.has(yesterday) && counted.has(addDaysStr(todayStr, -2));

  const marksByDay = days.map(d => ({ day: d.day, names: new Set(habitNamesFromRow(d.row)) }));
  const jackpots = marksByDay.filter(d => rateDay(d.names).total.jackpot).length;

  const clean = {};
  const slipped = new Set();
  marksByDay.forEach(d => d.names.forEach(n => slipped.add(n)));
  if (days.length) {
    const first = days[0].day, last = days[days.length - 1].day;
    ALL_HABITS.forEach(n => {
      let lastSlip = null;
      marksByDay.forEach(d => { if (d.names.has(n)) lastSlip = d.day; });
      clean[n] = lastSlip ? daysBetween(lastSlip, last) : daysBetween(first, last) + 1;
    });
  }
  // XP: +10 for every check-in, +1 for every habit you stayed free of that day.
  const xp = marksByDay.reduce((sum, d) => sum + 10 + Math.max(0, ALL_HABITS.length - d.names.size), 0);
  return { streak, best: Math.max(best, streak), loggedToday, jackpots, clean, slipped, totalDays: days.length,
           days: marksByDay, xp, frozen: [...frozen], brokenYesterday, yesterday };
}

function plural(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }

function renderStats(containerEl, stats) {
  if (!containerEl) return;
  if (!stats || !stats.totalDays) { containerEl.innerHTML = ''; containerEl.classList.add('hidden'); return; }
  let note;
  if (stats.loggedToday) note = 'Checked in today — your streak is safe. Rough days count too: honesty keeps it alive.';
  else if (stats.streak > 0) note = `Check in today to keep your 🔥 ${stats.streak}-day streak going.`;
  else note = 'Start a new streak today. Every honest day counts, good or bad.';

  // Comeback runs: habits that showed up before and are clean again — the ones that matter.
  const top = Object.entries(stats.clean).filter(([n, d]) => d >= 1 && stats.slipped.has(n)).sort((a, b) => b[1] - a[1]).slice(0, 4);
  containerEl.innerHTML = `
    <div class="stats-strip">
      <div class="stat"><b>🔥 ${stats.streak}</b><span>day streak</span></div>
      <div class="stat"><b>🏆 ${stats.best}</b><span>best streak</span></div>
      <div class="stat"><b>🎰 ${stats.jackpots}</b><span>${stats.jackpots === 1 ? 'jackpot' : 'jackpots'}</span></div>
    </div>
    <p class="stats-note">${note}</p>
    ${typeof levelFor === 'function' && stats.xp != null ? `<p class="lvl-chip">Level ${levelFor(stats.xp).num} · <b>${levelFor(stats.xp).name}</b></p>` : ''}
    ${top.length ? `<div class="free-runs">${top.map(([n, d]) => `<span class="free-run"><b>${d}d</b> free of ${n.toLowerCase()}</span>`).join('')}</div>` : ''}`;
  containerEl.classList.remove('hidden');
}

// Every habit with its clean-day count, grouped by freedom (My days page).
function renderCleanList(containerEl, stats) {
  if (!containerEl) return;
  if (!stats || !stats.totalDays) { containerEl.innerHTML = '<p class="table-empty">Spin a few days and your clean-day counters show up here.</p>'; return; }
  containerEl.innerHTML = FREEDOMS.map(f => `
    <div class="clean-group">
      <p class="clean-title">${f.emoji} ${f.label}</p>
      ${f.items.map(n => {
        const d = stats.clean[n] || 0;
        return `<div class="clean-row"><span>${n}</span><b class="${d ? 'on' : 'zero'}">${d ? plural(d, 'day') + ' free' : 'back to day 0'}</b></div>`;
      }).join('')}
    </div>`).join('');
}

// Small "12d free" badge on each habit button.
function applyFreeBadges(listEl, stats) {
  if (!listEl) return;
  listEl.querySelectorAll('.habit-btn').forEach(b => {
    const d = stats && stats.clean ? stats.clean[b.dataset.name] : 0;
    let badge = b.querySelector('.free-badge');
    if (!badge) return;
    badge.textContent = d >= 1 ? `${d}d free` : '';
  });
}

// A kind word under the result — never shame, always a next step.
function resultLine(today) {
  const excellent = FREEDOMS.filter(f => today[f.key].index === 4).length;
  const i = today.total.index;
  if (i >= 3) return `Strong day — ${excellent} of 5 freedoms Excellent. Keep the momentum.`;
  if (i === 2) return `Solid day. ${excellent} of 5 freedoms Excellent. You showed up and told the truth — that's how change starts.`;
  return 'Rough day? You still showed up, and that keeps your streak alive. Tomorrow is a fresh spin.';
}

/* ======================================================================
   New Year Freedom Challenge — 30 days from Jan 1
   ====================================================================== */

const CHALLENGE = { start: '2027-01-01', days: 30, name: 'New Year Freedom Challenge' };
function challengeState() {
  const t = localDateStr();
  const diff = daysBetween(CHALLENGE.start, t);
  if (diff < 0) return { phase: 'soon', daysLeft: -diff };
  if (diff < CHALLENGE.days) return { phase: 'on', day: diff + 1 };
  return null;
}
function challengeBannerHtml() {
  const s = challengeState();
  if (!s) return '';
  const text = s.phase === 'soon'
    ? `🎆 <b>New Year Challenge</b> · starts in ${plural(s.daysLeft, 'day')}`
    : `🎆 <b>Day ${s.day} of ${CHALLENGE.days}</b> · New Year Challenge`;
  return `<a class="challenge-banner" href="challenge.html">${text} <span aria-hidden="true">→</span></a>`;
}

/* ======================================================================
   Guests: days kept on this device until they join
   ====================================================================== */

const GUEST_KEY = 'ls-guest-days';
function guestRows() {
  try { const r = JSON.parse(localStorage.getItem(GUEST_KEY)); return Array.isArray(r) ? r : []; } catch (e) { return []; }
}
function saveGuestToday(markedNames) {
  const todayStr = localDateStr();
  const rows = guestRows().filter(r => localDateStr(new Date(r.created_at)) !== todayStr);
  rows.push({ created_at: new Date().toISOString(), habits: [...markedNames].map(name => ({ name, choice: 'quit' })) });
  try { localStorage.setItem(GUEST_KEY, JSON.stringify(rows.slice(-90))); } catch (e) {}
  return rows;
}
function clearGuestRows() { try { localStorage.removeItem(GUEST_KEY); } catch (e) {} }

// After joining: copy the days kept on this device into the account (days already there are kept).
async function importGuestDays(userId) {
  const rows = guestRows();
  if (!rows.length) return 0;
  const have = new Set(rowsByDay(await fetchReports(userId)).map(d => d.day));
  let added = 0;
  for (const r of rows) {
    const day = localDateStr(new Date(r.created_at));
    if (have.has(day) || day === localDateStr()) continue; // today is saved by saveToday
    const names = (r.habits || []).map(h => h && h.name).filter(Boolean);
    const { error } = await supabaseClient.from('reports').insert({ user_id: userId, created_at: r.created_at, ...reportPayload(names) });
    if (!error) { added++; have.add(day); }
  }
  clearGuestRows();
  return added;
}

// A believable example week, for people who haven't spun yet.
function demoRows() {
  const pick = (fi, ii) => { const f = FREEDOMS[fi % FREEDOMS.length]; return f.items[ii % f.items.length]; };
  const plan = [
    [[0, 0], [2, 1], [3, 2], [4, 1]], [[0, 0], [3, 2], [1, 2]], [[3, 2], [2, 1]], [[0, 0], [3, 2]],
    [[3, 2]], [[2, 1], [4, 1]], [], [[3, 2]], []
  ];
  return plan.map((marks, k) => {
    const d = new Date(); d.setDate(d.getDate() - (plan.length - k)); d.setHours(21, 0, 0, 0);
    return { created_at: d.toISOString(), habits: [...new Set(marks.map(([f, i]) => pick(f, i)))].map(name => ({ name })) };
  });
}

/* ======================================================================
   "Customize my list" — add or remove habits and freedoms
   ====================================================================== */

function openCustomizer() {
  let state = JSON.parse(JSON.stringify(FREEDOMS));
  let modal = document.getElementById('cfgModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'cfgModal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `<div class="modal-card cfg-card" role="dialog" aria-modal="true" aria-labelledby="cfgTitle">
      <h2 id="cfgTitle">Customize my list</h2>
      <p class="muted cfg-intro">Keep what fits your life, remove what doesn't, add your own. Every freedom is one reel.</p>
      <div id="cfgBody"></div>
      <button class="btn btn-ghost cfg-add-freedom" data-act="add-freedom">+ Add a freedom</button>
      <p class="msg" id="cfgMsg"></p>
      <div class="cfg-actions">
        <button class="btn" data-act="save">Save my list</button>
        <button class="btn btn-ghost" data-act="cancel">Cancel</button>
      </div>
      <button class="link-btn cfg-reset" data-act="reset">Back to the original list</button>
    </div>`;
    document.body.appendChild(modal);
  }
  const body = modal.querySelector('#cfgBody');
  const msg = t => { const m = modal.querySelector('#cfgMsg'); m.textContent = t || ''; m.className = 'msg' + (t ? ' error' : ''); };

  function render() {
    body.innerHTML = state.map((f, i) => `
      <div class="cfg-group" data-i="${i}" style="--c:${f.color}">
        <div class="cfg-head">
          <input type="text" class="cfg-emoji" data-field="emoji" value="${cleanText(f.emoji, 8)}" maxlength="8" aria-label="Icon">
          <input type="text" class="cfg-name" data-field="label" value="${cleanText(f.label, 32)}" maxlength="32" aria-label="Freedom name">
          <button class="cfg-del" data-act="del-freedom" aria-label="Remove this freedom" title="Remove this freedom">🗑</button>
        </div>
        ${f.items.map((n, j) => `<div class="cfg-item"><span>${n}</span><button class="cfg-x" data-act="del-item" data-j="${j}" aria-label="Remove ${n}">✕</button></div>`).join('')}
        ${f.items.length < MAX_ITEMS ? `<div class="cfg-new-row"><input type="text" class="cfg-new" placeholder="Add a habit…" maxlength="60"><button class="cfg-plus" data-act="add-item">Add</button></div>` : ''}
      </div>`).join('');
    modal.querySelector('.cfg-add-freedom').classList.toggle('hidden', state.length >= MAX_FREEDOMS);
  }

  function addItem(group) {
    const i = +group.dataset.i;
    const input = group.querySelector('.cfg-new');
    const name = cleanText(input.value, 60);
    if (!name) return;
    if (state.some(f => f.items.some(n => n.toLowerCase() === name.toLowerCase()))) { msg('That habit is already on your list.'); return; }
    state[i].items.push(name);
    msg(''); render();
    const again = body.querySelector(`.cfg-group[data-i="${i}"] .cfg-new`);
    if (again) again.focus();
  }

  // Free: one habit of your own. Premium: as many as you like, plus new freedoms.
  const customCount = () => state.reduce((n, f) => n + f.items.filter(x => !DEFAULT_NAMES.has(x)).length, 0);
  const canAddHabit = () => hasPremium() || customCount() < FREE_CUSTOM_HABITS;

  modal.onclick = e => {
    if (e.target === modal) { modal.classList.add('hidden'); return; }
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const group = btn.closest('.cfg-group');
    const i = group ? +group.dataset.i : -1;
    const act = btn.dataset.act;
    if ((act === 'add-item' && !canAddHabit()) || (act === 'add-freedom' && !hasPremium())) { openPaywall('customize'); return; }
    if (act === 'del-item') { state[i].items.splice(+btn.dataset.j, 1); render(); }
    else if (act === 'add-item') addItem(group);
    else if (act === 'del-freedom') {
      if (state.length <= 1) { msg('Keep at least one freedom.'); return; }
      state.splice(i, 1); msg(''); render();
    }
    else if (act === 'add-freedom') {
      const used = new Set(state.map(f => f.color));
      state.push({ key: 'c' + Date.now().toString(36), label: 'New freedom', short: '', emoji: '✨',
        color: FREEDOM_COLORS.find(c => !used.has(c)) || FREEDOM_COLORS[state.length % FREEDOM_COLORS.length], items: [] });
      render();
      const last = body.querySelector('.cfg-group:last-child .cfg-name');
      if (last) { last.focus(); last.select(); last.scrollIntoView({ block: 'center' }); }
    }
    else if (act === 'reset') { state = JSON.parse(JSON.stringify(DEFAULT_FREEDOMS)); msg(''); render(); }
    else if (act === 'cancel') modal.classList.add('hidden');
    else if (act === 'save') save();
  };
  modal.oninput = e => {
    const field = e.target.dataset.field;
    if (!field) return;
    const f = state[+e.target.closest('.cfg-group').dataset.i];
    f[field] = e.target.value;
    if (field === 'label') f.short = ''; // re-derived on save
  };
  modal.onkeydown = e => {
    if (e.key === 'Enter' && e.target.classList.contains('cfg-new')) {
      e.preventDefault();
      if (!canAddHabit()) { openPaywall('customize'); return; }
      addItem(e.target.closest('.cfg-group'));
    }
    if (e.key === 'Escape') modal.classList.add('hidden');
  };

  async function save() {
    const empty = state.find(f => !f.items.length);
    if (empty) { msg(`"${cleanText(empty.label, 32) || 'New freedom'}" needs at least one habit.`); return; }
    const list = sanitizeFreedoms(state);
    if (!list) { msg('Something in the list is not valid — check the names.'); return; }
    localStorage.setItem(CONFIG_KEY, JSON.stringify(list));
    try {
      if (typeof sbReady === 'function') await sbReady();
      if (typeof supabaseClient !== 'undefined') {
        const { data } = await supabaseClient.auth.getSession();
        if (data.session) await supabaseClient.auth.updateUser({ data: { ls_config: list } });
      }
    } catch (e) { /* kept on this device; synced next time */ }
    location.reload();
  }

  msg(''); render();
  const intro = modal.querySelector('.cfg-intro');
  intro.innerHTML = hasPremium()
    ? 'Keep what fits your life, remove what doesn\u2019t, add your own. Every freedom is one reel.'
    : 'Remove anything that doesn\u2019t fit your life, and add <b>one habit of your own for free</b>. More habits and new freedoms are ✨ Premium. Every freedom is one reel.';
  modal.classList.remove('hidden');
}

/* ======================================================================
   Today's insight — one short "why it happens + try tomorrow" card
   ----------------------------------------------------------------------
   Plain, kind, practical. Not medical advice.
   ====================================================================== */

const INSIGHTS = {
  'Overthinking what others think': ['Replaying what others think feels like problem-solving, but your brain is mostly guessing — and guessing keeps the loop running.', 'When it starts, ask: "Is this mine to fix?" If not, name one thing that is, and do that instead.'],
  'Comparing myself to others': ['Comparison measures your behind-the-scenes against everyone else\'s highlight reel. It\'s never a fair fight.', 'Compare yourself to who you were 30 days ago — and write one thing that\'s better.'],
  'Negative self-talk': ['The voice that criticizes you is usually trying to protect you — it just uses the worst possible words.', 'Catch one harsh thought and rewrite it the way you\'d say it to a friend.'],
  'Dwelling on the past': ['Your mind returns to old moments because it wants a different ending. It can\'t get one — but you can get a lesson.', 'Write the lesson in one sentence. Then close the file.'],
  'Worrying about the future': ['Worry feels like preparing, but it\'s rehearsing pain you may never meet.', 'Set a 10-minute "worry window" tomorrow. Outside of it, write the worry down and save it for later.'],
  'Complaining': ['Complaining gives a quick sense of relief and connection — then leaves you feeling more stuck.', 'Every time you complain tomorrow, add one thing you can actually do about it.'],
  'Losing focus at work': ['Focus isn\'t a personality trait — it\'s mostly what\'s in front of you. Every notification is a tiny withdrawal.', 'Pick your one most important task and give it 25 phone-free minutes first thing.'],
  'Learned nothing new': ['Growth compounds quietly. Ten minutes a day is 60 hours a year — a whole new skill.', 'Swap one scroll session for 10 minutes of a book, course or podcast you chose on purpose.'],
  'Impulse buying': ['The buzz comes from clicking "buy", not from owning it. That\'s why it fades so fast.', 'Try the 48-hour rule: leave it in your cart for two days. Most things lose their pull.'],
  'Shopping to feel better': ['Shopping can numb a feeling for an hour — the feeling is still there when the package arrives.', 'Before you buy, name the feeling. Then ask what that feeling actually needs.'],
  'Sports betting & gambling': ['Near-misses and "almost won" moments light up the brain like real wins — that\'s what makes it so hard to stop.', 'Remove one app or set a deposit limit tonight. If it feels out of control, 1-800-GAMBLER is free and confidential.'],
  'Barely moved all day': ['Your body is built to move. Sitting for hours drains your energy more than being tired does.', 'Set a reminder: stand up and walk for 3 minutes every hour tomorrow.'],
  'Overeating': ['Fullness signals take about 20 minutes to reach your brain — fast eating outruns them.', 'Put your fork down between bites at one meal tomorrow and notice when you\'re actually satisfied.'],
  'Junk food': ['Junk food is engineered to hit a "bliss point" that whole foods can\'t match — it\'s not a willpower problem.', 'Don\'t ban anything. Just add one real-food snack you actually like to your day.'],
  'Sugar & soda': ['A sugar spike brings a crash two hours later — and the crash asks for more sugar.', 'Swap one soda for sparkling water with fruit tomorrow.'],
  'Smoking or vaping': ['Cravings peak and pass in about 3–5 minutes. You only have to outlast one wave at a time.', 'When a craving hits, delay 5 minutes and drink a glass of water. Free help: 1-800-QUIT-NOW.'],
  'Drinking or drugs': ['Substances borrow tomorrow\'s energy and mood to pay for tonight\'s relief.', 'Plan tomorrow evening in advance — what you\'ll drink and do instead. Free help: SAMHSA 1-800-662-4357.'],
  'Slouching': ['Slouching compresses your breathing and can make you feel more tired and less confident.', 'Every time you unlock your phone tomorrow, roll your shoulders back once.'],
  'Procrastinating': ['Procrastination is about avoiding a feeling, not the task — boredom, fear of doing it badly, or not knowing where to start.', 'Shrink the task until it\'s silly-small: "open the document" counts. Start there.'],
  'Doomscrolling': ['Feeds are designed with no bottom so there\'s never a natural place to stop. Your brain keeps looking for the next "reward".', 'Move your most-scrolled app off your home screen tomorrow. One extra tap breaks the autopilot.'],
  'Binge-watching': ['Autoplay removes the decision to stop — and decisions are where your choice lives.', 'Turn off autoplay and decide the number of episodes before you start.'],
  'Gaming for hours': ['Games give clear goals and instant progress — things real life rarely offers, which is why they pull so hard.', 'Set an end time before you start and put a real-life "level" next to it — one thing to finish after.'],
  'Screens late at night': ['Late-night screens push your sleep back — and a short night makes everything harder tomorrow.', 'Charge your phone outside the bedroom tonight — or at least across the room.'],
  'Judging others': ['Quick judgments save the brain effort, but they shrink your world and your relationships.', 'Next time you judge someone, think of one reason they might be doing their best.'],
  'Gossiping': ['Gossip creates a quick bond — but people quietly wonder what you say about them.', 'When the conversation turns, ask a question about something you both care about instead.'],
  'People-pleasing': ['Saying yes to everyone often means saying no to yourself. Resentment is the bill that arrives later.', 'Tomorrow, try "Let me check and get back to you" before any yes.'],
  'Not setting boundaries': ['Boundaries aren\'t walls — they\'re instructions for how people can stay close to you.', 'Pick one small boundary and say it calmly, without a long explanation.'],
  'Talking over people': ['Jumping in feels like connecting, but people feel closest to whoever really listens.', 'In one conversation tomorrow, let the other person finish — then wait two seconds before you answer.'],
  'Isolating myself': ['Pulling away feels safe in the moment, but loneliness grows in the quiet.', 'Send one message to someone you like — no reason needed. "Thought of you" is enough.']
};

const CLEAN_INSIGHTS = [
  ['Clean days build trust with yourself. Every one is proof you can do what you say.', 'Notice what made today work — and do that again tomorrow.'],
  ['Habits change in the boring middle, not on dramatic days. Today counts.', 'Keep tomorrow simple: same time, same check-in.'],
  ['Your brain learns from repetition, not intensity. One more day like this rewires a little more.', 'Tell one person about your streak — saying it out loud makes it stick.'],
  ['Freedom isn\'t never being tempted. It\'s choosing, again and again.', 'Write down the hardest moment today and how you got through it.']
];

// Picks the card for today: a marked habit (rotating day by day) or a clean-day card.
function pickInsight(markedNames) {
  const dayNum = Math.floor(Date.now() / 86400000);
  const names = [...(markedNames || [])];
  if (names.length) {
    const name = names[dayNum % names.length];
    const f = FREEDOMS.find(fr => fr.items.includes(name));
    const known = INSIGHTS[name];
    return {
      tag: `${f ? f.emoji : '💡'} Today's insight · ${name}`,
      why: known ? known[0] : 'A habit that keeps showing up usually meets a real need — rest, comfort, connection or a break.',
      tip: known ? known[1] : 'Ask what this habit gives you, and find one smaller way to get that tomorrow.'
    };
  }
  const c = CLEAN_INSIGHTS[dayNum % CLEAN_INSIGHTS.length];
  return { tag: '✨ Today\'s insight · A clean day', why: c[0], tip: c[1] };
}

function insightHtml(markedNames) {
  const i = pickInsight(markedNames);
  return `<div class="insight-card">
    <p class="ic-tag">${i.tag}</p>
    <p class="ic-why">${i.why}</p>
    <p class="ic-try"><b>Try this:</b> ${i.tip}</p>
  </div>`;
}

/* ======================================================================
   Home screen app: service worker + "Add to home screen" hint
   ====================================================================== */

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  renderInstallHint();
});
function isStandalone() {
  return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function renderInstallHint() {
  const slot = document.getElementById('installSlot');
  if (!slot || slot.dataset.ready !== '1') return;
  let dismissed = false;
  try { dismissed = localStorage.getItem('ls-install-dismissed') === '1'; } catch (e) {}
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isStandalone() || dismissed || (!deferredInstall && !ios)) { slot.innerHTML = ''; return; }
  const body = deferredInstall
    ? '<button class="btn btn-ghost" onclick="installApp()">📲 Add Life Score to your home screen</button>'
    : '<p><b>📲 Keep it one tap away:</b> tap <b>Share</b> <span aria-hidden="true">⬆︎</span> then <b>“Add to Home Screen”</b>.</p>';
  slot.innerHTML = `<div class="install-hint">${body}<button class="link-btn install-x" onclick="dismissInstall()">Not now</button></div>`;
}
function showInstallHint() {
  const slot = document.getElementById('installSlot');
  if (slot) { slot.dataset.ready = '1'; renderInstallHint(); }
}
async function installApp() {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  try { await deferredInstall.userChoice; } catch (e) {}
  deferredInstall = null;
  renderInstallHint();
}
function dismissInstall() {
  try { localStorage.setItem('ls-install-dismissed', '1'); } catch (e) {}
  renderInstallHint();
}

/* ======================================================================
   Share card — a story-size picture of today's reels (no habit names)
   ====================================================================== */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

async function drawShareCard(today, stats) {
  try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
  const W = 1080, H = 1920;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const amber = '#FFB547', ink = '#F6EFE6';
  const serif = "'Fraunces', Georgia, serif", sans = "'Inter', system-ui, -apple-system, sans-serif", mono = "'Space Mono', ui-monospace, monospace";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0E0B1A'); bg.addColorStop(0.6, '#17111F'); bg.addColorStop(1, '#2A1527');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H * 1.02, 40, W / 2, H * 1.02, H * 0.6);
  glow.addColorStop(0, 'rgba(255,122,69,.45)'); glow.addColorStop(0.5, 'rgba(255,181,71,.12)'); glow.addColorStop(1, 'rgba(255,181,71,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const spaced = (txt, x, y, spacing) => {
    const chars = [...txt]; const widths = chars.map(ch => ctx.measureText(ch).width);
    let total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let cx = x - total / 2;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += widths[i] + spacing; });
    ctx.textAlign = 'center';
  };
  ctx.fillStyle = amber; ctx.font = `700 34px ${mono}`;
  spaced('LIFE SCORE', W / 2, 150, 14);
  ctx.fillStyle = 'rgba(246,239,230,.7)'; ctx.font = `500 34px ${sans}`;
  ctx.fillText(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), W / 2, 210);

  const head = today.total.jackpot ? '🎰 JACKPOT' : `Today: ${RATINGS[today.total.index]}`;
  ctx.fillStyle = today.total.jackpot ? amber : ink; ctx.font = `600 104px ${serif}`;
  ctx.fillText(head, W / 2, 340);

  // Reels
  const n = REELS.length, cols = 3, rows = Math.ceil(n / cols), gap = 36;
  const areaTop = 450, areaH = 1080;
  let rh = Math.min(520, (areaH - gap * (rows - 1)) / rows);
  let rw = Math.min(290, rh / 1.8);
  rh = rw * 1.8;
  const gridH = rows * rh + (rows - 1) * gap;
  const y0 = areaTop + (areaH - gridH) / 2;
  REELS.forEach((r, i) => {
    const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), col = i % cols;
    const rowW = inRow * rw + (inRow - 1) * gap;
    const x = (W - rowW) / 2 + col * (rw + gap), y = y0 + row * (rh + gap);
    const idx = today[r.key] ? today[r.key].index : 0;
    const win = idx === 4;
    ctx.save();
    if (win) { ctx.shadowColor = 'rgba(255,181,71,.6)'; ctx.shadowBlur = 40; }
    roundRect(ctx, x, y, rw, rh, rw * 0.16);
    const rg = ctx.createLinearGradient(0, y, 0, y + rh); rg.addColorStop(0, '#1F1A2B'); rg.addColorStop(1, '#120F1A');
    ctx.fillStyle = rg; ctx.fill();
    ctx.restore();
    ctx.lineWidth = win ? 5 : 3; ctx.strokeStyle = win ? amber : 'rgba(255,181,71,.5)';
    roundRect(ctx, x, y, rw, rh, rw * 0.16); ctx.stroke();
    const cx = x + rw / 2, s = rw / 290;
    ctx.fillStyle = ink; ctx.font = `700 ${Math.round(26 * s)}px ${mono}`;
    spaced(String(r.short).toUpperCase().slice(0, 11), cx, y + rh * 0.15, 3 * s);
    ctx.font = `${Math.round(88 * s)}px system-ui, 'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji'`;
    ctx.fillText(r.emoji, cx, y + rh * 0.38);
    const word = (r.key === 'total' && today.total.jackpot) ? 'JACKPOT' : RATINGS[idx];
    ctx.fillStyle = '#FFF6EA'; ctx.font = `800 ${Math.round(46 * s)}px ${sans}`;
    ctx.fillText(word, cx, y + rh * 0.62);
    for (let k = 0; k < 5; k++) {
      const dx = cx + (k - 2) * 30 * s, dy = y + rh * 0.82;
      ctx.beginPath(); ctx.arc(dx, dy, 9 * s, 0, Math.PI * 2);
      ctx.fillStyle = k <= idx ? amber : 'rgba(255,255,255,.14)'; ctx.fill();
    }
  });

  // Footer
  let fy = 1640;
  if (stats && stats.streak > 0) {
    ctx.fillStyle = ink; ctx.font = `700 44px ${sans}`;
    ctx.fillText(`🔥 ${stats.streak}-day streak`, W / 2, fy); fy += 80;
  }
  ctx.fillStyle = 'rgba(246,239,230,.85)'; ctx.font = `italic 500 52px ${serif}`;
  ctx.fillText('What we don\u2019t quit, we choose.', W / 2, fy);
  ctx.fillStyle = amber; ctx.font = `700 40px ${sans}`;
  ctx.fillText('checkhabits.com', W / 2, fy + 80);
  return c;
}

async function shareReels(today, stats, btn) {
  if (btn) btn.disabled = true;
  try {
    const canvas = await drawShareCard(today, stats);
    const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
    const file = new File([blob], 'my-life-score.png', { type: 'image/png' });
    if (typeof fbq !== 'undefined') fbq('trackCustom', 'ShareReels');
    if (typeof ttq !== 'undefined') ttq.track('Share');
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'My Life Score today', text: 'My freedom score today 🎰 checkhabits.com' }); }
      catch (e) { /* closed the share sheet */ }
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'my-life-score.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

/* ======================================================================
   Email settings — evening reminder + Sunday Reset
   ====================================================================== */

function userTimeZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'; } catch (e) { return 'America/New_York'; }
}
// Keeps the account's email and time zone current, so reminders arrive at 8 pm local time.
async function syncEmailPrefs(user) {
  if (!user || !user.email) return;
  try {
    await supabaseClient.from('email_prefs').upsert({ user_id: user.id, email: user.email, tz: userTimeZone(), updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  } catch (e) { /* emails are optional */ }
}
async function renderEmailSettings(containerEl, user) {
  if (!containerEl || !user) return;
  let prefs = { remind: true, weekly: true };
  try {
    const { data } = await supabaseClient.from('email_prefs').select('remind, weekly').eq('user_id', user.id).maybeSingle();
    if (data) prefs = data;
  } catch (e) {}
  containerEl.innerHTML = `
    <label class="switch-row"><span><b>Evening reminder</b><small>8 pm your time — only if you haven't checked in yet.</small></span>
      <input type="checkbox" data-pref="remind" ${prefs.remind ? 'checked' : ''}><i class="switch"></i></label>
    <label class="switch-row"><span><b>Sunday Reset ${hasPremium() ? '' : '<em class="pro-tag">✨ Premium</em>'}</b><small>Your week in one email, Sunday evening.${hasPremium() ? '' : ' Free for your first two weeks.'}</small></span>
      <input type="checkbox" data-pref="weekly" ${prefs.weekly ? 'checked' : ''}><i class="switch"></i></label>
    <p class="msg" id="emailMsg"></p>`;
  containerEl.onchange = async e => {
    const key = e.target.dataset.pref;
    if (!key) return;
    const msg = containerEl.querySelector('#emailMsg');
    const { error } = await supabaseClient.from('email_prefs').update({ [key]: e.target.checked }).eq('user_id', user.id);
    msg.textContent = error ? 'Could not save — try again.' : 'Saved.';
    msg.className = 'msg ' + (error ? 'error' : 'success');
    if (error) e.target.checked = !e.target.checked;
  };
}

/* ======================================================================
   Premium — Stripe payment links + subscription status
   ----------------------------------------------------------------------
   Paste the Stripe links below. The person's account id travels as
   client_reference_id, so the webhook knows who paid.
   ====================================================================== */

const PREMIUM = {
  monthly: 'https://buy.stripe.com/7sY8wO2YL25gaDlcT1cV200',   // $6.99 / month, no Stripe trial (LIVE)
  yearly: 'https://buy.stripe.com/3cI6oG2YL5hs5j106fcV201',    // $39.99 / year, no Stripe trial (LIVE)
  portal: 'https://billing.stripe.com/p/login/7sY8wO2YL25gaDlcT1cV200',    // customer portal login (LIVE)
  priceMonthly: '$6.99', priceYearly: '$39.99', yearlyPerMonth: '$3.33'
};
const FREE_HISTORY_DAYS = 7;
// Every new account gets Premium free for its first 7 days — no card. Then it drops back to free.
const FREE_TRIAL_DAYS = 7;
let premiumState = { premium: false, row: null, trial: false, trialEnd: null };

function freeTrialEnd(user) {
  const t = user && Date.parse(user.created_at || '');
  return t ? new Date(t + FREE_TRIAL_DAYS * 86400000) : null;
}
function trialDaysLeft() {
  if (!premiumState.trial || !premiumState.trialEnd) return 0;
  return Math.max(1, Math.ceil((premiumState.trialEnd - Date.now()) / 86400000));
}

function isPremiumRow(row) {
  return !!row && ['trialing', 'active', 'past_due'].includes(row.status);
}
async function loadPremium(user) {
  premiumState = { premium: false, row: null, trial: false, trialEnd: null };
  if (!user) return premiumState;
  try {
    const { data } = await supabaseClient.from('subscriptions').select('*').eq('user_id', user.id).maybeSingle();
    premiumState.row = data || null;
    premiumState.premium = isPremiumRow(data);
  } catch (e) { /* treat as free */ }
  const end = freeTrialEnd(user);
  premiumState.trialEnd = end;
  if (!premiumState.premium && end && end > new Date()) { premiumState.premium = true; premiumState.trial = true; }
  return premiumState;
}

// The free week just ended (and they didn't subscribe): show "what you'd keep" once.
function maybeShowTrialEnded(user) {
  const end = premiumState.trialEnd;
  if (premiumState.premium || !user || !end) return;
  const since = Date.now() - end;
  if (since < 0 || since > 21 * 86400000) return;
  const key = 'ls-trial-ended-' + user.id;
  try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch (e) { return; }
  setTimeout(() => openPaywall('trialEnded'), 1200);
}

// "2 days of free Premium left" — the last few days of the free week.
function trialNoticeHtml() {
  if (!premiumState.trial) return '';
  const left = trialDaysLeft();
  if (left > 3) return `<div class="trial-chip">✨ Premium is on — free for ${plural(left, 'more day')}. No card needed.</div>`;
  return `<div class="trial-notice"><p><b>⏳ ${left === 1 ? 'Last day' : plural(left, 'day') + ' left'} of free Premium.</b> Keep your badges, full history, streak protector and your own habits.</p>
    <button class="btn" onclick="openPaywall('trialEnding')">Keep Premium</button></div>`;
}
function hasPremium() { return premiumState.premium; }

function checkoutUrl(plan, user) {
  const base = PREMIUM[plan];
  if (!base || !user) return '';
  const u = new URL(base);
  u.searchParams.set('client_reference_id', user.id);
  if (user.email) u.searchParams.set('prefilled_email', user.email);
  return u.toString();
}
function portalUrl(user) {
  if (!PREMIUM.portal) return 'mailto:support@checkhabits.com?subject=Manage%20my%20subscription';
  const u = new URL(PREMIUM.portal);
  if (user && user.email) u.searchParams.set('prefilled_email', user.email);
  return u.toString();
}
function fmtDate(iso) {
  return iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
}

// The paywall: shown when someone reaches for a Premium feature, or at a happy moment.
async function openPaywall(reason) {
  let user = null;
  try {
    if (typeof sbReady === 'function') await sbReady();
    const { data } = await supabaseClient.auth.getSession();
    user = data.session ? data.session.user : null;
  } catch (e) {}
  const headlines = {
    history: 'See every day, not just this week',
    customize: 'Add as many habits as you want',
    weekly: 'Keep your Sunday Reset',
    jackpot: 'That was a jackpot day. Keep going.',
    trialEnding: 'Keep everything you\u2019ve unlocked',
    trialEnded: 'Your free Premium week is over',
    badges: 'Your badges are waiting',
    streak: 'Don\u2019t lose what you\u2019ve built',
    default: 'Unlock your full freedom'
  };
  let modal = document.getElementById('payModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'payModal';
    modal.className = 'modal-backdrop';
    document.body.appendChild(modal);
    modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) modal.classList.add('hidden'); });
  }
  const ready = PREMIUM.monthly && PREMIUM.yearly;
  const planBtn = (plan, label, sub, best) => user && ready
    ? `<a class="plan${best ? ' best' : ''}" data-plan="${plan}" href="${checkoutUrl(plan, user)}">${best ? '<span class="plan-tag">Best value · save 52%</span>' : ''}<b>${label}</b><small>${sub}</small></a>`
    : `<div class="plan${best ? ' best' : ''}">${best ? '<span class="plan-tag">Best value · save 52%</span>' : ''}<b>${label}</b><small>${sub}</small></div>`;
  const kicker = premiumState.trial ? `✨ ${plural(trialDaysLeft(), 'day')} of free Premium left`
    : reason === 'trialEnded' ? '✨ Here\u2019s what you\u2019d keep' : '✨ Life Score Premium';
  modal.innerHTML = `<div class="modal-card pay-card" role="dialog" aria-modal="true" aria-labelledby="payTitle">
    <p class="pay-kicker">${kicker}</p>
    <h2 id="payTitle">${headlines[reason] || headlines.default}</h2>
    <ul class="pay-list">
      <li><b>Your whole history</b> — every day, every month, not just the last ${FREE_HISTORY_DAYS}.</li>
      <li><b>Sunday Reset</b> — your week in one email, every Sunday.</li>
      <li><b>Your own habits &amp; freedoms</b> — add anything that matters to you.</li>
      <li><b>Badges &amp; streak protection</b> — collect badges, and save your streak twice a month when life gets in the way.</li>
    </ul>
    <div class="plans">
      ${planBtn('yearly', `${PREMIUM.priceYearly} / year`, `just ${PREMIUM.yearlyPerMonth} a month`, true)}
      ${planBtn('monthly', `${PREMIUM.priceMonthly} / month`, 'cancel anytime', false)}
    </div>
    ${user ? (ready ? '' : '<p class="msg">Premium opens very soon.</p>') : `<a class="btn" href="history.html#join">Join free — get ${FREE_TRIAL_DAYS} days of Premium, no card</a>`}
    <p class="pay-fine">${user ? 'Your plan renews automatically at the price shown until you cancel. Cancel anytime in My days → Manage subscription.' : `New accounts get ${FREE_TRIAL_DAYS} days of Premium free. No card, no automatic charge — it simply switches back to the free plan.`} <a href="terms.html">Terms</a> · <a href="refund.html">Refunds</a></p>
    <button class="link-btn pay-later" data-close>Not now</button>
  </div>`;
  modal.querySelectorAll('a.plan').forEach(a => a.addEventListener('click', () => {
    const plan = a.dataset.plan;
    if (typeof fbq !== 'undefined') fbq('track', 'InitiateCheckout', { value: plan === 'yearly' ? 39.99 : 6.99, currency: 'USD', content_name: 'premium_' + plan });
    if (typeof ttq !== 'undefined') ttq.track('InitiateCheckout', { value: plan === 'yearly' ? 39.99 : 6.99, currency: 'USD' });
  }));
  modal.classList.remove('hidden');
  if (typeof fbq !== 'undefined') fbq('trackCustom', 'PaywallView', { reason: reason || 'default' });
}

// A happy moment to offer Premium: the 3rd day logged, or a jackpot — once each.
function maybeOfferPremium(stats, today) {
  if (hasPremium() || !stats) return;
  let key = null, reason = null;
  if (today && today.total && today.total.jackpot) { key = 'jackpot'; reason = 'jackpot'; }
  else if (stats.totalDays === 3) { key = 'day3'; reason = 'streak'; }
  else if (stats.totalDays === 7) { key = 'day7'; reason = 'history'; }
  if (!key) return;
  try {
    if (localStorage.getItem('ls-offer-' + key)) return;
    localStorage.setItem('ls-offer-' + key, '1');
  } catch (e) { return; }
  setTimeout(() => openPaywall(reason), 2600);
}

// Premium card on My days.
function renderPremiumCard(el, user) {
  if (!el) return;
  const row = premiumState.row;
  if (premiumState.trial) {
    el.innerHTML = `<p class="pay-kicker">✨ Free Premium week</p><h2>Premium is on</h2>
      <p class="muted">Free until ${fmtDate(premiumState.trialEnd.toISOString())} — ${plural(trialDaysLeft(), 'day')} left. No card needed: after that you go back to the free plan unless you choose to keep Premium for ${PREMIUM.priceYearly}/year or ${PREMIUM.priceMonthly}/month.</p>
      <button class="btn" onclick="openPaywall('trialEnding')">Keep Premium</button>`;
  } else if (premiumState.premium) {
    let line;
    if (row.status === 'trialing' && row.trial_end) line = `Free trial — ends ${fmtDate(row.trial_end)}.`;
    else if (row.cancel_at_period_end) line = `Cancelled — Premium stays on until ${fmtDate(row.current_period_end)}.`;
    else if (row.status === 'past_due') line = 'Your last payment didn\u2019t go through — please update your card.';
    else line = `Renews ${fmtDate(row.current_period_end)} (${row.plan === 'year' ? 'yearly' : 'monthly'}).`;
    el.innerHTML = `<p class="pay-kicker">✨ Premium</p><h2>You're Premium</h2><p class="muted">${line}</p>
      <a class="btn btn-ghost" href="${portalUrl(user)}" target="_blank" rel="noopener">Manage subscription</a>`;
  } else {
    el.innerHTML = `<p class="pay-kicker">✨ Life Score Premium</p><h2>See your whole journey</h2>
      <p class="muted">Every day you've logged, your Sunday Reset, badges, streak protection and your own habits. ${PREMIUM.priceYearly}/year or ${PREMIUM.priceMonthly}/month. Cancel anytime.</p>
      <button class="btn" onclick="openPaywall('default')">Get Premium</button>`;
  }
}

// Day table with the free/Premium window; older days stay saved, just locked.
function renderHistoryTable(containerEl, rows, sinceDateStr) {
  const premium = hasPremium();
  renderDayTable(containerEl, rows, sinceDateStr, premium ? 3650 : FREE_HISTORY_DAYS - 1);
  if (premium || !containerEl) return;
  const cutoff = addDaysStr(localDateStr(), -(FREE_HISTORY_DAYS - 1));
  const older = rowsByDay(rows, sinceDateStr).filter(d => d.day < cutoff).length;
  if (older > 0) {
    containerEl.insertAdjacentHTML('beforeend', `<div class="locked-days">🔒 ${plural(older, 'older day')} saved. <button class="link-btn" onclick="openPaywall('history')">See your whole history with Premium</button></div>`);
  }
}

/* ======================================================================
   Levels, badges & streak protection
   ====================================================================== */

const LEVELS = [
  { name: 'Starting Out', xp: 0 }, { name: 'Aware', xp: 100 }, { name: 'Unhooked', xp: 300 },
  { name: 'Steady', xp: 600 }, { name: 'Free Mind', xp: 1000 }, { name: 'Grounded', xp: 1600 },
  { name: 'Rising', xp: 2400 }, { name: 'Unshakable', xp: 3400 }, { name: 'Liberated', xp: 4600 },
  { name: 'Unstoppable', xp: 6000 }
];
function levelFor(xp) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const next = LEVELS[i + 1] || null;
  const pct = next ? Math.round(((xp - LEVELS[i].xp) / (next.xp - LEVELS[i].xp)) * 100) : 100;
  return { num: i + 1, name: LEVELS[i].name, xp, next, pct };
}

function cameBack(stats) {
  const d = stats.days || [];
  for (let i = 0; i + 1 < d.length; i++) {
    if (daysBetween(d[i].day, d[i + 1].day) === 1 && rateDay(d[i].names).total.index <= 1) return true;
  }
  return false;
}
function longestComeback(stats) {
  return Object.entries(stats.clean || {}).filter(([n]) => stats.slipped && stats.slipped.has(n)).reduce((m, [, v]) => Math.max(m, v), 0);
}
const BADGES = [
  { id: 'first', icon: '🎰', name: 'First spin', desc: 'Your first honest check-in.', test: s => s.totalDays >= 1 },
  { id: 'streak3', icon: '🔥', name: '3 in a row', desc: 'Three days checked in, back to back.', test: s => s.best >= 3 },
  { id: 'comeback', icon: '🤝', name: 'Came back', desc: 'Logged a rough day — and showed up again the next day.', test: s => cameBack(s) },
  { id: 'jackpot1', icon: '⭐', name: 'First jackpot', desc: 'Every freedom Excellent in one day.', test: s => s.jackpots >= 1 },
  { id: 'streak7', icon: '📅', name: 'One full week', desc: 'A 7-day streak.', test: s => s.best >= 7 },
  { id: 'free7', icon: '🕊️', name: '7 days free', desc: 'A habit that used to show up stayed away for 7 days.', test: s => longestComeback(s) >= 7 },
  { id: 'level5', icon: '💎', name: 'Free Mind', desc: 'Reached level 5.', test: s => (s.xp || 0) >= 1000 },
  { id: 'jackpot5', icon: '🌟', name: 'Five jackpots', desc: 'Five perfect days.', test: s => s.jackpots >= 5 },
  { id: 'streak30', icon: '🏆', name: '30-day streak', desc: 'A month of showing up.', test: s => s.best >= 30 },
  { id: 'free30', icon: '🦅', name: '30 days free', desc: 'A habit that used to show up stayed away for 30 days.', test: s => longestComeback(s) >= 30 }
];

const FREEZES_PER_MONTH = 2;
function frozenDaysOf(user) {
  const f = user && user.user_metadata && user.user_metadata.ls_freezes;
  return Array.isArray(f) ? f.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)) : [];
}
function freezesLeft(user) {
  const month = localDateStr().slice(0, 7);
  return Math.max(0, FREEZES_PER_MONTH - frozenDaysOf(user).filter(d => d.slice(0, 7) === month).length);
}
async function protectStreak(user, day) {
  const list = [...new Set([...frozenDaysOf(user), day])].slice(-24);
  const { data, error } = await supabaseClient.auth.updateUser({ data: { ls_freezes: list } });
  if (error) throw error;
  return data.user;
}

// Shows a "protect your streak" offer when yesterday was missed (Premium uses it, free sees the paywall).
function protectorHtml(stats, user) {
  if (!stats || !stats.brokenYesterday || !user) return '';
  if (!hasPremium()) {
    return `<div class="protector"><p><b>🛡 Missed yesterday?</b> Premium can save your streak — twice a month.</p>
      <button class="btn btn-ghost" onclick="openPaywall('streak')">Protect my streak</button></div>`;
  }
  const left = freezesLeft(user);
  if (!left) return `<div class="protector"><p><b>🛡 No streak protectors left this month.</b> Start fresh today — every honest day counts.</p></div>`;
  return `<div class="protector"><p><b>🛡 Missed yesterday?</b> Use a streak protector to keep your streak. ${plural(left, 'protector')} left this month.</p>
    <button class="btn" data-protect="${stats.yesterday}">Protect my streak</button></div>`;
}

// Level bar + badges. Free: level and earned count; Premium: the full collection.
function renderProgress(el, stats) {
  if (!el) return;
  if (!stats || !stats.totalDays) { el.innerHTML = ''; return; }
  const lv = levelFor(stats.xp || 0);
  const earned = BADGES.filter(b => b.test(stats));
  const levelHtml = `<div class="lvl">
      <div class="lvl-top"><span class="lvl-num">Level ${lv.num}</span><b>${lv.name}</b><span class="lvl-xp">${lv.xp} XP</span></div>
      <div class="lvl-bar"><i style="width:${lv.pct}%"></i></div>
      <p class="lvl-next">${lv.next ? `${lv.next.xp - lv.xp} XP to <b>${lv.next.name}</b> · +10 for every check-in, +1 for every habit you stayed free of` : 'Top level reached. Unstoppable.'}</p>
    </div>`;
  const badgesHtml = hasPremium()
    ? `<div class="badges">${BADGES.map(b => {
        const got = earned.includes(b);
        return `<div class="badge${got ? ' got' : ''}" title="${b.desc}"><span class="b-icon">${got ? b.icon : '🔒'}</span><b>${b.name}</b><small>${b.desc}</small></div>`;
      }).join('')}</div>`
    : `<div class="badges-locked"><p>🏅 You've earned <b>${earned.length} of ${BADGES.length}</b> badges.</p>
        <button class="link-btn" onclick="openPaywall('badges')">See your badge collection with Premium</button></div>`;
  el.innerHTML = levelHtml + `<h3 class="clean-head">Badges</h3>` + badgesHtml;
}
