// === DATA LAYER ===
// Centralized data management with localStorage persistence

const DB = {
  // Current shape of the stored data. Bump when stored records change shape
  // and add a migration step below.
  SCHEMA_VERSION: 5,

  // Keys
  KEYS: {
    WORKOUTS: 'gym_workouts',
    EXERCISES: 'gym_exercises',
    BODY_WEIGHT: 'gym_body_weight',
    SPLIT: 'gym_split',
    SETTINGS: 'gym_settings',
    // Unfinished workouts stashed per split day (key: splitId + '::' + dayName)
    DRAFT: 'gym_workout_drafts',
    SCHEMA: 'gym_schema_version',
  },

  // Ordered migrations: MIGRATIONS[2] upgrades v1 data to v2.
  MIGRATIONS: {
    2() {
      // v2 introduced array splits, done flags and per-day workout drafts.
      this.migrateSplitFormat();
      const drafts = this.get(this.KEYS.DRAFT, null);
      if (drafts !== null && (typeof drafts !== 'object' || Array.isArray(drafts))) {
        this.saveDrafts({});
      }
      const workouts = this.get(this.KEYS.WORKOUTS, null);
      if (workouts !== null && !Array.isArray(workouts)) this.saveWorkouts([]);
      const exercises = this.get(this.KEYS.EXERCISES, null);
      if (exercises !== null && !Array.isArray(exercises)) this.saveExercises([]);
    },
    3() {
      // v3 adds an optional warmup flag on sets. Sets without it are
      // working sets, so legacy records need no rewriting.
    },
    4() {
      // v4 adds an optional note on workout exercises. Exercises without
      // it simply have no note, so legacy records need no rewriting.
    },
    5() {
      // v5 adds optional startedAt/finishedAt timestamps on workouts.
      // Workouts without them simply have no recorded duration.
    },
  },

  // Missing key means data written before versioning (schema 1).
  getSchemaVersion() {
    const raw = this.get(this.KEYS.SCHEMA, null);
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 1;
  },

  setSchemaVersion(version) {
    return this.set(this.KEYS.SCHEMA, version);
  },

  // Runs pending migrations once. Never touches data from a newer schema:
  // an older build must not corrupt records it does not understand.
  migrateSchema() {
    const from = this.getSchemaVersion();
    if (from > this.SCHEMA_VERSION) {
      console.warn(`Data schema v${from} is newer than app schema v${this.SCHEMA_VERSION}. Skipping migration.`);
      return { from, to: from, migrated: false, newer: true };
    }
    if (from === this.SCHEMA_VERSION) {
      return { from, to: from, migrated: false, newer: false };
    }
    for (let v = from + 1; v <= this.SCHEMA_VERSION; v++) {
      const step = this.MIGRATIONS[v];
      if (!step) continue;
      try {
        step.call(this);
      } catch (e) {
        console.error(`Schema migration to v${v} failed:`, e);
        return { from, to: v - 1, migrated: v - 1 > from, newer: false, error: e };
      }
    }
    this.setSchemaVersion(this.SCHEMA_VERSION);
    return { from, to: this.SCHEMA_VERSION, migrated: true, newer: false };
  },

  // --- Generic helpers ---
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      console.error('DB.get error:', key, e);
      return fallback;
    }
  },

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('DB.set error:', key, e);
      // Surface storage failures to the user (quota, private mode, ...).
      try {
        if (typeof window !== 'undefined' && window.App && typeof App.onStorageError === 'function') {
          App.onStorageError(key, e);
        }
      } catch (hookErr) { /* never let the hook break saving */ }
      return false;
    }
  },

  // --- Workouts ---
  getWorkouts() {
    return this.get(this.KEYS.WORKOUTS, []);
  },

  saveWorkouts(workouts) {
    return this.set(this.KEYS.WORKOUTS, workouts);
  },

  addWorkout(workout) {
    const workouts = this.getWorkouts();
    // Idempotent by id: a retry after a failed/ambiguous write must not duplicate.
    if (workout && workout.id && workouts.some(w => w.id === workout.id)) {
      return workout;
    }
    workouts.push(workout);
    return this.saveWorkouts(workouts) ? workout : null;
  },

  updateWorkout(id, updates) {
    const workouts = this.getWorkouts();
    const idx = workouts.findIndex(w => w.id === id);
    if (idx !== -1) {
      workouts[idx] = { ...workouts[idx], ...updates };
      return this.saveWorkouts(workouts) ? workouts[idx] : null;
    }
    return null;
  },

  deleteWorkout(id) {
    const workouts = this.getWorkouts().filter(w => w.id !== id);
    this.saveWorkouts(workouts);
  },

  getWorkoutById(id) {
    return this.getWorkouts().find(w => w.id === id);
  },

  // --- Unfinished workout drafts (one per split day) ---
  getDrafts() {
    return this.get(this.KEYS.DRAFT, {});
  },

  saveDrafts(drafts) {
    return this.set(this.KEYS.DRAFT, drafts);
  },

  saveDraft(key, workout) {
    if (!key) return false;
    const drafts = this.getDrafts();
    drafts[key] = workout;
    return this.saveDrafts(drafts);
  },

  getDraft(key) {
    if (!key) return null;
    return this.getDrafts()[key] || null;
  },

  removeDraft(key) {
    if (!key) return;
    const drafts = this.getDrafts();
    if (Object.prototype.hasOwnProperty.call(drafts, key)) {
      delete drafts[key];
      this.saveDrafts(drafts);
    }
  },

  // --- Exercises ---
  getExercises() {
    return this.get(this.KEYS.EXERCISES, []);
  },

  saveExercises(exercises) {
    return this.set(this.KEYS.EXERCISES, exercises);
  },

  addExercise(exercise) {
    const exercises = this.getExercises();
    exercises.push(exercise);
    this.saveExercises(exercises);
    return exercise;
  },

  updateExercise(id, updates) {
    const exercises = this.getExercises();
    const idx = exercises.findIndex(e => e.id === id);
    if (idx !== -1) {
      exercises[idx] = { ...exercises[idx], ...updates };
      this.saveExercises(exercises);
      return exercises[idx];
    }
    return null;
  },

  deleteExercise(id) {
    const exercises = this.getExercises().filter(e => e.id !== id);
    this.saveExercises(exercises);
  },

  // --- Units (storage is always kg; display converts) ---
  KG_TO_LB: 2.20462,

  getUnits() {
    return this.getSettings().units === 'lbs' ? 'lbs' : 'kg';
  },

  weightUnitLabel() {
    return this.getUnits() === 'lbs' ? 'lbs' : 'кг';
  },

  toDisplayWeight(kg) {
    if (kg === '' || kg === null || kg === undefined) return '';
    const w = parseFloat(kg);
    if (!Number.isFinite(w)) return kg;
    return this.getUnits() === 'lbs' ? Math.round(w * this.KG_TO_LB * 10) / 10 : w;
  },

  toStorageWeight(display) {
    if (display === '' || display === null || display === undefined) return '';
    const w = parseFloat(display);
    if (!Number.isFinite(w)) return display;
    return this.getUnits() === 'lbs' ? Math.round(w / this.KG_TO_LB * 10) / 10 : w;
  },

  // --- Body weight ---
  getBodyWeights() {
    return this.get(this.KEYS.BODY_WEIGHT, []);
  },

  saveBodyWeights(weights) {
    return this.set(this.KEYS.BODY_WEIGHT, weights);
  },

  addBodyWeight(entry) {
    const weights = this.getBodyWeights();
    // Replace if same date exists
    const idx = weights.findIndex(w => w.date === entry.date);
    if (idx !== -1) {
      weights[idx] = entry;
    } else {
      weights.push(entry);
    }
    weights.sort((a, b) => a.date.localeCompare(b.date));
    this.saveBodyWeights(weights);
    return entry;
  },

  // --- Split config (new: array of splits) ---
  getSplits() {
    return this.get(this.KEYS.SPLIT, [
      {
        id: 'default_split',
        name: 'Мій спліт',
        days: [
          { name: 'Пн', exerciseIds: [] },
          { name: 'Ср', exerciseIds: [] },
          { name: 'Пт', exerciseIds: [] },
        ],
      },
    ]);
  },

  saveSplits(splits) {
    return this.set(this.KEYS.SPLIT, splits);
  },

  getSplitById(id) {
    return this.getSplits().find(s => s.id === id);
  },

  // Migrate old split format (object) to new array format
  migrateSplitFormat() {
    const raw = localStorage.getItem(this.KEYS.SPLIT);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return; // already new format
      if (parsed && typeof parsed === 'object') {
        const days = Object.keys(parsed).map(day => ({
          name: day,
          exerciseIds: parsed[day] || [],
        }));
        this.saveSplits([{
          id: 'default_split',
          name: 'Мій спліт',
          days,
        }]);
      }
    } catch (e) {
      console.error('Split migration error:', e);
    }
  },

  // --- Settings ---
  getSettings() {
    return this.get(this.KEYS.SETTINGS, {
      timerEnabled: true,
      timerSound: true,
      timerVibration: true,
      defaultRestTime: 90,
      units: 'kg',
      theme: 'dark',
      showBodyWeight: true,
    });
  },

  saveSettings(settings) {
    return this.set(this.KEYS.SETTINGS, settings);
  },

  // A set counts as performed when explicitly checked, or (legacy data
  // without a done flag) when weight+reps are filled.
  isPerformedSet(s) {
    if (!s) return false;
    if (typeof s.done === 'boolean') return s.done;
    return !!(s.weight && s.reps);
  },

  // --- Last performance for an exercise ---
  getLastPerformance(exerciseName, exerciseId = null) {
    const workouts = this.getWorkouts();
    // Find the most recent workout that contains this exercise
    for (let i = workouts.length - 1; i >= 0; i--) {
      const w = workouts[i];
      if (!w.exercises) continue;
      const ex = w.exercises.find(e =>
        e.name === exerciseName ||
        (exerciseId && e.exerciseId === exerciseId)
      );
      if (ex && ex.sets && ex.sets.length > 0) {
        // Only performed sets describe the last performance; planned
        // (prefilled but unchecked) sets are not history.
        const performed = ex.sets.filter(s => this.isPerformedSet(s));
        if (performed.length === 0) continue;
        // Warm-up sets are not part of the last working performance.
        const workSets = performed.filter(s => !s.warmup);
        const shown = workSets.length > 0 ? workSets : performed;
        const setsStr = shown.map(s => `${this.toDisplayWeight(s.weight)}×${s.reps}`).join('/');
        return {
          date: w.date,
          sets: shown,
          setsStr: setsStr,
        };
      }
    }
    return null;
  },

  // Plateau detector for the in-workout hint: the top working set
  // (max weight, then max reps) unchanged for the last 3 workouts.
  getProgressionHint(exerciseName, exerciseId = null) {
    const workouts = this.getWorkouts();
    const perfs = [];
    for (let i = workouts.length - 1; i >= 0 && perfs.length < 3; i--) {
      const w = workouts[i];
      if (!w.exercises) continue;
      const ex = w.exercises.find(e =>
        e.name === exerciseName ||
        (exerciseId && e.exerciseId === exerciseId)
      );
      if (!ex || !ex.sets) continue;
      let top = null;
      ex.sets.forEach(s => {
        if (s.warmup || !s.weight || !s.reps || !this.isPerformedSet(s)) return;
        const weight = parseFloat(s.weight);
        const reps = parseInt(s.reps, 10);
        if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0) return;
        if (!top || weight > top.weight || (weight === top.weight && reps > top.reps)) {
          top = { weight, reps };
        }
      });
      if (top) perfs.push(top);
    }
    if (perfs.length < 3) return null;
    const [a, b, c] = perfs;
    if (a.weight === b.weight && b.weight === c.weight && a.reps === b.reps && b.reps === c.reps) {
      return { weight: a.weight, reps: a.reps, count: 3 };
    }
    return null;
  },

  // --- Export / Import ---
  isISODate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [y, m, d] = value.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  },

  normalizeSet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const str = v => (v === null || v === undefined) ? '' : String(v).trim();
    const set = {
      weight: str(raw.weight),
      reps: str(raw.reps),
      rir: str(raw.rir),
      note: str(raw.note),
      done: raw.done === true,
      warmup: raw.warmup === true,
    };
    // Legacy sets had no done flag — weight + reps meant "done".
    if (typeof raw.done !== 'boolean' && set.weight && set.reps) set.done = true;
    if (!set.weight && !set.reps && !set.rir && !set.note && !set.done) return null;
    return set;
  },

  normalizeWorkoutExercise(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (!name) return null;
    // Keep exercises without sets: a workout can legitimately be archived empty.
    const sets = Array.isArray(raw.sets) ? raw.sets.map(s => this.normalizeSet(s)).filter(Boolean) : [];
    return {
      id: (typeof raw.id === 'string' && raw.id) ? raw.id : uid(),
      exerciseId: typeof raw.exerciseId === 'string' ? raw.exerciseId : null,
      name,
      muscleGroup: typeof raw.muscleGroup === 'string' ? raw.muscleGroup : '',
      sets,
      completed: raw.completed === true,
      note: typeof raw.note === 'string' ? raw.note.trim() : '',
    };
  },

  normalizeWorkout(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    if (!this.isISODate(raw.date)) return null;
    const exercises = Array.isArray(raw.exercises)
      ? raw.exercises.map(e => this.normalizeWorkoutExercise(e)).filter(Boolean)
      : [];
    if (exercises.length === 0) return null;
    return {
      id: (typeof raw.id === 'string' && raw.id) ? raw.id : uid(),
      date: raw.date,
      splitId: typeof raw.splitId === 'string' ? raw.splitId : null,
      splitName: typeof raw.splitName === 'string' ? raw.splitName : '',
      splitDay: typeof raw.splitDay === 'string' ? raw.splitDay : '',
      startedAt: (typeof raw.startedAt === 'string' && !Number.isNaN(Date.parse(raw.startedAt))) ? raw.startedAt : null,
      finishedAt: (typeof raw.finishedAt === 'string' && !Number.isNaN(Date.parse(raw.finishedAt))) ? raw.finishedAt : null,
      exercises,
    };
  },

  workoutSignature(w) {
    const ex = w.exercises
      .map(e => `${e.name}~${e.sets.map(s => `${s.weight}x${s.reps}`).join(',')}`)
      .join('|');
    return `${w.date}~${w.splitName || ''}~${w.splitDay || ''}~${ex}`;
  },

  dedupeWorkouts(list) {
    const byId = new Set();
    const bySig = new Set();
    const out = [];
    let duplicates = 0;
    (list || []).forEach(w => {
      if (!w) return;
      const sig = this.workoutSignature(w);
      if ((w.id && byId.has(w.id)) || bySig.has(sig)) { duplicates++; return; }
      if (w.id) byId.add(w.id);
      bySig.add(sig);
      out.push(w);
    });
    return { list: out, duplicates };
  },

  normalizeExercise(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (!name) return null;
    const out = {
      id: (typeof raw.id === 'string' && raw.id) ? raw.id : uid(),
      name,
      muscleGroup: typeof raw.muscleGroup === 'string' ? raw.muscleGroup : '',
      equipment: typeof raw.equipment === 'string' ? raw.equipment : '',
      difficulty: typeof raw.difficulty === 'string' ? raw.difficulty : '',
      technique: typeof raw.technique === 'string' ? raw.technique : '',
      isCustom: raw.isCustom === true,
      goalReps: (Number.isFinite(Number(raw.goalReps)) && Number(raw.goalReps) >= 1 && Number(raw.goalReps) <= 50)
        ? Math.round(Number(raw.goalReps)) : null,
    };
    ['synergists', 'alternatives'].forEach(k => {
      if (Array.isArray(raw[k])) out[k] = raw[k].filter(x => typeof x === 'string');
    });
    if (typeof raw.splitDay === 'string') out.splitDay = raw.splitDay;
    return out;
  },

  normalizeSplit(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (!name) return null;
    const days = Array.isArray(raw.days) ? raw.days.map(d => {
      if (!d || typeof d !== 'object' || typeof d.name !== 'string' || !d.name.trim()) return null;
      return {
        name: d.name.trim(),
        label: typeof d.label === 'string' ? d.label : '',
        muscles: Array.isArray(d.muscles) ? d.muscles.filter(m => typeof m === 'string') : [],
        exerciseIds: Array.isArray(d.exerciseIds) ? [...new Set(d.exerciseIds.filter(id => typeof id === 'string'))] : [],
      };
    }).filter(Boolean) : [];
    return { id: (typeof raw.id === 'string' && raw.id) ? raw.id : uid(), name, days };
  },

  normalizeBodyWeight(raw) {
    if (!raw || typeof raw !== 'object' || !this.isISODate(raw.date)) return null;
    const weight = Number(raw.weight);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 500) return null;
    return { date: raw.date, weight };
  },

  normalizeSettings(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const out = { ...this.getSettings() };
    if (typeof raw.timerEnabled === 'boolean') out.timerEnabled = raw.timerEnabled;
    if (typeof raw.timerSound === 'boolean') out.timerSound = raw.timerSound;
    if (typeof raw.timerVibration === 'boolean') out.timerVibration = raw.timerVibration;
    if (typeof raw.showBodyWeight === 'boolean') out.showBodyWeight = raw.showBodyWeight;
    if (raw.defaultRestTime !== undefined && Number.isFinite(Number(raw.defaultRestTime))) {
      out.defaultRestTime = Math.max(5, Math.min(600, Number(raw.defaultRestTime)));
    }
    if (raw.units === 'kg' || raw.units === 'lb') out.units = raw.units;
    if (raw.theme === 'light' || raw.theme === 'dark') out.theme = raw.theme;
    if (Array.isArray(raw.favorites)) {
      out.favorites = [...new Set(raw.favorites.filter(x => typeof x === 'string'))];
    }
    return out;
  },

  normalizeDrafts(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out = {};
    Object.keys(raw).forEach(key => {
      if (typeof key !== 'string' || key.length > 200) return;
      const w = this.normalizeWorkout(raw[key]);
      if (!w) return;
      w.touched = true;
      out[key] = w;
    });
    return out;
  },

  // Validates a backup file without touching stored data.
  // Returns normalized sections plus how many records were skipped/deduplicated.
  prepareImport(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, error: 'Файл не є JSON-бекапом застосунку.' };
    }
    const fileVersion = Number(data.schemaVersion);
    if (Number.isFinite(fileVersion) && fileVersion > this.SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Файл створено новішою версією застосунку (схема ${fileVersion}). Онови застосунок і спробуй ще раз.`,
      };
    }
    const known = ['workouts', 'exercises', 'bodyWeight', 'splits', 'split', 'settings', 'drafts'];
    if (!known.some(k => k in data)) {
      return { ok: false, error: 'У файлі немає даних застосунку (очікуються workouts, exercises, splits…).' };
    }

    const sections = { workouts: null, exercises: null, bodyWeight: null, splits: null, settings: null, drafts: null };
    const skipped = { workouts: 0, exercises: 0, bodyWeight: 0, splits: 0 };
    const duplicates = { workouts: 0, exercises: 0, splits: 0, bodyWeight: 0 };

    if (Array.isArray(data.workouts)) {
      const norm = data.workouts.map(w => this.normalizeWorkout(w)).filter(Boolean);
      skipped.workouts = data.workouts.length - norm.length;
      const ded = this.dedupeWorkouts(norm);
      duplicates.workouts = ded.duplicates;
      sections.workouts = ded.list;
    }

    if (Array.isArray(data.exercises)) {
      const norm = data.exercises.map(e => this.normalizeExercise(e)).filter(Boolean);
      skipped.exercises = data.exercises.length - norm.length;
      const ids = new Set();
      const names = new Set();
      const list = [];
      norm.forEach(e => {
        const nameKey = e.name.toLowerCase() + '~' + e.muscleGroup.toLowerCase();
        if (ids.has(e.id) || names.has(nameKey)) { duplicates.exercises++; return; }
        ids.add(e.id);
        names.add(nameKey);
        list.push(e);
      });
      sections.exercises = list;
    }

    if (Array.isArray(data.splits)) {
      const norm = data.splits.map(s => this.normalizeSplit(s)).filter(Boolean);
      skipped.splits = data.splits.length - norm.length;
      const ids = new Set();
      const names = new Set();
      const list = [];
      norm.forEach(s => {
        const nameKey = s.name.toLowerCase();
        if (ids.has(s.id) || names.has(nameKey)) { duplicates.splits++; return; }
        ids.add(s.id);
        names.add(nameKey);
        list.push(s);
      });
      sections.splits = list;
    } else if (data.split) {
      // Backups made before splits became an array.
      let legacy = [];
      if (Array.isArray(data.split)) {
        legacy = data.split;
      } else if (typeof data.split === 'object') {
        legacy = [{
          id: 'default_split',
          name: 'Мій спліт',
          days: Object.keys(data.split).map(day => ({
            name: day,
            exerciseIds: Array.isArray(data.split[day]) ? data.split[day] : [],
          })),
        }];
      }
      sections.splits = legacy.map(s => this.normalizeSplit(s)).filter(Boolean);
      skipped.splits = legacy.length - sections.splits.length;
    }

    if (Array.isArray(data.bodyWeight)) {
      const norm = data.bodyWeight.map(b => this.normalizeBodyWeight(b)).filter(Boolean);
      skipped.bodyWeight = data.bodyWeight.length - norm.length;
      const byDate = new Map();
      norm.forEach(b => {
        if (byDate.has(b.date)) { duplicates.bodyWeight++; }
        byDate.set(b.date, b);
      });
      sections.bodyWeight = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
    }

    if (data.settings !== undefined) sections.settings = this.normalizeSettings(data.settings);
    // Import replaces stored data, so a file without drafts clears them.
    sections.drafts = this.normalizeDrafts(data.drafts);

    const provided = Object.keys(sections).filter(k => sections[k] !== null);
    if (provided.length === 0) {
      return { ok: false, error: 'Усі записи у файлі пошкоджені — імпорт скасовано.' };
    }

    return {
      ok: true,
      sections,
      provided,
      skipped,
      duplicates,
      fromVersion: Number.isFinite(fileVersion) ? fileVersion : 1,
      counts: {
        workouts: sections.workouts ? sections.workouts.length : 0,
        exercises: sections.exercises ? sections.exercises.length : 0,
        splits: sections.splits ? sections.splits.length : 0,
        bodyWeight: sections.bodyWeight ? sections.bodyWeight.length : 0,
        drafts: sections.drafts ? Object.keys(sections.drafts).length : 0,
      },
    };
  },

  applyImport(prepared) {
    if (!prepared || !prepared.ok) return false;
    const s = prepared.sections;

    // Transactional import: snapshot raw storage first; if any write
    // fails, roll back to the exact previous state instead of leaving
    // a partial import that looks successful.
    const snapshot = {};
    Object.values(this.KEYS).forEach(k => {
      try { snapshot[k] = localStorage.getItem(k); } catch (e) { snapshot[k] = null; }
    });
    const rollback = () => {
      Object.keys(snapshot).forEach(k => {
        try {
          if (snapshot[k] === null) localStorage.removeItem(k);
          else localStorage.setItem(k, snapshot[k]);
        } catch (e) {
          console.error('Import rollback failed for', k, e);
        }
      });
    };

    const writes = [];
    if (s.workouts) writes.push(() => this.saveWorkouts(s.workouts));
    if (s.exercises) writes.push(() => this.saveExercises(s.exercises));
    if (s.bodyWeight) writes.push(() => this.saveBodyWeights(s.bodyWeight));
    if (s.splits) writes.push(() => this.saveSplits(s.splits));
    if (s.settings) writes.push(() => this.saveSettings(s.settings));
    if (s.drafts) writes.push(() => this.saveDrafts(s.drafts));

    for (const write of writes) {
      if (!write()) {
        rollback();
        return false;
      }
    }
    if (!this.setSchemaVersion(this.SCHEMA_VERSION)) {
      rollback();
      return false;
    }
    return true;
  },

  exportAll() {
    return {
      schemaVersion: this.SCHEMA_VERSION,
      workouts: this.getWorkouts(),
      exercises: this.getExercises(),
      bodyWeight: this.getBodyWeights(),
      splits: this.getSplits(),
      settings: this.getSettings(),
      drafts: this.getDrafts(),
      exportDate: new Date().toISOString(),
    };
  },

  importAll(data) {
    const prepared = this.prepareImport(data);
    if (!prepared.ok) return false;
    return this.applyImport(prepared);
  },
};

// === Utility functions ===
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('uk-UA', { day: '2-digit', month: 'short', year: 'numeric' });
}

function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 10);
}

function calc1RM(weight, reps) {
  if (!weight || !reps) return 0;
  // Epley formula
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
