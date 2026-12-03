/* =========================================================
   StudySphere - script.js
   Sections: 1 Helpers | 2 Data | 3 Navigation | 4 Dashboard | 5 Planner
             6 Pomodoro | 7 Assignments | 8 Notes | 9 Analytics | 10 Subjects
             11 Settings | 12 Start-up
   ========================================================= */

/* ---------- 1. Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayISO = () => iso(new Date());
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
const toDate = s => new Date(s + 'T00:00:00');
const fmt = s => toDate(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const daysFromToday = s => Math.round((toDate(s) - toDate(todayISO())) / 86400000);

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* Validation: marks empty fields red and shows a message. Returns true if OK. */
function validate(form, rules) {
  $$('.invalid', form).forEach(el => el.classList.remove('invalid'));
  for (const [name, check, msg] of rules) {
    const el = form.elements[name];
    if (!check(el.value.trim())) { el.classList.add('invalid'); el.focus(); toast(msg); return false; }
  }
  return true;
}

function resetForm(form, addLabel, title, titleText) {
  form.reset();
  form.elements.id && (form.elements.id.value = '');
  $('button[type=submit]', form).textContent = addLabel;
  $('[data-cancel]', form) && ($('[data-cancel]', form).hidden = true);
  title && (title.textContent = titleText);
  $$('.invalid', form).forEach(el => el.classList.remove('invalid'));
}
function startEdit(form, item, saveLabel, title, titleText) {
  Object.keys(item).forEach(k => form.elements[k] && (form.elements[k].value = item[k]));
  $('button[type=submit]', form).textContent = saveLabel;
  $('[data-cancel]', form).hidden = false;
  title.textContent = titleText;
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ---------- 2. Data (saved in LocalStorage) ---------- */
const KEY = 'studysphere_v1';
const QUOTES = [
  'Small steps every day lead to big results.',
  'Do something today that your future self will thank you for.',
  'Focus on progress, not perfection.',
  'The secret of getting ahead is getting started.',
  "You don't have to be great to start, but you have to start to be great.",
  'Discipline is choosing what you want most over what you want now.',
  'Study hard now, celebrate later.',
  'One hour of focused study beats three hours of distraction.',
  'Your only limit is the effort you put in today.',
  'Consistency beats intensity.'
];

function sampleData() {
  const log = [];
  [[5, 'Mathematics', 90], [5, 'Physics', 45], [4, 'Data Structures', 120], [3, 'Mathematics', 60],
   [3, 'English', 40], [2, 'Data Structures', 100], [2, 'Physics', 50], [1, 'Data Structures', 110],
   [1, 'Mathematics', 50], [0, 'Data Structures', 50]]
    .forEach(([d, subject, mins]) => log.push({ date: addDays(-d), subject, mins }));
  const T = (title, subject, d, priority, done) => ({ id: uid(), title, subject, date: addDays(d), priority, done, doneOn: done ? addDays(d) : '' });
  const A = (title, subject, d, done) => ({ id: uid(), title, subject, due: addDays(d), done });
  return {
    name: 'Aarav', theme: 'light', dailyGoal: 3, sessions: 4,
    subjects: [
      { id: uid(), name: 'Mathematics', goal: 8 }, { id: uid(), name: 'Data Structures', goal: 8 },
      { id: uid(), name: 'Physics', goal: 5 }, { id: uid(), name: 'English', goal: 3 }
    ],
    tasks: [
      T('Solve calculus problem set', 'Mathematics', 0, 'High', false),
      T('Revise linked lists', 'Data Structures', 0, 'Medium', false),
      T('Read Chapter 5 - Optics', 'Physics', 1, 'Low', false),
      T('Practice binary trees', 'Data Structures', 2, 'High', false),
      T('Essay outline', 'English', 3, 'Medium', false),
      T('Matrices worksheet', 'Mathematics', -1, 'Medium', true),
      T('Physics formula sheet', 'Physics', -2, 'Low', true),
      T('Stack and queue notes', 'Data Structures', -3, 'High', true)
    ],
    assignments: [
      A('DSA lab record', 'Data Structures', 2, false), A('Maths assignment 3', 'Mathematics', 5, false),
      A('Physics lab report', 'Physics', -2, false), A('English presentation', 'English', 9, false),
      A('Maths assignment 2', 'Mathematics', -6, true)
    ],
    notes: [
      { id: uid(), title: 'Big-O cheat sheet', subject: 'Data Structures', body: 'O(1) constant\nO(log n) binary search\nO(n) linear scan\nO(n log n) merge sort\nO(n^2) bubble sort', updated: todayISO() },
      { id: uid(), title: "Newton's laws", subject: 'Physics', body: '1. Inertia\n2. F = m x a\n3. Action and reaction are equal and opposite.', updated: todayISO() },
      { id: uid(), title: 'Derivative rules', subject: 'Mathematics', body: 'Power rule: d/dx x^n = n x^(n-1)\nProduct rule: (uv)\' = u\'v + uv\'', updated: todayISO() }
    ],
    log
  };
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.tasks) return d; } catch (e) { /* ignore */ }
  return sampleData();
}
let S = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
save();

/* Derived numbers */
const minsOn = date => S.log.filter(l => l.date === date).reduce((a, l) => a + l.mins, 0);
const lastDays = n => Array.from({ length: n }, (_, i) => addDays(i - (n - 1)));
const weekMins = () => lastDays(7).reduce((a, d) => a + minsOn(d), 0);
const totalHours = () => S.log.reduce((a, l) => a + l.mins, 0) / 60;
const hrs = m => (m / 60).toFixed(1);
const pct = (a, b) => b ? Math.min(100, Math.round(a / b * 100)) : 0;
function streak() {
  const days = new Set(S.log.filter(l => l.mins > 0).map(l => l.date));
  let n = 0, d = days.has(addDays(0)) ? 0 : 1;
  while (days.has(addDays(-d))) { n++; d++; }
  return n;
}
const asgStatus = a => a.done ? 'done' : (daysFromToday(a.due) < 0 ? 'overdue' : 'pending');
const bar = p => `<div class="bar"><i style="width:${p}%"></i></div>`;

/* Fill every <select data-subjects> with the current subjects */
function fillSubjects() {
  $$('select[data-subjects]').forEach(sel => {
    const old = sel.value;
    const all = sel.hasAttribute('data-all') ? '<option value="">All subjects</option>' : '';
    const names = S.subjects.map(s => s.name);
    sel.innerHTML = all + (names.length ? names : ['General']).map(n => `<option>${esc(n)}</option>`).join('');
    if ([...sel.options].some(o => o.value === old)) sel.value = old;
  });
}

/* ---------- 3. Navigation ---------- */
const TITLES = { dashboard: 'Dashboard', planner: 'Study Planner', pomodoro: 'Pomodoro Timer', assignments: 'Assignments', notes: 'My Notes', analytics: 'Progress Analytics', subjects: 'Subjects', settings: 'Settings' };
function showView() {
  const v = TITLES[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard';
  $$('.view').forEach(el => el.hidden = el.id !== 'view-' + v);
  $$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.view === v));
  $('#pageTitle').textContent = TITLES[v];
  document.title = TITLES[v] + ' | StudySphere';
  closeMenu(); window.scrollTo(0, 0);
  if (v === 'analytics') renderAnalytics();
}
const closeMenu = () => { $('#sidebar').classList.remove('open'); $('#overlay').classList.remove('show'); };
$('#menuBtn').onclick = () => { $('#sidebar').classList.add('open'); $('#overlay').classList.add('show'); };
$('#overlay').onclick = closeMenu;
window.addEventListener('hashchange', showView);

/* ---------- 4. Dashboard ---------- */
function updateClock() {
  const n = new Date(), h = n.getHours();
  $('#clock').textContent = `${pad(h)}:${pad(n.getMinutes())}:${pad(n.getSeconds())}`;
  $('#dateNow').textContent = n.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  $('#welcome').textContent = `${greet}, ${S.name}!`;
}
function renderDashboard() {
  const day = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  $('#quote').textContent = '"' + QUOTES[day % QUOTES.length] + '"';
  const done = S.tasks.filter(t => t.done).length;
  const pendingAsg = S.assignments.filter(a => !a.done).length;
  const goalMins = S.subjects.reduce((a, s) => a + s.goal * 60, 0);
  const stats = [
    ['🎯', S.dailyGoal + ' h', 'Daily study goal'], ['⏳', totalHours().toFixed(1) + ' h', 'Total study hours'],
    ['📌', pendingAsg, 'Pending assignments'], ['✅', done, 'Completed tasks'],
    ['📈', pct(weekMins(), goalMins) + '%', 'Weekly study progress'], ['🔥', streak() + ' days', 'Study streak']
  ];
  $('#stats').innerHTML = stats.map(([i, v, l]) => `<div class="stat"><div class="ico">${i}</div><b>${v}</b><span>${l}</span></div>`).join('');

  const todayM = minsOn(todayISO()), p = pct(todayM, S.dailyGoal * 60);
  $('#goalBox').innerHTML = `<div class="big-pct">${p}%</div>${bar(p)}<p class="muted" style="margin-top:8px">${hrs(todayM)} of ${S.dailyGoal} hours studied today.${p >= 100 ? ' Goal reached, great work!' : ''}</p>`;

  const up = S.assignments.filter(a => !a.done).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5);
  $('#deadlines').innerHTML = up.length ? up.map(a => {
    const d = daysFromToday(a.due);
    const label = d < 0 ? `${-d}d overdue` : d === 0 ? 'Due today' : d === 1 ? 'Tomorrow' : `In ${d} days`;
    return `<li class="item"><div class="grow"><b>${esc(a.title)}</b><small>${esc(a.subject)}, ${fmt(a.due)}</small></div><span class="chip ${d < 0 ? 'overdue' : d <= 2 ? 'soon' : 'pending'}">${label}</span></li>`;
  }).join('') : '<li class="empty">No pending deadlines. Add one in Assignments.</li>';

  const soon = S.assignments.filter(a => !a.done && daysFromToday(a.due) >= 0 && daysFromToday(a.due) <= 2);
  const od = S.assignments.filter(a => !a.done && daysFromToday(a.due) < 0);
  const rem = $('#reminder');
  rem.hidden = !(soon.length || od.length);
  rem.textContent = `⏰ Reminder: ${soon.length} assignment(s) due within 2 days` + (od.length ? ` and ${od.length} overdue.` : '.');

  const week = lastDays(7);
  const best = week.map(d => [d, minsOn(d)]).sort((a, b) => b[1] - a[1])[0];
  const wkDone = S.tasks.filter(t => t.done && t.doneOn && week.includes(t.doneOn)).length;
  $('#weekSummary').textContent = `Over the last 7 days you studied ${hrs(weekMins())} hours and finished ${wkDone} task(s). ` +
    (best[1] ? `Your best day was ${toDate(best[0]).toLocaleDateString('en-IN', { weekday: 'long' })} with ${hrs(best[1])} hours.` : 'Log a study session to see your best day.');
  $('#sideStreak').textContent = streak();
}

/* ---------- 5. Study Planner ---------- */
let plannerView = 'list', calMonth = new Date(), selDay = todayISO();
const taskForm = $('#taskForm');
const taskItem = t => `<li class="item ${t.done ? 'done' : ''}">
  <input type="checkbox" data-act="toggleTask" data-id="${t.id}" ${t.done ? 'checked' : ''} aria-label="Mark complete">
  <div class="grow"><b>${esc(t.title)}</b><small>${esc(t.subject)}, ${fmt(t.date)}</small></div>
  <span class="chip ${t.priority}">${t.priority}</span>
  <button class="mini" data-act="editTask" data-id="${t.id}" title="Edit" aria-label="Edit">✏️</button>
  <button class="mini" data-act="delTask" data-id="${t.id}" title="Delete" aria-label="Delete">🗑️</button></li>`;

function weekStart() { const d = new Date(); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
function renderPlanner() {
  const f = $('#taskFilter').value;
  let tasks = S.tasks.filter(t => f === 'all' || (f === 'done') === t.done).sort((a, b) => a.date.localeCompare(b.date));
  const box = $('#taskView');
  if (plannerView === 'week') {
    const ws = weekStart();
    box.innerHTML = '<div class="week">' + Array.from({ length: 7 }, (_, i) => {
      const d = new Date(ws); d.setDate(ws.getDate() + i); const k = iso(d);
      const dayTasks = tasks.filter(t => t.date === k);
      return `<div class="day ${k === todayISO() ? 'today' : ''}"><h5>${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</h5>${dayTasks.map(t => `<div class="t ${t.done ? 'done' : ''}">${esc(t.title)}</div>`).join('') || '<small>Free</small>'}</div>`;
    }).join('') + '</div>';
    return renderCalendar();
  }
  if (plannerView === 'today') tasks = tasks.filter(t => t.date === todayISO());
  box.innerHTML = tasks.length ? `<ul class="list">${tasks.map(taskItem).join('')}</ul>` : '<div class="empty">No tasks here yet. Add one above to plan your day.</div>';
  renderCalendar();
}
function renderCalendar() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#calTitle').textContent = calMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const withTasks = new Set(S.tasks.map(t => t.date));
  let h = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<div class="dow">${d}</div>`).join('') + '<span></span>'.repeat(first);
  for (let d = 1; d <= days; d++) {
    const k = `${y}-${pad(m + 1)}-${pad(d)}`;
    h += `<button type="button" data-act="pickDay" data-id="${k}" class="${k === todayISO() ? 'today ' : ''}${k === selDay ? 'sel ' : ''}${withTasks.has(k) ? 'has' : ''}">${d}</button>`;
  }
  $('#calendar').innerHTML = `<div class="cal">${h}</div>`;
  const dayTasks = S.tasks.filter(t => t.date === selDay);
  $('#dayPanel').innerHTML = `<h4>${fmt(selDay)}</h4>` + (dayTasks.length ? `<ul class="list">${dayTasks.map(taskItem).join('')}</ul>` : '<small>Nothing planned. Pick this date when adding a task.</small>');
}
taskForm.onsubmit = e => {
  e.preventDefault();
  const f = taskForm.elements;
  if (!validate(taskForm, [['title', v => v.length >= 3, 'Task title needs at least 3 characters.'], ['date', v => v, 'Please choose a date.']])) return;
  const data = { title: f.title.value.trim(), subject: f.subject.value, date: f.date.value, priority: f.priority.value };
  if (f.id.value) { Object.assign(S.tasks.find(t => t.id === f.id.value), data); toast('Task updated'); }
  else { S.tasks.push({ id: uid(), ...data, done: false, doneOn: '' }); toast('Task added'); }
  resetForm(taskForm, 'Add task', $('#taskFormTitle'), 'Add study task'); f.date.value = selDay;
  commit();
};
$('#plannerTabs').onclick = e => {
  const b = e.target.closest('[data-pv]'); if (!b) return;
  plannerView = b.dataset.pv; $$('#plannerTabs button').forEach(x => x.classList.toggle('active', x === b)); renderPlanner();
};
$('#taskFilter').onchange = renderPlanner;

/* ---------- 6. Pomodoro ---------- */
const MODES = { focus: 25, short: 5, long: 15 };
let mode = 'focus', remaining = 25 * 60, timer = null, endAt = 0;
function drawTimer() {
  const total = MODES[mode] * 60;
  $('#timeText').textContent = `${pad(Math.floor(remaining / 60))}:${pad(remaining % 60)}`;
  $('#ringFg').style.strokeDashoffset = 565.5 * (1 - remaining / total);
  document.title = timer ? `${$('#timeText').textContent} | StudySphere` : (TITLES[location.hash.slice(1)] || 'Dashboard') + ' | StudySphere';
}
function startTimer() { if (timer) return; endAt = Date.now() + remaining * 1000; timer = setInterval(tick, 250); }
function pauseTimer() { clearInterval(timer); timer = null; drawTimer(); }
function resetTimer() { pauseTimer(); remaining = MODES[mode] * 60; drawTimer(); }
function setMode(m) {
  pauseTimer(); mode = m; remaining = MODES[m] * 60;
  $$('#modeTabs button').forEach(b => b.classList.toggle('active', b.dataset.mode === m)); drawTimer();
}
function tick() {
  remaining = Math.max(0, Math.round((endAt - Date.now()) / 1000)); drawTimer();
  if (remaining > 0) return;
  pauseTimer();
  if (mode === 'focus') {
    S.sessions++; S.log.push({ date: todayISO(), subject: $('#pomoSubject').value || 'General', mins: 25 });
    toast('Study session complete! Time for a break.'); setMode(S.sessions % 4 === 0 ? 'long' : 'short'); commit();
  } else { toast('Break over. Ready to focus?'); setMode('focus'); }
}
function renderPomo() {
  const todayM = S.log.filter(l => l.date === todayISO()).reduce((a, l) => a + l.mins, 0);
  $('#pomoStats').textContent = `Sessions completed: ${S.sessions}. Studied today: ${todayM} min.`;
}
$('#pStart').onclick = startTimer; $('#pPause').onclick = pauseTimer; $('#pReset').onclick = resetTimer;
$('#modeTabs').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); };
$('#logForm').onsubmit = e => {
  e.preventDefault(); const f = e.target;
  if (!validate(f, [['mins', v => +v >= 5 && +v <= 600, 'Enter between 5 and 600 minutes.']])) return;
  S.log.push({ date: todayISO(), subject: f.subject.value, mins: Math.round(+f.mins.value) });
  f.mins.value = ''; toast('Study time logged'); commit();
};

/* ---------- 7. Assignments ---------- */
let asgFilter = 'all';
const asgForm = $('#asgForm');
function renderAssignments() {
  const c = { pending: 0, overdue: 0, done: 0 };
  S.assignments.forEach(a => c[asgStatus(a)]++);
  $('#asgCounts').innerHTML = `<span class="chip pending">${c.pending} pending</span><span class="chip overdue">${c.overdue} overdue</span><span class="chip done">${c.done} completed</span>`;
  const list = S.assignments.filter(a => asgFilter === 'all' || asgStatus(a) === asgFilter).sort((a, b) => a.due.localeCompare(b.due));
  $('#asgList').innerHTML = list.length ? list.map(a => `<li class="item ${a.done ? 'done' : ''}">
    <input type="checkbox" data-act="toggleAsg" data-id="${a.id}" ${a.done ? 'checked' : ''} aria-label="Mark submitted">
    <div class="grow"><b>${esc(a.title)}</b><small>${esc(a.subject)}, due ${fmt(a.due)}</small></div>
    <span class="chip ${asgStatus(a)}">${asgStatus(a)}</span>
    <button class="mini" data-act="editAsg" data-id="${a.id}" aria-label="Edit">✏️</button>
    <button class="mini" data-act="delAsg" data-id="${a.id}" aria-label="Delete">🗑️</button></li>`).join('')
    : '<li class="empty">Nothing in this list.</li>';
}
asgForm.onsubmit = e => {
  e.preventDefault(); const f = asgForm.elements;
  if (!validate(asgForm, [['title', v => v.length >= 3, 'Assignment title needs at least 3 characters.'], ['due', v => v, 'Please set a deadline.']])) return;
  const data = { title: f.title.value.trim(), subject: f.subject.value, due: f.due.value };
  if (f.id.value) { Object.assign(S.assignments.find(a => a.id === f.id.value), data); toast('Assignment updated'); }
  else { S.assignments.push({ id: uid(), ...data, done: false }); toast('Assignment added'); }
  resetForm(asgForm, 'Add assignment', $('#asgFormTitle'), 'Add assignment'); commit();
};
$('#asgTabs').onclick = e => {
  const b = e.target.closest('[data-af]'); if (!b) return;
  asgFilter = b.dataset.af; $$('#asgTabs button').forEach(x => x.classList.toggle('active', x === b)); renderAssignments();
};

/* ---------- 8. Notes ---------- */
const noteForm = $('#noteForm');
function renderNotes() {
  const q = $('#noteSearch').value.trim().toLowerCase(), sub = $('#noteSubject').value;
  const list = S.notes.filter(n => (!sub || n.subject === sub) && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q)))
    .sort((a, b) => b.updated.localeCompare(a.updated));
  const hl = t => { const s = esc(t); if (!q) return s; return s.replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[&<>"']/g, ''), 'gi'), m => `<mark>${m}</mark>`); };
  $('#noteList').innerHTML = list.length ? list.map(n => `<article class="note">
    <div><b>${hl(n.title)}</b><br><span class="chip">${esc(n.subject)}</span></div>
    <p>${hl(n.body)}</p>
    <div class="row"><small>${fmt(n.updated)}</small><span><button class="mini" data-act="editNote" data-id="${n.id}" aria-label="Edit">✏️</button><button class="mini" data-act="delNote" data-id="${n.id}" aria-label="Delete">🗑️</button></span></div></article>`).join('')
    : '<div class="empty" style="grid-column:1/-1">No notes found. Write one on the left.</div>';
}
noteForm.onsubmit = e => {
  e.preventDefault(); const f = noteForm.elements;
  if (!validate(noteForm, [['title', v => v.length >= 2, 'Give your note a title.'], ['body', v => v.length >= 3, 'The note cannot be empty.']])) return;
  const data = { title: f.title.value.trim(), subject: f.subject.value, body: f.body.value.trim(), updated: todayISO() };
  if (f.id.value) { Object.assign(S.notes.find(n => n.id === f.id.value), data); toast('Note updated'); }
  else { S.notes.push({ id: uid(), ...data }); toast('Note saved'); }
  resetForm(noteForm, 'Save note', $('#noteFormTitle'), 'New note'); commit();
};
$('#noteSearch').oninput = renderNotes; $('#noteSubject').onchange = renderNotes;

/* ---------- 9. Analytics ---------- */
const charts = {};
function drawChart(id, cfg) {
  const box = $('#' + id).parentElement;
  if (typeof Chart === 'undefined') { box.innerHTML = '<div class="empty">Chart.js could not load. Check your internet connection.</div>'; return; }
  charts[id] && charts[id].destroy();
  charts[id] = new Chart($('#' + id), cfg);
}
function renderAnalytics() {
  const days = lastDays(7), names = days.map(d => toDate(d).toLocaleDateString('en-IN', { weekday: 'short' }));
  const cs = getComputedStyle(document.body), muted = cs.getPropertyValue('--muted').trim(), line = cs.getPropertyValue('--line').trim();
  if (typeof Chart !== 'undefined') { Chart.defaults.color = muted; Chart.defaults.font.family = 'Plus Jakarta Sans, sans-serif'; }
  const opts = { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, grid: { color: line } }, x: { grid: { display: false } } } };
  drawChart('weeklyChart', { type: 'bar', data: { labels: names, datasets: [{ label: 'Hours', data: days.map(d => +hrs(minsOn(d))), backgroundColor: '#8b7cf6', borderRadius: 8 }] }, options: { ...opts, plugins: { legend: { display: false } } } });
  const done = S.tasks.filter(t => t.done).length;
  drawChart('taskChart', { type: 'doughnut', data: { labels: ['Completed', 'Pending'], datasets: [{ data: [done, S.tasks.length - done], backgroundColor: ['#34b98b', '#7cc4ff'], borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '65%' } });
  drawChart('prodChart', { type: 'line', data: { labels: names, datasets: [
    { label: 'Study hours', data: days.map(d => +hrs(minsOn(d))), borderColor: '#8b7cf6', backgroundColor: 'rgba(139,124,246,.15)', fill: true, tension: .4 },
    { label: 'Tasks completed', data: days.map(d => S.tasks.filter(t => t.doneOn === d).length), borderColor: '#4fb3f5', tension: .4 }] }, options: opts });

  const dayP = pct(minsOn(todayISO()), S.dailyGoal * 60), goalMins = S.subjects.reduce((a, s) => a + s.goal * 60, 0);
  const row = (l, p, note) => `<div class="bar-row"><div><span>${esc(l)}</span><span>${p}%</span></div>${bar(p)}<small>${note}</small></div>`;
  $('#goalBars').innerHTML = row('Today', dayP, `${hrs(minsOn(todayISO()))} of ${S.dailyGoal} h`) +
    row('This week', pct(weekMins(), goalMins), `${hrs(weekMins())} of ${goalMins / 60} h across all subjects`) +
    S.subjects.map(s => { const m = subMins(s.name); return row(s.name, pct(m, s.goal * 60), `${hrs(m)} of ${s.goal} h`); }).join('');
}
const subMins = name => lastDays(7).reduce((a, d) => a + S.log.filter(l => l.date === d && l.subject === name).reduce((x, l) => x + l.mins, 0), 0);

/* ---------- 10. Subjects ---------- */
function renderSubjects() {
  $('#subList').innerHTML = S.subjects.length ? S.subjects.map(s => {
    const m = subMins(s.name), p = pct(m, s.goal * 60);
    const open = S.tasks.filter(t => t.subject === s.name && !t.done).length;
    return `<div class="card sub-card hoverable"><div class="row"><h3 style="margin:0">${esc(s.name)}</h3><button class="mini" data-act="delSub" data-id="${s.id}" aria-label="Remove subject">🗑️</button></div>
      ${bar(p)}<p class="muted" style="margin-top:8px">${hrs(m)} of ${s.goal} h this week (${p}%)</p><small>${open} open task(s)</small></div>`;
  }).join('') : '<div class="empty" style="grid-column:1/-1">No subjects yet. Add your first one above.</div>';
}
$('#subForm').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements;
  if (!validate(e.target, [['name', v => v.length >= 2, 'Subject name needs at least 2 characters.'], ['goal', v => +v >= 1 && +v <= 40, 'Weekly goal must be 1 to 40 hours.']])) return;
  if (S.subjects.some(s => s.name.toLowerCase() === f.name.value.trim().toLowerCase())) { f.name.classList.add('invalid'); return toast('That subject already exists.'); }
  S.subjects.push({ id: uid(), name: f.name.value.trim(), goal: +f.goal.value });
  e.target.reset(); toast('Subject added'); commit();
};

/* ---------- 11. Settings ---------- */
function applyTheme() { document.documentElement.dataset.theme = S.theme; }
function setTheme(t) { S.theme = t; applyTheme(); save(); if (!$('#view-analytics').hidden) renderAnalytics(); }
$('#setLight').onclick = () => setTheme('light'); $('#setDark').onclick = () => setTheme('dark');
$('#themeQuick').onclick = () => setTheme(S.theme === 'dark' ? 'light' : 'dark');
$('#profileForm').onsubmit = e => {
  e.preventDefault(); const f = e.target.elements;
  if (!validate(e.target, [['name', v => v.length >= 2, 'Please enter your name.'], ['dailyGoal', v => +v >= .5 && +v <= 16, 'Daily target must be 0.5 to 16 hours.']])) return;
  S.name = f.name.value.trim(); S.dailyGoal = +f.dailyGoal.value; toast('Profile saved'); commit();
};
$('#resetBtn').onclick = () => {
  if (!confirm('Reset all data and restore the sample data? This cannot be undone.')) return;
  S = sampleData(); save(); applyTheme(); commit(); toast('Dashboard reset');
};

/* ---------- Actions (edit / delete / toggle buttons) ---------- */
const actions = {
  toggleTask: id => { const t = S.tasks.find(x => x.id === id); t.done = !t.done; t.doneOn = t.done ? todayISO() : ''; commit(); },
  editTask: id => startEdit(taskForm, S.tasks.find(t => t.id === id), 'Save changes', $('#taskFormTitle'), 'Edit task'),
  delTask: id => { if (confirm('Delete this task?')) { S.tasks = S.tasks.filter(t => t.id !== id); toast('Task deleted'); commit(); } },
  toggleAsg: id => { const a = S.assignments.find(x => x.id === id); a.done = !a.done; commit(); },
  editAsg: id => startEdit(asgForm, S.assignments.find(a => a.id === id), 'Save changes', $('#asgFormTitle'), 'Edit assignment'),
  delAsg: id => { if (confirm('Delete this assignment?')) { S.assignments = S.assignments.filter(a => a.id !== id); toast('Assignment deleted'); commit(); } },
  editNote: id => startEdit(noteForm, S.notes.find(n => n.id === id), 'Update note', $('#noteFormTitle'), 'Edit note'),
  delNote: id => { if (confirm('Delete this note?')) { S.notes = S.notes.filter(n => n.id !== id); toast('Note deleted'); commit(); } },
  delSub: id => { if (confirm('Remove this subject? Existing tasks and notes keep their label.')) { S.subjects = S.subjects.filter(s => s.id !== id); commit(); } },
  calPrev: () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCalendar(); },
  calNext: () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCalendar(); },
  pickDay: id => { selDay = id; taskForm.elements.date.value = id; renderCalendar(); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && actions[b.dataset.act]) actions[b.dataset.act](b.dataset.id);
  const c = e.target.closest('[data-cancel]');
  if (c) { const f = c.closest('form'); const map = { taskForm: ['Add task', '#taskFormTitle', 'Add study task'], asgForm: ['Add assignment', '#asgFormTitle', 'Add assignment'], noteForm: ['Save note', '#noteFormTitle', 'New note'] }[f.id]; resetForm(f, map[0], $(map[1]), map[2]); }
});

/* ---------- 12. Render everything & start ---------- */
function commit() { save(); renderAll(); }
function renderAll() {
  applyTheme(); fillSubjects();
  $('#sideName').textContent = S.name; $('#sideAvatar').textContent = $('#setAvatar').textContent = S.name.charAt(0).toUpperCase();
  const pf = $('#profileForm').elements; pf.name.value = S.name; pf.dailyGoal.value = S.dailyGoal;
  renderDashboard(); renderPlanner(); renderPomo(); renderAssignments(); renderNotes(); renderSubjects();
  if (!$('#view-analytics').hidden) renderAnalytics();
  updateClock();
}
taskForm.elements.date.value = todayISO();
renderAll(); drawTimer(); showView();
setInterval(updateClock, 1000);
