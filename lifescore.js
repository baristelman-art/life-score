/*
  Life Score — five freedoms, rated for today.
  Shared by every page: habits, ratings, reels, sound, the day-by-day
  table and account helpers all live here so the pages never drift apart.
*/

/* ======================================================================
   Freedoms and habits
   ====================================================================== */

const FREEDOMS = [
  { key: 'mental',    short: 'Mental',    label: 'Be Mentally Free',    emoji: '🧠', color: '#3FA9FF',
    items: ['Overthinking about others', 'Overvaluing material things', 'Dwelling on the past', 'Worrying about the future', 'Constant complaining'] },
  { key: 'financial', short: 'Financial', label: 'Be Financially Free', emoji: '💰', color: '#FFD23F',
    items: ['Lack of focus at work', 'Neglecting self-development', 'Unnecessary spending', 'Gambling'] },
  { key: 'physical',  short: 'Physical',  label: 'Be Physically Free',  emoji: '💪', color: '#39FF88',
    items: ['Sedentary lifestyle', 'Overeating', 'Eating junk food', 'Smoking, alcohol, or drugs', 'Poor posture'] },
  { key: 'time',      short: 'Time',      label: 'Be Time-Free',        emoji: '⏳', color: '#B45CFF',
    items: ['Mindless living', 'Procrastination', 'Excessive gaming', 'Wasting time on TV and the internet'] },
  { key: 'social',    short: 'Social',    label: 'Be Socially Free',    emoji: '🤝', color: '#22F0E6',
    items: ['Prejudice', 'Gossiping', 'Lack of boundaries', 'Talking too much', 'Inability to say no'] }
];

// The sixth reel: all five together.
const TOTAL_REEL = { key: 'total', short: 'Total', label: 'Total', emoji: '⭐', color: '#FF4FD8' };
const REELS = [...FREEDOMS, TOTAL_REEL];
const ALL_HABITS = FREEDOMS.flatMap(f => f.items);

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
  return [...new Set((row && row.habits || []).map(h => h && h.name).filter(n => valid.has(n)))];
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

function wordHtml(idx, text) {
  return `<div class="word r${idx}">${text || RATINGS[idx]}</div>`;
}

function setDots(el, idx) {
  el.querySelectorAll('.reel-dots i').forEach((d, k) => d.classList.toggle('on', k <= idx));
}

// Builds the 6 reels into a container. Each reel window has three parts:
// the freedom's name on top, the rating in the middle (this part spins),
// and five indicator dots at the bottom.
function createReelBank(containerEl, opts) {
  const quiet = !!(opts && opts.quiet);
  containerEl.classList.add('reel-bank');
  containerEl.innerHTML = REELS.map(r => `
    <div class="reel" data-key="${r.key}" style="--c:${r.color}">
      <div class="reel-window">
        <div class="band band-name"><span>${r.short}</span></div>
        <div class="band band-word"><div class="reel-strip">${wordHtml(2)}</div></div>
        <div class="band band-icon"><span class="reel-icon">${r.emoji}</span><span class="reel-dots"><i></i><i></i><i></i><i></i><i></i></span></div>
        <div class="reel-shade"></div>
      </div>
    </div>`).join('');

  const reels = REELS.map(r => ({ def: r, el: containerEl.querySelector(`.reel[data-key="${r.key}"]`) }));
  reels.forEach(({ el }) => {
    const idx = randomIndex();
    el.querySelector('.reel-strip').innerHTML = wordHtml(idx);
    el.querySelector('.reel-strip').firstElementChild.className = `word r${idx}`;
    el.className = `reel landed r${idx}`;
    setDots(el, idx);
  });

  function spinOne(i, idx, delay, text) {
    const { el } = reels[i];
    return new Promise(resolve => {
      setTimeout(() => {
        const strip = el.querySelector('.reel-strip');
        const n = REDUCED_MOTION ? 3 : 14 + i * 2;
        let html = wordHtml(idx, text);
        for (let k = 0; k < n; k++) html += wordHtml(randomIndex());
        strip.innerHTML = html;
        const h = el.querySelector('.band-word').offsetHeight;
        strip.style.setProperty('--bh', h + 'px');
        strip.style.transition = 'none';
        strip.style.transform = `translateY(${-n * h}px)`;
        el.className = 'reel spinning';
        strip.offsetHeight; // reflow
        const dur = REDUCED_MOTION ? 300 : 1100 + i * 180;
        strip.style.transition = `transform ${dur}ms cubic-bezier(.12,.72,.18,1.06)`;
        strip.style.transform = 'translateY(0)';

        // Ticks (and flickering dots) while the reel turns.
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

// Returns { user, isNewAccount }.
async function signInOrSignUp(email, password) {
  if (!isValidEmail(email)) throw new Error('Enter a valid email address.');
  if (!password || password.length < 6) throw new Error('Password needs at least 6 characters.');

  const { data: signInData, error: signInError } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (!signInError && signInData && signInData.user) return { user: signInData.user, isNewAccount: false };

  const { data: signUpData, error: signUpError } = await supabaseClient.auth.signUp({ email, password });
  const alreadyRegistered = (signUpError && /already|registered|exists/i.test(signUpError.message || ''))
    || (signUpData && signUpData.user && Array.isArray(signUpData.user.identities) && signUpData.user.identities.length === 0);
  if (alreadyRegistered) {
    throw new Error('That email already has an account and the password doesn\'t match. Tap "Forgot password?" below.');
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
      throw new Error('There is no account with that email yet — just pick a password to join.');
    }
    if (m.includes('rate') || m.includes('seconds')) throw new Error('Too many codes requested — wait a minute and try again.');
    throw new Error(error.message);
  }
}

async function resetWithCode(email, code, newPassword) {
  const token = String(code || '').replace(/\D/g, '');
  if (token.length < 6) throw new Error('Enter the 6-digit code from the email.');
  if (!newPassword || newPassword.length < 6) throw new Error('New password needs at least 6 characters.');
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
  const r = rateDay(markedNames);
  const payload = {
    habits: [...markedNames].map(name => ({ name, choice: 'quit' })),
    // Older columns kept filled so the table stays valid: number marked per freedom.
    mental_days: r.mental.marked,
    physical_days: r.physical.marked,
    financial_days: r.financial.marked,
    temporal_days: r.time.marked
  };
  const { data: existing, error: findError } = await supabaseClient
    .from('reports').select('id').eq('user_id', userId)
    .gte('created_at', start.toISOString()).lt('created_at', end.toISOString())
    .limit(1).maybeSingle();
  if (findError) return { error: findError };
  if (existing) return await supabaseClient.from('reports').update(payload).eq('id', existing.id);
  return await supabaseClient.from('reports').insert({ user_id: userId, ...payload });
}

async function fetchReports(userId) {
  const { data, error } = await supabaseClient
    .from('reports').select('habits, created_at').eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw new Error('Could not load your days: ' + error.message);
  return data || [];
}
