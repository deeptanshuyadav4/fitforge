// storage.js — the only file that touches localStorage directly.
//
// Why centralize this? localStorage only stores strings, so every read needs
// JSON.parse and every write needs JSON.stringify. Keeping that in one place
// means the rest of the app just calls functions like getAllSessions() and
// never has to think about parsing, missing keys, or JSON at all.

import { EXERCISE_LIBRARY } from './data/exercises.js';
import { toKg, estimate1RM } from './units.js';

const STORAGE_KEYS = {
  sessions: 'workoutTracker.sessions',
  customExercises: 'workoutTracker.customExercises',
  settings: 'workoutTracker.settings',
  profile: 'workoutTracker.profile',
};

// --- tiny helpers -----------------------------------------------------

// Reads a key and parses it as JSON, falling back to `fallback` if the key
// doesn't exist yet (first run) or somehow contains bad data.
function readJSON(key, fallback) {
  const raw = localStorage.getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Corrupt data in localStorage["${key}"], resetting.`, err);
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// "2026-07-08" — used as the unique id for a day's session, and as the
// label shown in history later. Local date, not UTC, so it matches the
// day it actually is on your phone.
export function todayISODate() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// --- settings -----------------------------------------------------------

export function getSettings() {
  return readJSON(STORAGE_KEYS.settings, { unit: 'kg' });
}

export function saveSettings(settings) {
  writeJSON(STORAGE_KEYS.settings, settings);
}

// --- profile (the first-run "who are you" form) --------------------------
// Stored shape: { name, age, sex, bloodGroup, bodyweight }
// name/age/sex are required by the UI; bloodGroup/bodyweight may be "".
// Returns null when no profile has been saved yet — app.js uses that null
// to decide whether to show the onboarding screen on boot.

export function getProfile() {
  return readJSON(STORAGE_KEYS.profile, null);
}

export function saveProfile(profile) {
  writeJSON(STORAGE_KEYS.profile, profile);
}

export function hasProfile() {
  return getProfile() !== null;
}

// --- exercise library (built-in + custom, merged) ------------------------

export function getCustomExercises() {
  // Flat array: [{ id, name, muscleGroup }, ...]
  return readJSON(STORAGE_KEYS.customExercises, []);
}

export function addCustomExercise(muscleGroup, name) {
  const custom = getCustomExercises();
  const id = `custom-${muscleGroup.toLowerCase()}-${Date.now()}`;
  custom.push({ id, name, muscleGroup });
  writeJSON(STORAGE_KEYS.customExercises, custom);
  return id;
}

// Returns the same shape as EXERCISE_LIBRARY (grouped by muscle group), but
// with any custom exercises folded in under their group. This is the
// function the UI should call — it never needs to know built-in vs custom.
export function getExerciseLibrary() {
  const merged = {};
  for (const group of Object.keys(EXERCISE_LIBRARY)) {
    merged[group] = [...EXERCISE_LIBRARY[group]];
  }
  for (const ex of getCustomExercises()) {
    if (!merged[ex.muscleGroup]) merged[ex.muscleGroup] = [];
    merged[ex.muscleGroup].push({ id: ex.id, name: ex.name });
  }
  return merged;
}

// Looks up a single exercise's { id, name, muscleGroup } by id, checking
// both built-in and custom lists. Used to display a name from just an id.
export function findExerciseById(exerciseId) {
  const library = getExerciseLibrary();
  for (const [muscleGroup, exercises] of Object.entries(library)) {
    const found = exercises.find((ex) => ex.id === exerciseId);
    if (found) return { ...found, muscleGroup };
  }
  return null;
}

// --- sessions (the actual logged workouts) --------------------------------

export function getAllSessions() {
  return readJSON(STORAGE_KEYS.sessions, []);
}

function saveAllSessions(sessions) {
  writeJSON(STORAGE_KEYS.sessions, sessions);
}

export function getSessionByDate(date) {
  return getAllSessions().find((s) => s.date === date) ?? null;
}

// A Set of the "YYYY-MM-DD" strings on which you trained. The calendar uses
// this to mark trained days — Set lookup (has()) is instant, so checking 30+
// calendar cells against your whole history stays fast.
export function getTrainedDates() {
  return new Set(getAllSessions().map((s) => s.date));
}

// Headline numbers for the dashboard cards:
//   total     - all workout days ever
//   thisMonth - workout days in the current calendar month
//   exercises - how many distinct exercises you've ever logged
export function getStats() {
  const sessions = getAllSessions();
  const currentMonth = todayISODate().slice(0, 7); // "YYYY-MM"

  const exerciseIds = new Set();
  let thisMonth = 0;
  for (const session of sessions) {
    if (session.date.slice(0, 7) === currentMonth) thisMonth++;
    for (const entry of session.entries) exerciseIds.add(entry.exerciseId);
  }

  return { total: sessions.length, thisMonth, exercises: exerciseIds.size };
}

// Appends a set of sets for one exercise to today's session. If that
// exercise was already logged today, the sets are appended to its existing
// entry instead of creating a second one for the same exercise/day.
export function addExerciseEntry(muscleGroup, exerciseId, sets) {
  const sessions = getAllSessions();
  const date = todayISODate();
  let session = sessions.find((s) => s.date === date);

  if (!session) {
    session = { date, entries: [] };
    sessions.push(session);
  }

  const existingEntry = session.entries.find((e) => e.exerciseId === exerciseId);
  if (existingEntry) {
    existingEntry.sets.push(...sets);
  } else {
    session.entries.push({ exerciseId, muscleGroup, sets: [...sets] });
  }

  saveAllSessions(sessions);
}

// Finds the most recently logged set for an exercise, searching backward
// through session dates. Used to prefill weight/reps for a new set so you
// barely have to tap anything. Returns null if the exercise has never been
// logged before.
export function getLastSetForExercise(exerciseId) {
  const sessions = getAllSessions().slice().sort((a, b) => (a.date < b.date ? 1 : -1));

  for (const session of sessions) {
    const entry = session.entries.find((e) => e.exerciseId === exerciseId);
    if (entry && entry.sets.length > 0) {
      return entry.sets[entry.sets.length - 1];
    }
  }
  return null;
}

// --- personal records -----------------------------------------------------

// Scans every logged set for one exercise and returns the personal bests, in
// kilograms (canonical). Two separate records because they mean different
// things: heaviest weight ever lifted, and best estimated 1-rep max (which
// rewards heavy low-rep sets). Returns null if the exercise was never logged.
//
//   { bestWeightKg, best1RMKg }
//
// Computed fresh from sessions every time rather than stored separately —
// that way it can never drift out of sync with the actual logged data.
export function getExercisePR(exerciseId) {
  let bestWeightKg = 0;
  let best1RMKg = 0;
  let found = false;

  for (const session of getAllSessions()) {
    for (const entry of session.entries) {
      if (entry.exerciseId !== exerciseId) continue;
      for (const set of entry.sets) {
        found = true;
        const weightKg = toKg(set.weight, set.unit);
        if (weightKg > bestWeightKg) bestWeightKg = weightKg;
        const oneRM = estimate1RM(weightKg, set.reps);
        if (oneRM > best1RMKg) best1RMKg = oneRM;
      }
    }
  }

  return found ? { bestWeightKg, best1RMKg } : null;
}
