// app.js — UI layer. This file's only job is: render the current view,
// listen for taps, and call storage.js functions to read/write data.
// It should never touch localStorage directly — that's storage.js's job.

import {
  getExerciseLibrary,
  addCustomExercise,
  addExerciseEntry,
  getLastSetForExercise,
  getSettings,
  saveSettings,
  getProfile,
  saveProfile,
  hasProfile,
  getTrainedDates,
  getSessionByDate,
  findExerciseById,
  getExercisePR,
  getStats,
} from './storage.js';

import {
  toKg,
  toDisplayUnit,
  estimate1RM,
  roundToStep,
  prettyWeight,
} from './units.js';

// --- app state ------------------------------------------------------------
// Plain variables, not a framework's reactive state. Small enough app that
// "change the variable, then call the matching render function" is enough.

let currentGroup = null;      // e.g. "Chest" — set when you tap into a group
let currentExercise = null;   // { id, name } — set when you tap an exercise
let currentSets = [];         // sets being edited on the log screen

// The month the calendar is currently showing. Starts on the real current
// month; the < > buttons move it. Kept as year + 0-based month.
const now = new Date();
let calYear = now.getFullYear();
let calMonth = now.getMonth();

// Step size for the weight stepper. kg and lbs get different "natural"
// increments — plates come in 2.5kg or 5lb jumps.
const WEIGHT_STEP = { kg: 2.5, lbs: 5 };
const REPS_STEP = 1;

// --- view switching ---------------------------------------------------

const views = document.querySelectorAll('.view');
const appHeader = document.querySelector('.app-header');
const bottomNav = document.getElementById('bottom-nav');

// Which bottom-nav tab should look "active" for each view. The logging flow
// (dashboard/groups/group/log) all live under the Home tab.
const VIEW_TO_NAV = {
  dashboard: 'nav-home', groups: 'nav-home', group: 'nav-home', log: 'nav-home',
  history: 'nav-history', insights: 'nav-insights', settings: 'nav-settings',
};

function showView(name) {
  for (const view of views) {
    view.hidden = view.dataset.view !== name;
  }
  // The app title bar and bottom nav are noise during first-run setup —
  // hide them so onboarding feels like a focused, standalone screen.
  const isOnboarding = name === 'onboarding';
  appHeader.hidden = isOnboarding;
  bottomNav.hidden = isOnboarding;

  // Highlight the matching bottom-nav tab.
  const activeAction = VIEW_TO_NAV[name];
  for (const btn of bottomNav.querySelectorAll('.nav-btn')) {
    btn.classList.toggle('nav-active', btn.dataset.action === activeAction);
  }
}

// --- ONBOARDING: first-run profile form ---------------------------------

const sexGroup = document.getElementById('pf-sex');
let selectedSex = '';

// The three Male/Female/Other buttons act like radio buttons: tapping one
// highlights it and clears the others. We track the choice in `selectedSex`.
sexGroup.addEventListener('click', (event) => {
  const btn = event.target.closest('.seg-btn');
  if (!btn) return;
  selectedSex = btn.dataset.value;
  for (const b of sexGroup.querySelectorAll('.seg-btn')) {
    b.classList.toggle('seg-selected', b === btn);
  }
});

document.getElementById('profile-form').addEventListener('submit', (event) => {
  event.preventDefault(); // stop the browser from reloading the page

  const name = document.getElementById('pf-name').value.trim();
  const age = document.getElementById('pf-age').value.trim();
  const bloodGroup = document.getElementById('pf-blood').value;
  const bodyweight = document.getElementById('pf-bodyweight').value.trim();

  // Validation: only name, age, sex are required. Show one clear message
  // rather than three separate ones — less to read mid-signup.
  const errorEl = document.getElementById('profile-error');
  if (!name || !age || !selectedSex) {
    errorEl.textContent = 'Please fill in Name, Age, and Sex to continue.';
    errorEl.hidden = false;
    return;
  }

  saveProfile({ name, age, sex: selectedSex, bloodGroup, bodyweight });
  goToDashboard();
});

// Pre-fills the form when editing an existing profile (from Settings).
function fillProfileForm() {
  const profile = getProfile();
  if (!profile) return;
  document.getElementById('pf-name').value = profile.name ?? '';
  document.getElementById('pf-age').value = profile.age ?? '';
  document.getElementById('pf-blood').value = profile.bloodGroup ?? '';
  document.getElementById('pf-bodyweight').value = profile.bodyweight ?? '';
  selectedSex = profile.sex ?? '';
  for (const b of sexGroup.querySelectorAll('.seg-btn')) {
    b.classList.toggle('seg-selected', b.dataset.value === selectedSex);
  }
}

// --- DASHBOARD: greeting + date + calendar + Start Session ----------------

function goToDashboard() {
  const profile = getProfile();
  const name = profile ? profile.name : '';
  document.getElementById('greeting').textContent = name ? `Hey, ${name} 💪` : 'Hey 💪';
  document.getElementById('today-long').textContent = formatLongDate(new Date());

  // Avatar shows the first letter of the name (a clean, imageless avatar).
  document.getElementById('dash-avatar').textContent = name ? name[0].toUpperCase() : '?';

  // Fill the three headline stat cards.
  const stats = getStats();
  document.getElementById('stat-total').textContent = stats.total;
  document.getElementById('stat-month').textContent = stats.thisMonth;
  document.getElementById('stat-ex').textContent = stats.exercises;

  // Reset the calendar to the real current month each time we land here.
  calYear = now.getFullYear();
  calMonth = now.getMonth();
  renderCalendar();
  document.getElementById('day-detail').hidden = true;

  showView('dashboard');
}

// "Tuesday, 8 July 2026"
function formatLongDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

// Builds the month grid for calYear/calMonth: a blank cell for each day of
// the week before the 1st, then one cell per day. Today gets a highlight;
// days you trained get a dot. Tapping a day shows its workout below.
function renderCalendar() {
  const grid = document.getElementById('calendar-grid');
  grid.innerHTML = '';

  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString(undefined, {
    month: 'long', year: 'numeric',
  });
  document.getElementById('cal-month-label').textContent = monthLabel;

  const firstWeekday = new Date(calYear, calMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const trained = getTrainedDates();
  const todayISO = isoOf(new Date());

  // Leading blanks so the 1st lands under the right weekday column.
  for (let i = 0; i < firstWeekday; i++) {
    const blank = document.createElement('span');
    blank.className = 'cal-cell cal-blank';
    grid.appendChild(blank);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = isoOf(new Date(calYear, calMonth, day));
    const cell = document.createElement('button');
    cell.className = 'cal-cell';
    cell.textContent = day;

    if (iso === todayISO) cell.classList.add('cal-today');
    if (trained.has(iso)) {
      cell.classList.add('cal-trained');
      cell.addEventListener('click', () => showDayDetail(iso));
    } else {
      cell.classList.add('cal-empty-day');
    }
    grid.appendChild(cell);
  }
}

// "YYYY-MM-DD" for a Date, using local time (matches storage.todayISODate).
function isoOf(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Shows what was logged on a tapped calendar day, under the calendar.
function showDayDetail(iso) {
  const panel = document.getElementById('day-detail');
  const session = getSessionByDate(iso);
  if (!session) { panel.hidden = true; return; }

  const unit = getSettings().unit;
  const lines = session.entries.map((entry) => {
    const ex = findExerciseById(entry.exerciseId);
    const name = ex ? ex.name : entry.exerciseId;
    // Convert each stored set into the unit the user currently views in.
    const sets = entry.sets
      .map((s) => `${prettyWeight(toDisplayUnit(s.weight, s.unit, unit))}${unit}×${s.reps}`)
      .join(', ');
    return `<div class="dd-row"><strong>${name}</strong><span>${sets}</span></div>`;
  }).join('');

  panel.innerHTML = `<div class="dd-title">${iso}</div>${lines}`;
  panel.hidden = false;
}

document.getElementById('cal-prev').addEventListener('click', () => {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  renderCalendar();
  document.getElementById('day-detail').hidden = true;
});
document.getElementById('cal-next').addEventListener('click', () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  renderCalendar();
  document.getElementById('day-detail').hidden = true;
});

document.getElementById('start-session-btn').addEventListener('click', () => {
  renderGroups();
  showView('groups');
});

// --- live session clock ---------------------------------------------------
// A single ticking clock updates the "date + time" header on the session
// screen. One interval for the whole app is cheaper than starting/stopping
// one every time you enter the screen.

function tickClock() {
  const el = document.getElementById('session-clock');
  if (!el) return;
  const d = new Date();
  const date = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  el.textContent = `${date} · ${time}`;
}
setInterval(tickClock, 1000);
tickClock();

// --- GROUPS VIEW: muscle group tiles ----------------------------------------

function renderGroups() {
  const grid = document.getElementById('muscle-group-grid');
  const library = getExerciseLibrary();
  grid.innerHTML = '';

  for (const group of Object.keys(library)) {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.textContent = group;
    tile.addEventListener('click', () => openGroup(group));
    grid.appendChild(tile);
  }
}

function openGroup(group) {
  currentGroup = group;
  renderGroup();
  showView('group');
}

// --- GROUP VIEW: exercise list within a muscle group -----------------------

function renderGroup() {
  document.getElementById('group-title').textContent = currentGroup;

  const library = getExerciseLibrary();
  const exercises = library[currentGroup] ?? [];

  const list = document.getElementById('exercise-list');
  list.innerHTML = '';

  for (const exercise of exercises) {
    const btn = document.createElement('button');
    btn.className = 'exercise-item';
    btn.textContent = exercise.name;
    btn.addEventListener('click', () => openLog(exercise));
    list.appendChild(btn);
  }
}

document.getElementById('add-exercise-btn').addEventListener('click', () => {
  const name = prompt(`Add a custom exercise to ${currentGroup}:`);
  if (!name || !name.trim()) return;
  addCustomExercise(currentGroup, name.trim());
  renderGroup();
});

// --- LOG VIEW: log sets for one exercise -----------------------------------

function openLog(exercise) {
  currentExercise = exercise;
  document.getElementById('log-exercise-title').textContent = exercise.name;
  document.getElementById('save-confirmation').hidden = true;
  document.getElementById('pr-badge').hidden = true;

  const unit = getSettings().unit; // the unit we log & display in right now

  // Prefill the first set from the last time this exercise was logged, so
  // returning to an exercise means confirming/nudging numbers, not typing.
  // If that last set was logged in a different unit, convert it into the
  // current unit and snap to a loadable weight (nearest 2.5 kg / 5 lbs).
  const last = getLastSetForExercise(exercise.id);
  let prefill;
  if (last) {
    const converted = toDisplayUnit(last.weight, last.unit, unit);
    prefill = { weight: roundToStep(converted, WEIGHT_STEP[unit]), reps: last.reps, unit };
  } else {
    prefill = { weight: unit === 'lbs' ? 45 : 20, reps: 8, unit };
  }
  currentSets = [prefill];

  renderLogPR(exercise.id);
  renderSets();
  showView('log');
}

// Shows the "🏆 Best" line at the top of the log screen so you can see the
// number you're chasing. Converts the stored-in-kg PR to the display unit.
function renderLogPR(exerciseId) {
  const el = document.getElementById('log-pr');
  const pr = getExercisePR(exerciseId);
  if (!pr) { el.hidden = true; return; }

  const unit = getSettings().unit;
  const best = prettyWeight(toDisplayUnit(pr.bestWeightKg, 'kg', unit));
  const oneRM = prettyWeight(toDisplayUnit(pr.best1RMKg, 'kg', unit));
  el.textContent = `🏆 Best: ${best} ${unit}  ·  Est 1RM: ${oneRM} ${unit}`;
  el.hidden = false;
}

function renderSets() {
  const list = document.getElementById('sets-list');
  list.innerHTML = '';

  currentSets.forEach((set, index) => {
    list.appendChild(createSetRow(set, index));
  });
}

// Builds one set row: "Set N", weight stepper, reps stepper, remove button.
function createSetRow(set, index) {
  const row = document.createElement('div');
  row.className = 'set-row';

  const label = document.createElement('span');
  label.className = 'set-label';
  label.textContent = `Set ${index + 1}`;
  row.appendChild(label);

  row.appendChild(createStepper({
    value: set.weight,
    unit: set.unit,
    step: WEIGHT_STEP[set.unit] ?? 2.5,
    min: 0,
    onChange: (newValue) => { currentSets[index].weight = newValue; },
  }));

  row.appendChild(createStepper({
    value: set.reps,
    unit: 'reps',
    step: REPS_STEP,
    min: 0,
    onChange: (newValue) => { currentSets[index].reps = newValue; },
  }));

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn-remove-set';
  removeBtn.textContent = '✕'; // X
  removeBtn.setAttribute('aria-label', `Remove set ${index + 1}`);
  removeBtn.addEventListener('click', () => {
    currentSets.splice(index, 1);
    renderSets();
  });
  row.appendChild(removeBtn);

  return row;
}

// A reusable "- value unit +" control. Reused for weight and reps so the
// stepper only needs to be built (and debugged) once.
function createStepper({ value, unit, step, min, onChange }) {
  const wrap = document.createElement('div');
  wrap.className = 'stepper';

  let current = value;

  const valueDisplay = document.createElement('span');
  valueDisplay.className = 'stepper-value';

  function updateDisplay() {
    valueDisplay.textContent = unit === 'reps' ? `${current}` : `${current} ${unit}`;
  }
  updateDisplay();

  const minusBtn = document.createElement('button');
  minusBtn.className = 'stepper-btn';
  minusBtn.textContent = '−'; // minus sign
  minusBtn.addEventListener('click', () => {
    current = Math.max(min, round1(current - step));
    updateDisplay();
    onChange(current);
  });

  const plusBtn = document.createElement('button');
  plusBtn.className = 'stepper-btn';
  plusBtn.textContent = '+';
  plusBtn.addEventListener('click', () => {
    current = round1(current + step);
    updateDisplay();
    onChange(current);
  });

  wrap.append(minusBtn, valueDisplay, plusBtn);
  return wrap;
}

// Avoids floating point noise like 22.499999999999996 after repeated +/- 2.5.
function round1(n) {
  return Math.round(n * 10) / 10;
}

document.getElementById('add-set-btn').addEventListener('click', () => {
  // New set starts from the previous set's numbers — most sets in a row
  // use the same weight, so this is almost always a zero-edit "add".
  const previous = currentSets[currentSets.length - 1];
  currentSets.push({ ...previous });
  renderSets();
});

document.getElementById('save-exercise-btn').addEventListener('click', () => {
  if (currentSets.length === 0) return;

  // Grab the PR as it stands BEFORE saving, so we can tell whether the sets
  // we're about to save actually beat it.
  const priorPR = getExercisePR(currentExercise.id);
  const isPR = currentSets.some((set) => beatsPR(set, priorPR));

  addExerciseEntry(currentGroup, currentExercise.id, currentSets);

  const confirmation = document.getElementById('save-confirmation');
  confirmation.hidden = false;
  setTimeout(() => { confirmation.hidden = true; }, 1500);

  const badge = document.getElementById('pr-badge');
  badge.hidden = !isPR;
  if (isPR) setTimeout(() => { badge.hidden = true; }, 2500);

  // The best line now reflects the set we just logged.
  renderLogPR(currentExercise.id);
});

// True if this set is a new personal best — either heavier than the previous
// best weight, or a higher estimated 1RM. A tiny epsilon avoids floating-
// point ties (e.g. 60.00000001 vs 60) counting as a PR. No prior PR means
// this is the first-ever log, which counts as a baseline PR.
const PR_EPSILON = 1e-6;
function beatsPR(set, priorPR) {
  const weightKg = toKg(set.weight, set.unit);
  const oneRM = estimate1RM(weightKg, set.reps);
  if (!priorPR) return true;
  return weightKg > priorPR.bestWeightKg + PR_EPSILON
      || oneRM > priorPR.best1RMKg + PR_EPSILON;
}

// --- SETTINGS: units toggle + show/edit profile ---------------------------

// The kg/lbs toggle. Changing it just updates the stored preference — no
// saved data is rewritten, because every set already carries its own unit
// and we convert only at display time.
const unitToggle = document.getElementById('unit-toggle');
unitToggle.addEventListener('click', (event) => {
  const btn = event.target.closest('.seg-btn');
  if (!btn) return;
  saveSettings({ ...getSettings(), unit: btn.dataset.value });
  renderSettings();
});

function renderSettings() {
  // Reflect the saved unit on the kg/lbs toggle.
  const currentUnit = getSettings().unit;
  for (const b of unitToggle.querySelectorAll('.seg-btn')) {
    b.classList.toggle('seg-selected', b.dataset.value === currentUnit);
  }

  const profile = getProfile();
  const summary = document.getElementById('profile-summary');
  if (!profile) { summary.innerHTML = ''; return; }

  const rows = [
    ['Name', profile.name],
    ['Age', profile.age],
    ['Sex', profile.sex],
    ['Blood Group', profile.bloodGroup || '—'],
    ['Bodyweight', profile.bodyweight ? `${profile.bodyweight} kg` : '—'],
  ];
  summary.innerHTML = rows
    .map(([k, v]) => `<div class="ps-row"><span>${k}</span><strong>${v}</strong></div>`)
    .join('');
}

document.getElementById('edit-profile-btn').addEventListener('click', () => {
  fillProfileForm();
  document.getElementById('profile-error').hidden = true;
  showView('onboarding');
});

// --- navigation buttons -----------------------------------------------

document.querySelector('[data-action="go-groups"]').addEventListener('click', () => {
  renderGroups();
  showView('groups');
});

document.querySelector('[data-action="go-group"]').addEventListener('click', () => {
  renderGroup();
  showView('group');
});

document.querySelector('[data-action="nav-home"]').addEventListener('click', goToDashboard);
document.querySelector('[data-action="nav-history"]').addEventListener('click', () => showView('history'));
document.querySelector('[data-action="nav-insights"]').addEventListener('click', () => showView('insights'));
document.querySelector('[data-action="nav-settings"]').addEventListener('click', () => {
  renderSettings();
  showView('settings');
});

// --- boot ---------------------------------------------------------------
// First-run gate: no saved profile → onboarding. Otherwise → dashboard.

if (hasProfile()) {
  goToDashboard();
} else {
  showView('onboarding');
}
