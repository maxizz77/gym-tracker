const App = {
  // Workout state
  currentSplit: null,
  currentDayIndex: null,
  currentWorkout: null,

  // UI state
  selectedSplitId: null,
  guideFilterMuscle: '',
  guideFilterEquipment: '',
  guideFavoritesOnly: false,
  guideSearchQuery: '',
  archiveFilter: '',
  archiveSearch: '',
  selectedArchiveDate: null,

  // Charts
  exerciseChart: null,
  bodyWeightChart: null,
  exerciseMetric: 'weight',
  currentExerciseName: null,

  init() {
    const schema = DB.migrateSchema();
    initDefaultExercises();
    DB.migrateSplitFormat();
    this.repairSplitData();
    this.loadSettings();
    this.applyTheme(DB.getSettings().theme);
    this.enhanceDateInputs();
    this.bindHorizontalScrollers();
    this.bindNav();
    this.bindTrainTab();
    this.bindSplitsTab();
    this.bindProgressTab();
    this.bindArchiveTab();
    this.bindGuideTab();
    this.bindDataTab();
    this.bindTimer();
    this.bindModal();
    this.initTrainTab();

    if (schema.newer) {
      this.showToast(`Дані створено новішою версією застосунку (схема ${schema.from}). Онови застосунок.`);
    }

    // Safety net: never lose the last keystrokes if the page is closed/hidden.
    window.addEventListener('pagehide', () => this.autosaveWorkout());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.autosaveWorkout();
    });
  },

  // === MODERN DATE PICKER ===
  formatDateDisplay(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Оберіть дату';
    const [y, m, d] = iso.split('-');
    return `${d}.${m}.${y}`;
  },

  enhanceDateInputs() {
    document.querySelectorAll('input[type="date"]').forEach(input => this.enhanceDateInput(input));
    this.bindDatePickerOnce();
  },

  enhanceDateInput(input) {
    if (!input || input.__dateEnhanced) return;
    input.__dateEnhanced = true;

    const field = document.createElement('div');
    field.className = 'date-field';
    if (input.classList.contains('input-sm')) field.classList.add('date-field-sm');
    input.parentNode.insertBefore(field, input);
    field.appendChild(input);

    const display = document.createElement('button');
    display.type = 'button';
    display.className = 'date-field-display';
    display.setAttribute('aria-haspopup', 'dialog');
    display.innerHTML = `<span class="date-field-text"></span>
      <span class="date-field-icon" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>
      </span>`;
    field.appendChild(display);

    const textEl = display.querySelector('.date-field-text');
    const sync = () => { textEl.textContent = this.formatDateDisplay(input.value); };

    input.classList.add('date-native-hidden');
    input.setAttribute('tabindex', '-1');
    input.setAttribute('aria-hidden', 'true');

    // Keep the visible label in sync with programmatic value updates too.
    const nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    if (nativeValue && nativeValue.get && nativeValue.set) {
      Object.defineProperty(input, 'value', {
        configurable: true,
        enumerable: true,
        get() { return nativeValue.get.call(this); },
        set(v) { nativeValue.set.call(this, v); sync(); },
      });
    }
    input.addEventListener('change', sync);
    input.addEventListener('input', sync);

    display.addEventListener('click', (e) => {
      e.preventDefault();
      this.openDatePicker(input, field);
    });

    sync();
  },

  bindDatePickerOnce() {
    if (this.__datePickerBound) return;
    this.__datePickerBound = true;

    document.addEventListener('pointerdown', (e) => {
      const pop = document.getElementById('date-picker-popover');
      if (!pop || !pop.classList.contains('visible')) return;
      if (pop.contains(e.target)) return;
      if (e.target.closest && e.target.closest('.date-field')) return;
      this.closeDatePicker();
    }, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeDatePicker();
    });

    window.addEventListener('scroll', () => {
      if (this._datePicker) this.positionDatePicker();
    }, true);
    window.addEventListener('resize', () => {
      if (this._datePicker) this.positionDatePicker();
    });
  },

  openDatePicker(input, anchor) {
    let pop = document.getElementById('date-picker-popover');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'date-picker-popover';
      pop.className = 'date-picker-popover';
      pop.setAttribute('role', 'dialog');
      pop.addEventListener('click', (e) => this.handleDatePickerClick(e));
      document.body.appendChild(pop);
    }

    const iso = input.value;
    let base = new Date();
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      const [y, m, d] = iso.split('-').map(Number);
      base = new Date(y, m - 1, d);
    }
    this._datePicker = {
      input,
      anchor,
      year: base.getFullYear(),
      month: base.getMonth(),
      selected: /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : '',
    };

    pop.classList.add('visible');
    this.renderDatePickerMonth();
  },

  positionDatePicker() {
    const pop = document.getElementById('date-picker-popover');
    const st = this._datePicker;
    if (!pop || !st) return;
    const r = st.anchor.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    const margin = 8;
    let top = r.bottom + margin;
    if (top + pr.height > window.innerHeight - margin) {
      top = r.top - pr.height - margin;
    }
    top = Math.max(margin, Math.min(top, window.innerHeight - pr.height - margin));
    let left = r.left;
    left = Math.max(margin, Math.min(left, window.innerWidth - pr.width - margin));
    pop.style.top = top + 'px';
    pop.style.left = left + 'px';
  },

  renderDatePickerMonth() {
    const pop = document.getElementById('date-picker-popover');
    const st = this._datePicker;
    if (!pop || !st) return;

    const months = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
    const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
    const first = new Date(st.year, st.month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-based grid
    const gridStart = new Date(st.year, st.month, 1 - startOffset);
    const todayIso = todayISO();

    let cells = '';
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const cls = ['dp-day'];
      if (d.getMonth() !== st.month) cls.push('other');
      if (iso === todayIso) cls.push('today');
      if (iso === st.selected) cls.push('selected');
      cells += `<button type="button" class="${cls.join(' ')}" data-iso="${iso}">${d.getDate()}</button>`;
    }

    pop.innerHTML = `
      <div class="dp-header">
        <div class="dp-title">${months[st.month]} ${st.year}</div>
        <div class="dp-nav">
          <button type="button" data-dp-nav="-1" aria-label="Попередній місяць">‹</button>
          <button type="button" data-dp-nav="1" aria-label="Наступний місяць">›</button>
        </div>
      </div>
      <div class="dp-weekdays">${weekdays.map(w => `<div>${w}</div>`).join('')}</div>
      <div class="dp-grid">${cells}</div>
      <div class="dp-footer">
        <button type="button" data-dp-clear>Очистити</button>
        <button type="button" data-dp-today>Сьогодні</button>
      </div>
    `;
    this.positionDatePicker();
  },

  handleDatePickerClick(e) {
    const st = this._datePicker;
    if (!st) return;

    const nav = e.target.closest('[data-dp-nav]');
    if (nav) {
      st.month += parseInt(nav.getAttribute('data-dp-nav'), 10);
      if (st.month < 0) { st.month = 11; st.year--; }
      if (st.month > 11) { st.month = 0; st.year++; }
      this.renderDatePickerMonth();
      return;
    }
    if (e.target.closest('[data-dp-today]')) return this.commitDate(todayISO());
    if (e.target.closest('[data-dp-clear]')) return this.commitDate('');
    const day = e.target.closest('[data-iso]');
    if (day) this.commitDate(day.getAttribute('data-iso'));
  },

  commitDate(iso) {
    const st = this._datePicker;
    if (!st) return;
    const input = st.input;
    input.value = iso;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    this.closeDatePicker();
  },

  closeDatePicker() {
    const pop = document.getElementById('date-picker-popover');
    if (pop) pop.classList.remove('visible');
    this._datePicker = null;
  },

  // === HORIZONTAL CHIP ROWS (desktop) ===
  // Chip rows (muscle filters, quick actions) scroll sideways on touch, but a
  // desktop mouse has no swipe. Enable drag-to-scroll and wheel scrolling, and
  // show a slim scrollbar so the overflow is discoverable.
  bindHorizontalScrollers() {
    if (this.__hScrollBound) return;
    this.__hScrollBound = true;

    const SEL = '.muscle-filter, .quick-actions';
    const fromEvent = (e) => (e.target instanceof Element ? e.target.closest(SEL) : null);
    const overflows = (el) => !!el && el.scrollWidth > el.clientWidth + 2;

    let drag = null;

    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const el = fromEvent(e);
      if (!overflows(el)) return;
      drag = { el, startX: e.clientX, startLeft: el.scrollLeft, moved: false };
    });

    document.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.startX;
      if (!drag.moved && Math.abs(dx) < 6) return;
      if (!drag.moved) {
        drag.moved = true;
        drag.el.classList.add('is-dragging');
      }
      drag.el.scrollLeft = drag.startLeft - dx;
      e.preventDefault();
    });

    const finishDrag = () => {
      if (!drag) return;
      drag.el.classList.remove('is-dragging');
      if (drag.moved) this._hScrollClickBlockUntil = Date.now() + 300;
      drag = null;
    };
    document.addEventListener('pointerup', finishDrag);
    document.addEventListener('pointercancel', finishDrag);

    // A drag should not also trigger the chip / button that was grabbed.
    document.addEventListener('click', (e) => {
      if (Date.now() > (this._hScrollClickBlockUntil || 0)) return;
      if (!fromEvent(e)) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    // Mouse wheel over an overflowing row scrolls it sideways until its edge,
    // then the page keeps scrolling normally.
    document.addEventListener('wheel', (e) => {
      if (e.ctrlKey) return;
      const el = fromEvent(e);
      if (!overflows(el)) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!delta) return;
      const max = el.scrollWidth - el.clientWidth;
      if ((el.scrollLeft <= 0 && delta < 0) || (el.scrollLeft >= max - 1 && delta > 0)) return;
      e.preventDefault();
      el.scrollLeft += delta;
    }, { passive: false });
  },

  // One-time/self-healing repair for broken split data from older buggy versions.
  repairSplitData() {
    try {
      const splits = DB.getSplits();
      if (!Array.isArray(splits) || splits.length === 0) return;
      const allExercises = DB.getExercises();
      let changed = false;

      splits.forEach(split => {
        if (!split || !Array.isArray(split.days)) return;
        split.days.forEach(day => {
          if (!day) return;
          if (!Array.isArray(day.exerciseIds)) { day.exerciseIds = []; changed = true; }

          // Normalize muscle names (trim + case-insensitive canonical match).
          const source = (Array.isArray(day.muscles) && day.muscles.length > 0)
            ? day.muscles
            : this.parseMusclesFromLabel(day.label || '');
          const normalized = this.normalizeMuscles(source);
          if (JSON.stringify(normalized) !== JSON.stringify(day.muscles)) {
            day.muscles = normalized;
            changed = true;
          }

          // Drop stale exercise IDs that no longer exist in the exercise database.
          const validIds = [...new Set(day.exerciseIds.filter(id => allExercises.some(e => e.id === id)))];
          if (validIds.length !== day.exerciseIds.length) { day.exerciseIds = validIds; changed = true; }

          // Selected groups match nothing in the exercise database (old/renamed groups):
          // clear them so the day is not stuck with an empty exercise picker.
          if (day.muscles.length > 0 &&
              allExercises.filter(ex => day.muscles.includes(ex.muscleGroup)).length === 0) {
            day.muscles = [];
            changed = true;
          }

          // The exercise list is manual — never repopulate it automatically.
          if (day.muscles.length > 0 && !day.label) {
            day.label = day.muscles.join(' + ');
            changed = true;
          }
        });
      });

      if (changed) DB.saveSplits(splits);
    } catch (e) {
      console.error('repairSplitData error', e);
    }
  },
  // === NAVIGATION ===
  bindNav() {
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => this.switchPage(item.dataset.page));
    });
  },

  switchPage(pageName) {
    this.closeSplitDropdown();
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.querySelector(`.nav-item[data-page="${pageName}"]`).classList.add('active');
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${pageName}`).classList.add('active');
    window.scrollTo(0, 0);

    if (pageName === 'train') {
      // Refresh current split data in case it was edited on another tab
      if (this.selectedSplitId) {
        this.renderSplitDays();
        if (this.currentDayIndex !== null && this.currentSplit && this.currentSplit.days[this.currentDayIndex]) {
          this.selectDay(this.currentDayIndex);
        }
      }
    }
    if (pageName === 'splits') this.renderSplitsPage();
    if (pageName === 'progress') this.renderProgressTab();
    if (pageName === 'archive') this.renderArchiveTab();
    if (pageName === 'guide') this.renderGuideTab();

    // The finish button belongs to the active workout, not to other tabs.
    const fab = document.getElementById('btn-finish-workout');
    if (fab) {
      const hasWorkout = Boolean(this.currentWorkout && Array.isArray(this.currentWorkout.exercises) && this.currentWorkout.exercises.length > 0);
      fab.classList.toggle('visible', pageName === 'train' && hasWorkout);
    }
  },

  // === SETTINGS ===
  applyTheme(theme) {
    const t = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'light' ? '#f2f2f7' : '#0a0a0b');
    if (window.Chart) Chart.defaults.color = t === 'light' ? '#6a6a72' : '#888888';
    // Rebuild visible charts so their colors follow the theme.
    if (document.getElementById('page-progress').classList.contains('active')) {
      this.renderBodyWeightChart();
      if (this.currentExerciseName) this.renderExerciseChart(this.currentExerciseName);
    }
    if (document.getElementById('page-archive').classList.contains('active')) {
      this.renderActivityChart();
    }
  },

  // Stored kg -> display value with Ukrainian decimal comma.
  fmtW(kg) {
    return String(DB.toDisplayWeight(kg)).replace('.', ',');
  },

  applyBodyWeightVisibility() {
    const sec = document.getElementById('bodyweight-section');
    if (sec) sec.classList.toggle('hidden', DB.getSettings().showBodyWeight === false);
  },

  refreshUnitDisplays() {
    this.renderTrainExercises();
    this.renderTopExercises();
    this.renderBodyWeightChart();
    if (this.currentExerciseName) this.renderExerciseChart(this.currentExerciseName);
    const lbl = document.getElementById('body-weight-unit-label');
    if (lbl) lbl.textContent = 'Вага, ' + DB.weightUnitLabel();
  },

  chartColors() {
    const light = document.documentElement.dataset.theme === 'light';
    return {
      text: light ? '#141417' : '#ffffff',
      ticks: light ? '#8a8a93' : '#888888',
      grid: light ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.06)',
    };
  },

  syncSegControl(id, value) {
    document.querySelectorAll('#' + id + ' .seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === value);
    });
  },

  loadSettings() {
    const settings = DB.getSettings();
    document.getElementById('setting-timer-enabled').checked = settings.timerEnabled;
    document.getElementById('setting-timer-sound').checked = settings.timerSound !== false;
    document.getElementById('setting-timer-vibration').checked = settings.timerVibration !== false;
    document.getElementById('setting-bodyweight').checked = settings.showBodyWeight !== false;
    this.syncSegControl('setting-units-seg', settings.units === 'lbs' ? 'lbs' : 'kg');
    this.syncSegControl('setting-theme-seg', settings.theme === 'light' ? 'light' : 'dark');
    this.applyBodyWeightVisibility();
    const bwLbl = document.getElementById('body-weight-unit-label');
    if (bwLbl) bwLbl.textContent = 'Вага, ' + DB.weightUnitLabel();
  },

  // === MODAL ===
  bindModal() {
    // Track whether the mouse was pressed down on the overlay itself.
    // This prevents accidental closes when text selection ends outside the modal.
    let mouseDownOnOverlay = false;
    const overlay = document.getElementById('modal-overlay');

    overlay.addEventListener('mousedown', (e) => {
      mouseDownOnOverlay = e.target.id === 'modal-overlay';
    });

    overlay.addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay' && mouseDownOnOverlay) {
        this.closeModal();
      }
      mouseDownOnOverlay = false;
    });
  },

  openModal(html) {
    document.getElementById('modal-content').innerHTML = html;
    document.getElementById('modal-overlay').classList.add('visible');
  },

  closeModal() {
    this._pickerForArchiveEdit = null;
    document.getElementById('modal-overlay').classList.remove('visible');
  },

  // === TRAIN TAB ===
  initTrainTab() {
    const dateInput = document.getElementById('workout-date');
    dateInput.value = todayISO();

    this.renderSplitSelect();

    // Drop drafts that never got any real input (just an opened day).
    this.cleanupStaleDrafts();

    // Try to restore an unfinished workout (survives reload / browser close)
    const saved = localStorage.getItem('gym_current_workout');
    if (saved) {
      try {
        const workout = JSON.parse(saved);
        if (workout && Array.isArray(workout.exercises) && workout.exercises.length > 0) {
          // Data from older builds has no "touched" marker — keep it and treat as edited,
          // so it is not lost on the next reload.
          workout.touched = true;
          this.currentWorkout = workout;
          this.selectedSplitId = workout.splitId || null;
          this.currentSplit = workout.splitId ? DB.getSplitById(workout.splitId) : null;
          if (this.currentSplit) {
            this.currentDayIndex = this.currentSplit.days.findIndex(d => d.name === workout.splitDay);
            if (this.currentDayIndex < 0) this.currentDayIndex = null;
          } else {
            this.currentDayIndex = null;
          }
          document.getElementById('workout-date').value = workout.date || todayISO();
          // Sync the split dropdown if it exists
          const splitSelect = document.getElementById('workout-split-select');
          if (splitSelect) splitSelect.value = workout.splitId || '';
          this.renderSplitDropdown();
          this.renderSplitDays();
          this.updateActiveDayUI();
          this.renderTrainExercises();
          if (workout.startedAt) this.startWorkoutClock();
          this.notifyWorkoutRestored(workout);
          return; // Workout restored — don't create a new one
        }
        // Nothing worth keeping (e.g. a day that was only opened).
        localStorage.removeItem('gym_current_workout');
      } catch (e) {
        console.error('Failed to restore workout:', e);
        localStorage.removeItem('gym_current_workout');
      }
    }

    // No saved workout — start fresh WITHOUT auto-selecting a split.
    // Nothing is preselected until the user picks a split themselves.
    this.selectedSplitId = null;
    this.currentSplit = null;
    this.currentDayIndex = null;
    this.currentWorkout = null;
    const splitSelect = document.getElementById('workout-split-select');
    if (splitSelect) splitSelect.value = '';
    this.renderSplitDropdown();
    this.renderSplitDays();
    if (DB.getSplits().length === 0) {
      this.renderTrainNoSplits();
    } else {
      this.renderTrainExercises();
    }
  },

  bindTrainTab() {
    document.getElementById('workout-date').addEventListener('change', () => {
      if (this.currentWorkout) {
        this.currentWorkout.date = document.getElementById('workout-date').value;
        this.saveUserEdit();
      }
    });

    document.getElementById('workout-split-select').addEventListener('change', (e) => {
      this.selectSplitFromDropdown(e.target.value);
    });

    // Custom split dropdown
    const splitTrigger = document.getElementById('workout-split-trigger');
    if (splitTrigger) {
      splitTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const menu = document.getElementById('workout-split-menu');
        if (menu && !menu.classList.contains('hidden')) {
          this.closeSplitDropdown();
        } else {
          this.openSplitDropdown();
        }
      });
    }

    // Close dropdown on outside click
    document.addEventListener('click', (e) => {
      const menu = document.getElementById('workout-split-menu');
      if (!menu || menu.classList.contains('hidden')) return;
      const wrap = menu.closest('.split-select-wrap');
      if (wrap && !wrap.contains(e.target)) this.closeSplitDropdown();
    });

    document.getElementById('btn-edit-splits').addEventListener('click', () => {
      this.switchPage('splits');
    });

    document.getElementById('btn-add-exercise').addEventListener('click', () => {
      this.openExercisePicker();
    });

    document.getElementById('btn-finish-workout').addEventListener('click', () => {
      this.finishWorkout();
    });
  },

  renderSplitSelect() {
    const select = document.getElementById('workout-split-select');
    const splits = DB.getSplits();

    // Keep the native select in sync (used by other code paths)
    select.innerHTML = '<option value="">— Оберіть спліт —</option>' +
      splits.map(s => `<option value="${s.id}">${s.name}</option>`).join('');

    this.renderSplitDropdown();
  },

  renderSplitDropdown() {
    const menu = document.getElementById('workout-split-menu');
    const label = document.getElementById('workout-split-label');
    const trigger = document.getElementById('workout-split-trigger');
    if (!menu || !label || !trigger) return;

    const splits = DB.getSplits();
    const currentId = this.selectedSplitId || document.getElementById('workout-split-select').value;

    if (!currentId) {
      label.textContent = '— Спліт —';
      label.classList.add('placeholder');
    } else {
      const cur = splits.find(s => s.id === currentId);
      label.textContent = cur ? cur.name : '— Спліт —';
      label.classList.toggle('placeholder', !cur);
    }

    menu.innerHTML = splits.length === 0
      ? `<div class="split-select-option" style="color:var(--text-tertiary);cursor:default">Немає сплітів</div>`
      : splits.map(s => {
          const daysCount = s.days ? s.days.length : 0;
          return `<div class="split-select-option ${s.id === currentId ? 'selected' : ''}" data-id="${s.id}">
            <span>${s.name}</span>
            <span class="split-select-option-meta">${daysCount} дн.</span>
          </div>`;
        }).join('');

    menu.querySelectorAll('.split-select-option[data-id]').forEach(opt => {
      opt.addEventListener('click', () => {
        this.selectSplitFromDropdown(opt.dataset.id);
        this.closeSplitDropdown();
      });
    });
  },

  selectSplitFromDropdown(splitId) {
    this.selectedSplitId = splitId;
    document.getElementById('workout-split-select').value = splitId;
    this.renderSplitDropdown();
    this.renderSplitDays();
    if (this.currentSplit && this.currentSplit.days.length > 0) {
      this.selectDay(0);
    }
  },

  openSplitDropdown() {
    const menu = document.getElementById('workout-split-menu');
    const trigger = document.getElementById('workout-split-trigger');
    if (!menu || !trigger) return;
    this.renderSplitDropdown();
    menu.classList.remove('hidden');
    trigger.classList.add('open');
  },

  closeSplitDropdown() {
    const menu = document.getElementById('workout-split-menu');
    const trigger = document.getElementById('workout-split-trigger');
    if (!menu || !trigger) return;
    menu.classList.add('hidden');
    trigger.classList.remove('open');
  },

  renderSplitDays() {
    const container = document.getElementById('split-days');
    const label = document.getElementById('split-name-label');

    if (!this.selectedSplitId) {
      container.innerHTML = '';
      label.textContent = 'Обери спліт';
      return;
    }

    const split = DB.getSplitById(this.selectedSplitId);
    this.currentSplit = split;
    label.textContent = split ? split.name : 'Обери спліт';

    if (!split || split.days.length === 0) {
      container.innerHTML = '<div class="empty-state" style="padding:20px;"><div class="empty-text">У спліті немає днів</div></div>';
      return;
    }

    container.innerHTML = split.days.map((d, idx) => `
      <div class="split-day ${idx === this.currentDayIndex ? 'active' : ''}" data-idx="${idx}" onclick="App.selectDay(${idx})">
        <span>${d.name}</span>
        ${d.label ? `<span class="day-name">${d.label}</span>` : ''}
      </div>
    `).join('');

    if (this.currentDayIndex !== null) {
      this.updateActiveDayUI();
    }
  },

  selectDay(idx) {
    this.currentDayIndex = idx;
    this.updateActiveDayUI();

    if (!this.currentSplit || !this.currentSplit.days[idx]) return;

    const day = this.currentSplit.days[idx];
    const dateInput = document.getElementById('workout-date');

    // If the workout already belongs to this split day, keep it as is.
    // (Switching tabs or clicking the same day must not wipe entered sets.)
    if (this.currentWorkout &&
        this.currentWorkout.splitId === this.currentSplit.id &&
        this.currentWorkout.splitDay === day.name) {
      if (dateInput && this.currentWorkout.date) dateInput.value = this.currentWorkout.date;
      this.renderTrainExercises();
      return;
    }

    // Stash the workout currently being edited before switching days.
    if (this.currentWorkout && Array.isArray(this.currentWorkout.exercises) && this.currentWorkout.exercises.length > 0) {
      this.autosaveWorkout();
    }

    // Restore a saved draft for this day, if one exists.
    const draftKey = this.draftKey(this.currentSplit.id, day.name);
    const draft = DB.getDraft(draftKey);
    if (draft && Array.isArray(draft.exercises) && draft.exercises.length > 0) {
      this.currentWorkout = draft;
      if (dateInput) dateInput.value = draft.date || todayISO();
      this.renderTrainExercises();
      if (draft.startedAt) this.startWorkoutClock();
      else this.stopWorkoutClock();
      return;
    }

    // Otherwise start a fresh workout for this day.
    this.currentWorkout = {
      id: uid(),
      date: todayISO(),
      splitId: this.currentSplit.id,
      splitName: this.currentSplit.name,
      splitDay: day.name,
      exercises: [],
    };
    if (dateInput) dateInput.value = this.currentWorkout.date;

    const allExercises = DB.getExercises();

    // The exercise list is entirely manual: load exactly what was saved for the day.
    // Muscle groups only filter the picker in the split editor; they never add exercises.
    const exerciseIds = [...new Set((day.exerciseIds || []).filter(id => allExercises.some(e => e.id === id)))];

    exerciseIds.forEach(exId => {
      const ex = allExercises.find(e => e.id === exId);
      if (ex) {
        // Prefill sets from last workout for this exercise (weight, reps, rir).
        // Sets start with done=false — the user marks each set done with the checkbox.
        const lastPerf = DB.getLastPerformance(ex.name, ex.id);
        const prefillSets = (lastPerf && lastPerf.sets && lastPerf.sets.length > 0)
          ? lastPerf.sets.map(s => ({
              weight: s.weight || '',
              reps: s.reps || '',
              rir: s.rir || '',
              note: '',
              done: false,
            }))
          : [{ weight: '', reps: '', rir: '', note: '', done: false }];

        this.currentWorkout.exercises.push({
          id: uid(),
          exerciseId: ex.id,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          sets: prefillSets,
          completed: false,
        });
      }
    });

    this.stopWorkoutClock();
    this.renderTrainExercises();
  },

  // Parse muscle group names from a day label like "Груди + Біцепс"
  parseMusclesFromLabel(label) {
    if (!label) return [];
    // Split by + , / або &
    const parts = label.split(/[+,/&]+/).map(s => s.trim()).filter(Boolean);
    // Match against known muscle groups
    return parts.filter(p => MUSCLE_GROUPS.includes(p));
  },

  // Normalize a muscle list: keep only canonical MUSCLE_GROUPS names
  // (case/whitespace-insensitive) and remove duplicates.
  normalizeMuscles(list) {
    if (!Array.isArray(list)) return [];
    const result = [];
    list.forEach(m => {
      if (typeof m !== 'string') return;
      const t = m.trim().toLowerCase();
      const canonical = MUSCLE_GROUPS.find(g => g.toLowerCase() === t);
      if (canonical && !result.includes(canonical)) result.push(canonical);
    });
    return result;
  },

  // Normalize a day's data: canonical muscle names and a clean manual exercise list.
  // Muscle chips are only a picker filter — the exercise list is never generated automatically.
  syncExercisesForDay(day) {
    if (!day) return;
    day.muscles = this.normalizeMuscles(
      (Array.isArray(day.muscles) && day.muscles.length > 0)
        ? day.muscles
        : this.parseMusclesFromLabel(day.label || '')
    );
    const allExercises = DB.getExercises();
    day.exerciseIds = [...new Set((day.exerciseIds || []).filter(id => allExercises.some(e => e.id === id)))];
  },
  updateActiveDayUI() {
    document.querySelectorAll('.split-day').forEach((el, idx) => {
      el.classList.toggle('active', idx === this.currentDayIndex);
    });
  },

  renderTrainNoSplits() {
    const container = document.getElementById('train-exercises');
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">▦</div>
        <div class="empty-title">Ще немає сплітів</div>
        <div class="empty-text">Створи свій перший спліт у вкладці «Спліти», і вправи підтягуватимуться автоматично.</div>
        <button class="btn btn-primary" onclick="App.switchPage('splits')">Створити спліт</button>
      </div>
    `;
    this.updateProgress();
  },

  renderTrainExercises() {
    const container = document.getElementById('train-exercises');
    const fab = document.getElementById('btn-finish-workout');
    if (!this.currentWorkout || !Array.isArray(this.currentWorkout.exercises) || this.currentWorkout.exercises.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">✎</div>
          <div class="empty-title">Вправи не додані</div>
          <div class="empty-text">Натисни «Додати вправу», щоб почати тренування.</div>
        </div>
      `;
      if (fab) fab.classList.remove('visible');
      this.updateProgress();
      return;
    }

    container.innerHTML = '';
    this.currentWorkout.exercises.forEach((ex, idx) => {
      try {
        if (!Array.isArray(ex.sets) || ex.sets.length === 0) {
          ex.sets = [{ weight: '', reps: '', rir: '', note: '', done: false }];
        }
        const entry = this.createExerciseEntry(ex, idx);
        container.appendChild(entry);
        // renderSets must be called after the element is in the DOM
        this.renderSets(ex, idx);
      } catch (err) {
        console.error('render exercise failed:', ex && ex.name, err);
      }
    });
    if (fab) fab.classList.add('visible');
    this.bindTrainExerciseDrag();
    this.updateProgress();
    document.querySelectorAll('.exercise-note-input').forEach(el => this.autoGrowTextarea(el));
    this.autosaveWorkout();
  },

  setsLabelFor(ex) {
    const workSets = ex.sets.filter(s => !s.warmup);
    const doneSets = workSets.filter(s => this.isSetDone(s)).length;
    const totalSets = workSets.length;
    const warmCount = ex.sets.length - totalSets;
    let label = '';
    if (totalSets > 0) {
      label = doneSets > 0
        ? ` · ${doneSets}/${totalSets} підх.`
        : (totalSets > 1 ? ` · ${totalSets} підх.` : '');
    }
    if (warmCount > 0) label += ` · ${warmCount} розм.`;
    return label;
  },

  // Plate increment by equipment (total weight): barbell 2.5 kg
  // (1.25 kg plates go on both sides), dumbbells 2 kg,
  // cable/stack machines 5 kg, everything else 2.5 kg.
  equipmentStepKg(ex) {
    const guideEx = ex && DB.getExercises().find(e => e.id === ex.exerciseId || e.name === ex.name);
    const src = guideEx || ex || {};
    const equipment = (src.equipment || '').toLowerCase();
    const name = (src.name || '').toLowerCase();
    if (equipment.includes('гантел') || name.includes('гантел')) return 2;
    if (equipment.includes('штан') || name.includes('штан') || name.includes('грифа')) return 2.5;
    if (equipment.includes('тренажер') || /кросовер|блок|трос|канат/.test(name)) return 5;
    return 2.5;
  },

  // Default rep goal: 8 for main compound lifts, 12 for accessories.
  // A per-exercise override (goalReps in the guide) always wins.
  defaultGoalReps(ex) {
    const name = ((ex && ex.name) || '').toLowerCase();
    return /жим|прис|станова|тяга|підтяг|віджим|випад|фронтальн|над головою|армійськ|ногами|брус/.test(name) ? 8 : 12;
  },

  setExerciseGoal(exId, value) {
    const n = parseInt(value, 10);
    DB.updateExercise(exId, { goalReps: Number.isFinite(n) && n >= 1 && n <= 50 ? n : null });
    this.renderGuideExercises();
  },

  isCoachDismissed(name) {
    try {
      const map = JSON.parse(localStorage.getItem('gym_coach_dismissed') || '{}');
      const list = map[todayISO()];
      return Array.isArray(list) && list.includes(name);
    } catch (e) {
      return false;
    }
  },

  dismissCoachHint(exIndex) {
    const ex = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const today = todayISO();
    let list = [];
    try {
      const map = JSON.parse(localStorage.getItem('gym_coach_dismissed') || '{}');
      if (Array.isArray(map[today])) list = map[today];
    } catch (e) { /* fresh map below */ }
    if (!list.includes(ex.name)) list.push(ex.name);
    try {
      localStorage.setItem('gym_coach_dismissed', JSON.stringify({ [today]: list }));
    } catch (e) { /* card removal below still hides it this session */ }
    if (this._coachHints) delete this._coachHints[exIndex];
    const card = document.getElementById('coach-' + ex.id);
    if (card) card.remove();
  },

  // Deterministic next-session suggestion from the last performed sets,
  // their RIR and the rep goal. Returns null when there is no signal.
  historyCoachHint(ex) {
    if (!ex || this.isCoachDismissed(ex.name)) return null;
    const lastPerf = DB.getLastPerformance(ex.name, ex.exerciseId);
    if (!lastPerf || !lastPerf.sets || !lastPerf.sets.length) return null;

    let top = null;
    lastPerf.sets.forEach(s => {
      const w = parseFloat(s.weight), r = parseInt(s.reps, 10);
      if (!Number.isFinite(w) || !Number.isFinite(r)) return;
      if (!top || w > top.weight || (w === top.weight && r > top.reps)) {
        top = { weight: w, reps: r, rir: s.rir };
      }
    });
    if (!top) return null;

    const guideEx = DB.getExercises().find(e => e.id === ex.exerciseId || e.name === ex.name);
    const goal = (guideEx && Number.isFinite(+guideEx.goalReps) && +guideEx.goalReps >= 1)
      ? Math.round(+guideEx.goalReps)
      : this.defaultGoalReps(guideEx || ex);

    let rir = parseInt(top.rir, 10);
    if (!Number.isFinite(rir)) {
      const rs = lastPerf.sets.map(s => parseInt(s.rir, 10)).filter(Number.isFinite);
      rir = rs.length ? Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) : null;
    }

    const plateau = DB.getProgressionHint(ex.name, ex.exerciseId);
    const unit = DB.weightUnitLabel();
    const stepKg = this.equipmentStepKg(guideEx || ex);
    const upWeight = Math.round((top.weight + stepKg) * 100) / 100;
    const lastTxt = `${this.fmtW(top.weight)} ${unit} × ${top.reps}`;
    const rirTxt = rir !== null ? `, RIR ${rir}` : '';

    if (plateau && top.reps >= Math.max(1, goal - 2) && (rir === null || rir <= 3)) {
      return {
        weightKg: upWeight, repsLow: Math.max(1, goal - 2), repsHigh: goal,
        reason: `Минулого разу ${lastTxt}${rirTxt}. Три тренування поспіль той самий результат — час брати трохи важче.`,
      };
    }
    if (top.reps >= goal) {
      if (rir !== null && rir >= 4) {
        return {
          weightKg: top.weight, repsLow: top.reps + 1, repsHigh: top.reps + 2,
          reason: `Минулого разу ${lastTxt} із RIR ${rir} — лишився великий запас. Додай повторення при тій самій вазі.`,
        };
      }
      return {
        weightKg: upWeight, repsLow: Math.max(1, goal - 2), repsHigh: goal,
        reason: `Минулого разу ${lastTxt}${rirTxt} — ціль ${goal} повторів досягнута. Наступний крок — трохи важче.`,
      };
    }
    if (rir !== null && rir >= 3 && top.reps >= goal - 4) {
      return {
        weightKg: top.weight, repsLow: top.reps + 1, repsHigh: Math.min(goal, top.reps + 2),
        reason: `Минулого разу ${lastTxt} із RIR ${rir} — є запас. Додай повторення в межах цілі ${goal}.`,
      };
    }
    if (top.reps >= goal - 2) {
      return {
        weightKg: top.weight, repsLow: top.reps, repsHigh: goal,
        reason: `Минулого разу ${lastTxt}${rirTxt}. Ціль — ${goal} повторів при тій самій вазі.`,
      };
    }
    // Far below goal at near-failure RIR: honest lighter option.
    if (top.reps <= goal - 4 && rir !== null && rir <= 1) {
      const lighter = Math.round((top.weight - stepKg) * 100) / 100;
      if (lighter > 0) {
        return {
          weightKg: lighter, repsLow: Math.max(1, top.reps), repsHigh: Math.min(goal, top.reps + 2),
          reason: `Минулого разу ${lastTxt} із RIR ${rir} — далеко від цілі ${goal}. Скинь трохи вагу і закріпи результат.`,
        };
      }
    }
    return null;
  },

  coachCardHtml(hint, exIndex, exId) {
    return `<div class="coach-card" id="coach-${exId}">
        <div class="coach-head">
          <span class="coach-label">Ціль на сьогодні</span>
        </div>
        <div class="coach-target">${this.fmtW(hint.weightKg)} ${DB.weightUnitLabel()} × ${hint.repsLow === hint.repsHigh ? hint.repsHigh : `${hint.repsLow}–${hint.repsHigh}`}</div>
        <div class="coach-reason">${hint.reason}</div>
        <div class="coach-actions">
          <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); App.applyCoachHint(${exIndex})">Застосувати</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="event.stopPropagation(); App.applyCoachHintToAll(${exIndex})">До всіх</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="event.stopPropagation(); App.dismissCoachHint(${exIndex})">Відхилити</button>
        </div>
      </div>`;
  },

  // History-based hint, adapted live to sets already performed today.
  getCoachHint(ex) {
    const base = this.historyCoachHint(ex);
    if (!base || !ex || !Array.isArray(ex.sets)) return base;
    const cur = ex.sets.filter(s => !s.warmup && (this.isSetDone(s) || s._edited) && s.weight && s.reps);
    if (!cur.length) return base;
    const last = cur[cur.length - 1];
    const w = parseFloat(last.weight), r = parseInt(last.reps, 10);
    if (!Number.isFinite(w) || !Number.isFinite(r)) return base;
    const lastRir = parseInt(last.rir, 10);
    const rir = Number.isFinite(lastRir) ? lastRir : null;
    const unit = DB.weightUnitLabel();
    const lastTxt = `${this.fmtW(w)} ${unit} × ${r}`;
    const rirTxt = rir !== null ? `, RIR ${rir}` : '';
    const stepKg = this.equipmentStepKg(ex);
    const round2 = v => Math.round(v * 100) / 100;

    if (r >= base.repsHigh && (rir === null || rir <= 2)) {
      return {
        weightKg: round2(w + stepKg), repsLow: base.repsLow, repsHigh: base.repsHigh,
        reason: `Щойно було ${lastTxt}${rirTxt} — зайшло легко. Наступний підхід важчий.`,
      };
    }
    if (r < base.repsLow) {
      if (r <= base.repsLow - 3 && w - stepKg > 0) {
        return {
          weightKg: round2(w - stepKg), repsLow: Math.max(1, r), repsHigh: base.repsHigh,
          reason: `Щойно ${lastTxt} — нижче запланованого діапазону. Наступний підхід легший, щоб закріпити техніку.`,
        };
      }
      return {
        weightKg: w, repsLow: r, repsHigh: base.repsHigh,
        reason: `Щойно ${lastTxt}${rirTxt} — нижче цілі. Тримай цю вагу й добивай повтори.`,
      };
    }
    if (r >= base.repsLow && r <= base.repsHigh) {
      return {
        weightKg: w, repsLow: base.repsLow, repsHigh: base.repsHigh,
        reason: `Щойно ${lastTxt} — у запланованому діапазоні. Тримай цю вагу на наступний підхід.`,
      };
    }
    return base;
  },

  // Recompute the hint card in place after a set is checked/unchecked,
  // without re-rendering the whole list (scroll stability).
  refreshCoachCard(exIndex) {
    const ex = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const hint = this.getCoachHint(ex);
    if (!this._coachHints) this._coachHints = {};
    if (hint) this._coachHints[exIndex] = hint;
    else delete this._coachHints[exIndex];

    const body = document.getElementById('body-' + ex.id);
    if (!body) return;
    const existing = document.getElementById('coach-' + ex.id);
    if (existing) existing.remove();
    if (!hint) return;
    const tpl = document.createElement('div');
    tpl.innerHTML = this.coachCardHtml(hint, exIndex, ex.id);
    body.insertBefore(tpl.firstElementChild, body.firstChild);
  },

  applyCoachHint(exIndex) {
    const ex = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    const hint = this._coachHints && this._coachHints[exIndex];
    if (!ex || !hint) return;
    let setIdx = (ex.sets || []).findIndex(s => !s.warmup && !s.weight && !s.reps);
    if (setIdx < 0) setIdx = (ex.sets || []).findIndex(s => !s.warmup);
    if (setIdx < 0) setIdx = 0;
    const set = ex.sets && ex.sets[setIdx];
    if (!set) return;
    set.weight = hint.weightKg;
    set.reps = String(hint.repsHigh);
    set._edited = true;
    this.stampWorkoutStart();
    this.dismissCoachHint(exIndex);
    this.renderSets(ex, exIndex);
    this.saveUserEdit();
    const row = this.setRowElement(ex, setIdx);
    const input = row && row.querySelectorAll('.stepper-input-compact')[0];
    if (input) input.focus();
  },

  // Apply the hinted weight/reps to every not-yet-performed working set at
  // once (warm-ups and already-done sets keep their values, so if the new
  // weight doesn't go, the remaining sets can be dialed back individually).
  applyCoachHintToAll(exIndex) {
    const ex = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    const hint = this._coachHints && this._coachHints[exIndex];
    if (!ex || !hint || !Array.isArray(ex.sets)) return;
    let firstIdx = -1;
    ex.sets.forEach((set, idx) => {
      if (!set || set.warmup || this.isSetDone(set)) return;
      set.weight = hint.weightKg;
      set.reps = String(hint.repsHigh);
      set._edited = true;
      if (firstIdx < 0) firstIdx = idx;
    });
    if (firstIdx < 0) return;
    this.stampWorkoutStart();
    this.dismissCoachHint(exIndex);
    this.renderSets(ex, exIndex);
    this.saveUserEdit();
    const row = this.setRowElement(ex, firstIdx);
    const input = row && row.querySelectorAll('.stepper-input-compact')[0];
    if (input) input.focus();
  },

  createExerciseEntry(ex, exIndex) {
    const div = document.createElement('div');
    div.className = 'exercise-entry';
    div.setAttribute('data-ex-id', ex.id != null ? String(ex.id) : '');
    if (ex.completed) div.classList.add('completed');

    const lastPerf = DB.getLastPerformance(ex.name, ex.exerciseId);
    const lastPerfHtml = lastPerf
      ? `<div class="last-perf">Минулого разу: ${lastPerf.setsStr}</div>`
      : '';

    const coachHint = this.getCoachHint(ex);
    if (!this._coachHints) this._coachHints = {};
    if (coachHint) this._coachHints[exIndex] = coachHint;
    else delete this._coachHints[exIndex];
    const coachHtml = coachHint ? this.coachCardHtml(coachHint, exIndex, ex.id) : '';

    const progHint = coachHint ? null : DB.getProgressionHint(ex.name, ex.exerciseId);
    const progStep = DB.getUnits() === 'lbs' ? '+5 lbs' : '+2,5 кг';
    const progHintHtml = progHint
      ? `<div class="prog-hint">Плато: ${this.fmtW(progHint.weight)} ${DB.weightUnitLabel()} × ${progHint.reps} уже 3 тренування поспіль. ${progHint.reps >= 8 ? `Спробуй ${progStep}.` : `Спробуй додати повторення або ${progStep}.`}</div>`
      : '';

    // Technique hint from the exercise guide
    const guideEx = DB.getExercises().find(e => e.id === ex.exerciseId || e.name === ex.name);
    const techniqueHtml = (guideEx && guideEx.technique)
      ? `<button class="technique-hint-btn" onclick="event.stopPropagation(); App.toggleTechniqueHint('${ex.id}')">Техніка</button>
         <div class="technique-hint hidden" id="tech-${ex.id}">
           <div class="technique-hint-row">
             <div class="guide-thumb" onclick="event.stopPropagation(); App.openGuideModal('${guideEx.id}')" title="Збільшити">${ExerciseAnimation.render(guideEx)}</div>
             <div>
               <div class="technique-hint-text">${guideEx.technique}</div>
               ${guideEx.synergists && guideEx.synergists.length ? `<div class="technique-hint-sub">Синергісти: ${guideEx.synergists.join(', ')}</div>` : ''}
               ${guideEx.alternatives && guideEx.alternatives.length ? `<div class="technique-hint-sub">Альтернативи: ${guideEx.alternatives.join(', ')}</div>` : ''}
             </div>
           </div>
         </div>`
      : '';

    const setsLabel = this.setsLabelFor(ex);
    const workSets = Array.isArray(ex.sets) ? ex.sets.filter(s => s && !s.warmup) : [];
    const doneWorkSets = workSets.filter(s => this.isSetDone(s)).length;
    const exPct = workSets.length > 0 ? Math.round((doneWorkSets / workSets.length) * 100) : (ex.completed ? 100 : 0);

    div.innerHTML = `
      <div class="ex-card-prog"><div class="ex-card-prog-fill" id="ex-prog-${ex.id}" style="width:${exPct}%"></div></div>
      <div class="exercise-entry-header">
        <span class="drag-handle" title="Утримуйте, щоб перемістити">⠿</span>
        <button class="exercise-toggle-btn ${ex.completed ? 'checked' : ''}" onclick="App.toggleExerciseComplete(${exIndex})" title="Готово">
          ✓
        </button>
        <div class="exercise-info" onclick="App.toggleExerciseCollapse(${exIndex})">
          <div class="exercise-name-display">
            <span class="collapse-chevron" id="chevron-${ex.id}">${ex.completed ? '▶' : '▼'}</span>
            ${ex.name}
          </div>
          <div class="exercise-muscle">${ex.muscleGroup}${setsLabel}</div>
          ${ex.completed ? '' : lastPerfHtml}
          ${ex.completed ? '' : progHintHtml}
          ${ex.completed ? '' : techniqueHtml}
        </div>
        <div class="exercise-actions-top">
          <button class="icon-btn" onclick="App.swapExercise(${exIndex})" title="Замінити">↻</button>
          <button class="icon-btn danger" onclick="App.removeExercise(${exIndex})" title="Видалити">✕</button>
        </div>
      </div>
      <div class="exercise-body" id="body-${ex.id}" style="${ex.completed ? 'display:none;' : ''}">
        ${coachHtml}
        <div class="sets-header">
          <span title="W — розминковий підхід (натисніть на номер, щоб перемкнути тип)">#</span>
          <span>Вага / Повтори</span>
          <span>RIR</span>
          <span></span>
          <span></span>
        </div>
        <div class="sets-container" id="sets-${ex.id}"></div>
        <div class="set-meta-row" style="background:transparent; border:none; padding-top:0;">
          <select class="select" id="rir-template-${ex.id}" onchange="App.applyRirTemplate(${exIndex}, this.value)" style="font-size:0.78rem; padding:6px 8px;">
            <option value="">RIR всім</option>
            <option value="0">RIR 0</option>
            <option value="1">RIR 1</option>
            <option value="2">RIR 2</option>
            <option value="3">RIR 3</option>
            <option value="4">RIR 4</option>
          </select>
        </div>
        <textarea class="textarea exercise-note-input" rows="2" placeholder="Нотатка до вправи…" oninput="App.updateExerciseNote(${exIndex}, this)">${(ex.note || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea>
        <div class="exercise-footer">
          <button class="btn" onclick="App.addSet(${exIndex})">+ Підхід</button>
          <button class="btn btn-outline" onclick="App.showRestButtons('${ex.id}')">Відпочинок</button>
        </div>
        <div class="rest-section" id="rest-${ex.id}" style="display:none;">
          <div class="rest-label">Таймер відпочинку</div>
          <div class="rest-buttons">
            <button class="rest-btn" onclick="App.startRest(90, '${ex.id}')">90 с</button>
            <button class="rest-btn" onclick="App.startRest(120, '${ex.id}')">2 хв</button>
            <button class="rest-btn" onclick="App.startRest(180, '${ex.id}')">3 хв</button>
            <button class="rest-btn" onclick="App.startRest(240, '${ex.id}')">4 хв</button>
          </div>
        </div>
      </div>
    `;

    return div;
  },

  toggleTechniqueHint(exId) {
    const el = document.getElementById(`tech-${exId}`);
    if (el) el.classList.toggle('hidden');
  },

  toggleExerciseComplete(exIndex) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    ex.completed = !ex.completed;
    this.renderTrainExercises();
    this.updateProgress();
    this.saveUserEdit();
  },

  toggleExerciseCollapse(exIndex) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const body = document.getElementById(`body-${ex.id}`);
    if (!body) return;
    const chevron = document.getElementById(`chevron-${ex.id}`);
    const isHidden = body.style.display === 'none';
    body.style.display = isHidden ? '' : 'none';
    if (chevron) chevron.textContent = isHidden ? '▼' : '▶';
  },

  renderSets(ex, exIndex) {
    const container = document.getElementById(`sets-${ex.id}`);
    if (!container) return;

    if (ex.sets.length === 0) {
      ex.sets.push({ weight: '', reps: '', rir: '', note: '', done: false });
    }

    container.innerHTML = '';
    let markedNext = false;
    ex.sets.forEach((set, setIdx) => {
      const row = this.createSetRow(ex, exIndex, set, setIdx);
      if (!markedNext && !set.warmup && !this.isSetDone(set)) {
        const inner = row.querySelector('.set-row-compact');
        if (inner) inner.classList.add('set-next');
        markedNext = true;
      }
      container.appendChild(row);
    });
  },

  createSetRow(ex, exIndex, set, setIdx) {
    const wrapper = document.createElement('div');
    const isDone = this.isSetDone(set);
    const hasValues = !!(set.weight || set.reps);
    const isWarmup = set.warmup === true;
    const workNum = ex.sets.slice(0, setIdx + 1).filter(s => !s.warmup).length;
    wrapper.innerHTML = `
      <div class="set-row-compact ${isDone ? 'set-done' : ''} ${isWarmup ? 'warmup' : ''}">
        <button type="button" class="set-num-compact set-type-btn ${isWarmup ? 'is-warmup' : ''}" onclick="App.toggleSetType(${exIndex}, ${setIdx})" title="${isWarmup ? 'Розминковий підхід. Натисніть, щоб зробити робочим' : 'Робочий підхід. Натисніть, щоб зробити розминковим'}">${isWarmup ? 'W' : workNum}</button>
        <div class="set-steppers">
          <div class="stepper-compact">
            <button type="button" class="stepper-btn-compact" onclick="App.stepperChange(${exIndex}, ${setIdx}, 'weight', -2.5)">−</button>
            <input type="text" class="stepper-input-compact" value="${DB.toDisplayWeight(set.weight)}" placeholder="0" inputmode="decimal"
              oninput="App.updateSetField(${exIndex}, ${setIdx}, 'weight', this.value)">
            <button type="button" class="stepper-btn-compact" onclick="App.stepperChange(${exIndex}, ${setIdx}, 'weight', 2.5)">+</button>
            <span class="stepper-unit">${DB.weightUnitLabel()}</span>
          </div>
          <div class="stepper-compact">
            <button type="button" class="stepper-btn-compact" onclick="App.stepperChange(${exIndex}, ${setIdx}, 'reps', -1)">−</button>
            <input type="text" class="stepper-input-compact" value="${set.reps}" placeholder="0" inputmode="numeric"
              oninput="App.updateSetField(${exIndex}, ${setIdx}, 'reps', this.value)">
            <button type="button" class="stepper-btn-compact" onclick="App.stepperChange(${exIndex}, ${setIdx}, 'reps', 1)">+</button>
            <span class="stepper-unit">×</span>
          </div>
        </div>
        <button type="button" class="set-rir-btn ${set.rir ? 'has-value' : ''}" onclick="App.cycleSetRir(${exIndex}, ${setIdx}, this)" title="RIR — натисніть, щоб змінити">${set.rir !== '' && set.rir != null ? set.rir : 'RIR'}</button>
        <div class="set-actions-compact">
          <button type="button" class="set-check-btn ${isDone ? 'checked' : ''}" onclick="App.toggleSetDone(${exIndex}, ${setIdx})" title="Виконано">✓</button>
          <button type="button" class="set-delete-btn" onclick="App.deleteSet(${exIndex}, ${setIdx})" title="Видалити підхід">✕</button>
        </div>
      </div>
    `;
    return wrapper;
  },

  // A set is "done" if it has an explicit done flag.
  // For legacy data (no done flag) fall back to having weight+reps filled in.
  isSetDone(set) {
    if (!set) return false;
    if (typeof set.done === 'boolean') return set.done;
    return !!(set.weight && set.reps);
  },

  // Tap the set number to switch between a working set and a warm-up set.
  // Warm-ups never count toward progress, records or volume.
  toggleSetType(exIndex, setIdx) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const set = ex.sets[setIdx];
    if (!set) return;
    set.warmup = set.warmup !== true;
    this.renderSets(ex, exIndex);
    // Refresh the header counter without rebuilding the whole list.
    const entry = document.querySelector(`[data-ex-id="${ex.id}"]`);
    const muscleEl = entry && entry.querySelector('.exercise-muscle');
    if (muscleEl) muscleEl.textContent = `${ex.muscleGroup || ''}${this.setsLabelFor(ex)}`;
    this.updateProgress();
    this.saveUserEdit();
  },

  toggleSetDone(exIndex, setIdx) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const set = ex.sets[setIdx];
    if (!set) return;

    const wasDone = this.isSetDone(set);
    set.done = !wasDone;

    // Update the row in place instead of re-rendering the whole list:
    // rebuilding DOM under a finger makes mobile browsers jump the scroll.
    const row = this.setRowElement(ex, setIdx);
    if (row) {
      row.classList.toggle('set-done', set.done);
      const btn = row.querySelector('.set-check-btn');
      if (btn) btn.classList.toggle('checked', set.done);
    }
    if (set.done) this.stampWorkoutStart();
    this.refreshCoachCard(exIndex);
    this.updateProgress();
    this.saveUserEdit();
  },

  applyRirTemplate(exIndex, value) {
    if (!value) return;
    const ex = this.currentWorkout.exercises[exIndex];
    ex.sets.forEach(s => s.rir = value);
    this.renderSets(ex, exIndex);
    this.saveUserEdit();
  },

  // The DOM row for a set, used to update values without a full re-render.
  setRowElement(ex, setIdx) {
    if (!ex || ex.id == null) return null;
    const container = document.getElementById(`sets-${ex.id}`);
    if (!container) return null;
    return container.querySelectorAll('.set-row-compact')[setIdx] || null;
  },

  stepperChange(exIndex, setIdx, field, delta) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const set = ex.sets[setIdx];
    if (!set) return;

    // Write the new value straight into the visible input. A full re-render
    // here steals focus and makes the page scroll on phones.
    const row = this.setRowElement(ex, setIdx);
    const input = row && row.querySelectorAll('.stepper-input-compact')[field === 'weight' ? 0 : 1];

    if (field === 'weight') {
      // Step by equipment increments (barbell 2.5 / dumbbells 2 / cable 5 kg),
      // snapped to that grid; storage stays kg.
      const stepKg = this.equipmentStepKg(ex);
      const curKg = parseFloat(set.weight) || 0;
      let nextKg = curKg + Math.sign(delta) * stepKg;
      if (nextKg < 0) nextKg = 0;
      nextKg = Math.round(nextKg / stepKg) * stepKg;
      nextKg = Math.round(nextKg * 100) / 100;
      set.weight = nextKg;
      set._edited = true;
      if (input) input.value = String(DB.toDisplayWeight(nextKg));
    } else {
      let val = parseFloat(set[field]) || 0;
      val += delta;
      if (val < 0) val = 0;
      set[field] = Math.round(val);
      set._edited = true;
      if (input) input.value = String(set[field]);
    }

    this.stampWorkoutStart();
    this.saveUserEdit();
  },

  autoGrowTextarea(el) {
    if (!el) return;
    el.style.height = 'auto';
    const max = 160;
    el.style.height = Math.min(el.scrollHeight, max) + 'px';
    el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
  },

  updateExerciseNote(exIndex, el) {
    const ex = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const isEl = el && typeof el === 'object';
    ex.note = isEl ? el.value : el;
    if (isEl) this.autoGrowTextarea(el);
    this.saveUserEdit();
  },

  cycleSetRir(exIndex, setIdx, btn) {
    const ex = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    const set = ex && ex.sets[setIdx];
    if (!set) return;
    const order = ['', '0', '1', '2', '3', '4'];
    const cur = (set.rir === null || set.rir === undefined) ? '' : String(set.rir);
    const next = order[(order.indexOf(cur) + 1) % order.length];
    set.rir = next;
    set._edited = true;
    if (btn) {
      btn.textContent = next === '' ? 'RIR' : next;
      btn.classList.toggle('has-value', next !== '');
    }
    this.saveUserEdit();
  },

  updateSetField(exIndex, setIdx, field, value) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const set = ex.sets[setIdx];
    if (!set) return;
    // Weight is typed in display units; storage stays kg.
    set[field] = field === 'weight' ? DB.toStorageWeight(value) : value;
    // Session-only marker: separates sets the user actually entered from
    // prefilled plans. Stripped before archiving.
    set._edited = true;
    if (String(value).trim() !== '') this.stampWorkoutStart();
    this.saveUserEdit();
  },

  addSet(exIndex) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;

    // Prefill from the last filled set in this workout, if any
    const lastSet = [...ex.sets].reverse().find(s => s.weight || s.reps);
    if (lastSet) {
      ex.sets.push({ weight: lastSet.weight, reps: lastSet.reps, rir: lastSet.rir, note: '', done: false, warmup: lastSet.warmup === true });
    } else {
      ex.sets.push({ weight: '', reps: '', rir: '', note: '', done: false, warmup: false });
    }
    this.renderSets(ex, exIndex);
    this.updateProgress();
    this.saveUserEdit();
  },

  duplicateSet(exIndex, setIdx) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    ex.sets.splice(setIdx + 1, 0, { ...ex.sets[setIdx] });
    this.renderSets(ex, exIndex);
    this.updateProgress();
    this.saveUserEdit();
  },

  deleteSet(exIndex, setIdx) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    ex.sets.splice(setIdx, 1);
    if (ex.sets.length === 0) ex.sets.push({ weight: '', reps: '', rir: '', note: '', done: false });
    this.renderSets(ex, exIndex);
    this.updateProgress();
    this.saveUserEdit();
  },

  addExerciseToWorkout(exerciseId) {
    const allExercises = DB.getExercises();
    const ex = allExercises.find(e => e.id === exerciseId);
    if (!ex) return;

    // If there is no active workout (e.g. after finishing one), start one for the
    // currently selected split day instead of throwing.
    if (!this.currentWorkout) {
      const split = this.selectedSplitId ? DB.getSplitById(this.selectedSplitId) : null;
      const day = (split && this.currentSplit && this.currentDayIndex !== null)
        ? this.currentSplit.days[this.currentDayIndex]
        : null;
      this.currentWorkout = {
        id: uid(),
        date: document.getElementById('workout-date').value || todayISO(),
        splitId: split ? split.id : null,
        splitName: split ? split.name : '',
        splitDay: day ? day.name : '',
        exercises: [],
      };
    }

    const lastPerf = DB.getLastPerformance(ex.name, ex.id);
    const prefillSets = (lastPerf && lastPerf.sets && lastPerf.sets.length > 0)
      ? lastPerf.sets.map(s => ({ weight: s.weight || '', reps: s.reps || '', rir: s.rir || '', note: '', done: false }))
      : [{ weight: '', reps: '', rir: '', note: '', done: false }];

    this.currentWorkout.exercises.push({
      id: uid(),
      exerciseId: ex.id,
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      sets: prefillSets,
      completed: false,
      note: '',
    });

    this.currentWorkout.touched = true;
    this.renderTrainExercises();
    this.closeModal();
  },

  removeExercise(exIndex) {
    const ex = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    const hasData = Array.isArray(ex.sets) && ex.sets.some(s => this.isSetDone(s) || s.weight || s.reps || s.rir || s.note);
    const msg = hasData
      ? `Видалити «${ex.name}» з тренування?\nУсі введені підходи цієї вправи буде втрачено.`
      : `Видалити «${ex.name}» з тренування?`;
    if (!confirm(msg)) return;
    this.currentWorkout.exercises.splice(exIndex, 1);
    this.currentWorkout.touched = true;
    this.renderTrainExercises();
  },

  swapExercise(exIndex) {
    const ex = this.currentWorkout.exercises[exIndex];
    if (!ex) return;
    this.openExercisePicker(exIndex, ex.muscleGroup);
  },

  showRestButtons(exId) {
    const el = document.getElementById(`rest-${exId}`);
    if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
  },

  showRest(exId) {
    const el = document.getElementById(`rest-${exId}`);
    if (el) el.style.display = 'block';
  },

  hideRest(exId) {
    const el = document.getElementById(`rest-${exId}`);
    if (el) el.style.display = 'none';
  },

  // Picker action depends on context: live swap, live add, or archive-edit swap.
  pickerClick(swapIndex, exId) {
    if (this._pickerForArchiveEdit) return `App.archiveSwapExerciseConfirm('${exId}')`;
    return swapIndex !== null
      ? `App.swapExerciseConfirm(${swapIndex}, '${exId}')`
      : `App.addExerciseToWorkout('${exId}')`;
  },

  openExercisePicker(swapIndex = null, filterMuscle = '') {
    this._currentPickerSwapIndex = swapIndex;
    const allExercises = DB.getExercises();
    let filtered = filterMuscle ? allExercises.filter(e => e.muscleGroup === filterMuscle) : allExercises;

    const muscleChips = `<span class="muscle-chip ${filterMuscle === '' ? 'active' : ''}" onclick="App.filterExercisePicker('${swapIndex !== null ? swapIndex : 'null'}', '')">Усі</span>` +
      MUSCLE_GROUPS.map(g =>
        `<span class="muscle-chip ${g === filterMuscle ? 'active' : ''}" onclick="App.filterExercisePicker('${swapIndex !== null ? swapIndex : 'null'}', '${g}')">${g}</span>`
      ).join('');

    const exHtml = filtered.map(ex => {
      const click = this.pickerClick(swapIndex, ex.id);
      return `
        <div class="picker-ex-item">
          <div class="picker-ex-header" onclick="this.parentElement.classList.toggle('expanded')">
            <div class="picker-ex-info">
              <span class="picker-ex-name">${ex.name}</span>
              <span class="picker-ex-meta"><span class="picker-ex-meta-text">${ex.equipment} · ${ex.difficulty}</span><span class="ex-badge muscle picker-ex-badge">${ex.muscleGroup}</span></span>
            </div>
            <span class="picker-ex-toggle">▼</span>
          </div>
          <div class="picker-ex-body"><div class="picker-ex-anim">${ExerciseAnimation.render(ex)}</div>
            ${ex.technique ? `<div class="ex-card-section"><div class="ex-card-section-title">Техніка</div><div class="ex-card-section-text">${ex.technique}</div></div>` : ''}
            ${ex.synergists && ex.synergists.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Синергісти</div><div class="ex-card-section-text">${ex.synergists.join(', ')}</div></div>` : ''}
            ${ex.alternatives && ex.alternatives.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Альтернативи</div><div class="ex-card-section-text">${ex.alternatives.join(', ')}</div></div>` : ''}
            <button class="btn btn-primary btn-block mt-12" onclick="${click}">${(swapIndex !== null || this._pickerForArchiveEdit) ? 'Замінити' : 'Додати'}</button>
          </div>
        </div>
      `;
    }).join('');

    this.openModal(`
      <div class="modal-head"><div class="modal-title">${(swapIndex !== null || this._pickerForArchiveEdit) ? 'Замінити вправу' : 'Додати вправу'}</div><button type="button" class="icon-btn modal-close" onclick="App.closeModal()" title="Закрити">✕</button></div>
      <div class="search-box" style="margin-bottom:10px;">
        <input type="text" class="input" id="picker-search" placeholder="Пошук вправи..." oninput="App.searchExercisePicker('${swapIndex !== null ? swapIndex : 'null'}', this.value)">
      </div>
      <div class="muscle-filter" id="picker-filter"><span class="muscle-chip ${filterMuscle === '' ? 'active' : ''}" onclick="App.filterExercisePicker('${swapIndex !== null ? swapIndex : 'null'}', '')">Усі</span>${MUSCLE_GROUPS.map(g => `<span class="muscle-chip ${g === filterMuscle ? 'active' : ''}" onclick="App.filterExercisePicker('${swapIndex !== null ? swapIndex : 'null'}', '${g}')">${g}</span>`).join('')}</div>
      <div id="picker-list">${exHtml || '<div class="empty-state"><div class="empty-text">Немає вправ</div></div>'}</div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="App.closeModal()">Скасувати</button>
        <button class="btn btn-secondary" onclick="App.openAddCustomExerciseModal()">+ Своя вправа</button>
      </div>
    `);
  },

  searchExercisePicker(swapIndex, query) {
    query = query.toLowerCase().trim();
    const activeChip = document.querySelector('#picker-filter .muscle-chip.active');
    const currentMuscle = activeChip && activeChip.textContent !== 'Усі' ? activeChip.textContent : '';

    const allExercises = DB.getExercises();
    let filtered = currentMuscle ? allExercises.filter(e => e.muscleGroup === currentMuscle) : allExercises;
    if (query) {
      filtered = filtered.filter(e =>
        e.name.toLowerCase().includes(query) ||
        (e.technique && e.technique.toLowerCase().includes(query))
      );
    }

    const idx = swapIndex === 'null' ? null : parseInt(swapIndex);
    const list = document.getElementById('picker-list');
    list.innerHTML = filtered.map(ex => {
      const click = this.pickerClick(idx, ex.id);
      return `
        <div class="picker-ex-item">
          <div class="picker-ex-header" onclick="this.parentElement.classList.toggle('expanded')">
            <div class="picker-ex-info">
              <span class="picker-ex-name">${ex.name}</span>
              <span class="picker-ex-meta"><span class="picker-ex-meta-text">${ex.equipment} · ${ex.difficulty}</span><span class="ex-badge muscle picker-ex-badge">${ex.muscleGroup}</span></span>
            </div>
            <span class="picker-ex-toggle">▼</span>
          </div>
          <div class="picker-ex-body"><div class="picker-ex-anim">${ExerciseAnimation.render(ex)}</div>
            ${ex.technique ? `<div class="ex-card-section"><div class="ex-card-section-title">Техніка</div><div class="ex-card-section-text">${ex.technique}</div></div>` : ''}
            ${ex.synergists && ex.synergists.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Синергісти</div><div class="ex-card-section-text">${ex.synergists.join(', ')}</div></div>` : ''}
            ${ex.alternatives && ex.alternatives.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Альтернативи</div><div class="ex-card-section-text">${ex.alternatives.join(', ')}</div></div>` : ''}
            <button class="btn btn-primary btn-block mt-12" onclick="${click}">${(idx !== null || this._pickerForArchiveEdit) ? 'Замінити' : 'Додати'}</button>
          </div>
        </div>
      `;
    }).join('') || '<div class="empty-state"><div class="empty-text">Немає вправ</div></div>';
  },

  filterExercisePicker(swapIndex, muscle) {
    document.querySelectorAll('#picker-filter .muscle-chip').forEach(c => {
      const label = c.textContent.trim();
      c.classList.toggle('active', (muscle === '' && label === 'Усі') || label === muscle);
    });

    // Clear search
    const searchInput = document.getElementById('picker-search');
    if (searchInput) searchInput.value = '';

    const allExercises = DB.getExercises();
    const filtered = muscle ? allExercises.filter(e => e.muscleGroup === muscle) : allExercises;

    const idx = swapIndex === 'null' ? null : parseInt(swapIndex);
    const list = document.getElementById('picker-list');

    list.innerHTML = filtered.map(ex => {
      const click = this.pickerClick(idx, ex.id);
      return `
        <div class="picker-ex-item">
          <div class="picker-ex-header" onclick="this.parentElement.classList.toggle('expanded')">
            <div class="picker-ex-info">
              <span class="picker-ex-name">${ex.name}</span>
              <span class="picker-ex-meta"><span class="picker-ex-meta-text">${ex.equipment} · ${ex.difficulty}</span><span class="ex-badge muscle picker-ex-badge">${ex.muscleGroup}</span></span>
            </div>
            <span class="picker-ex-toggle">▼</span>
          </div>
          <div class="picker-ex-body"><div class="picker-ex-anim">${ExerciseAnimation.render(ex)}</div>
            ${ex.technique ? `<div class="ex-card-section"><div class="ex-card-section-title">Техніка</div><div class="ex-card-section-text">${ex.technique}</div></div>` : ''}
            ${ex.synergists && ex.synergists.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Синергісти</div><div class="ex-card-section-text">${ex.synergists.join(', ')}</div></div>` : ''}
            ${ex.alternatives && ex.alternatives.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Альтернативи</div><div class="ex-card-section-text">${ex.alternatives.join(', ')}</div></div>` : ''}
            <button class="btn btn-primary btn-block mt-12" onclick="${click}">${(idx !== null || this._pickerForArchiveEdit) ? 'Замінити' : 'Додати'}</button>
          </div>
        </div>
      `;
    }).join('') || '<div class="empty-state"><div class="empty-text">Немає вправ</div></div>';
  },

  swapExerciseConfirm(exIndex, exerciseId) {
    const allExercises = DB.getExercises();
    const ex = allExercises.find(e => e.id === exerciseId);
    if (!ex) return;
    const oldEx = this.currentWorkout && this.currentWorkout.exercises[exIndex];
    if (!oldEx) return;

    const oldSets = Array.isArray(oldEx.sets) ? oldEx.sets : [];
    const hasData = oldSets.some(s => this.isSetDone(s) || s._edited || s.weight || s.reps || s.rir);
    if (hasData && !confirm(`Замінити «${oldEx.name}» на «${ex.name}»?\nВведені підходи буде очищено (їхня кількість і тип збережуться).`)) return;

    // Keep the set structure (count + warmup flags), never the results:
    // another exercise's numbers must not enter this exercise's history.
    const count = Math.max(1, oldSets.length);
    const sets = Array.from({ length: count }, (_, i) => ({
      weight: '',
      reps: '',
      rir: '',
      note: '',
      done: false,
      warmup: oldSets[i] ? oldSets[i].warmup === true : false,
    }));

    this.currentWorkout.exercises[exIndex] = {
      ...oldEx,
      exerciseId: ex.id,
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      sets,
      completed: false,
      note: '',
    };
    this.currentWorkout.touched = true;
    this.renderTrainExercises();
    this.closeModal();
  },

  startRest(seconds, exId) {
    const settings = DB.getSettings();
    if (!settings.timerEnabled) return;

    const el = document.getElementById(`rest-${exId}`);

    TimerModule.start(seconds,
      (remaining, total) => {
        document.getElementById('timer-bar').classList.add('visible');
        document.getElementById('timer-display').textContent = TimerModule.format(remaining);
        this.updateTimerRing(remaining, total);
      },
      () => {
        document.getElementById('timer-bar').classList.remove('visible');
      }
    );
  },

  updateTimerRing(remaining, total) {
    const ring = document.getElementById('timer-progress-ring');
    if (!ring || !total) return;
    const circumference = 2 * Math.PI * 17; // r=17
    const ratio = Math.max(0, Math.min(1, remaining / total));
    ring.style.strokeDasharray = circumference;
    ring.style.strokeDashoffset = circumference * (1 - ratio);
  },

  adjustRestTimer(delta) {
    TimerModule.adjust(delta);
  },

  // Live elapsed clock: starts at the first entered set, survives reload
  // because startedAt is persisted with the draft.
  stampWorkoutStart() {
    if (!this.currentWorkout || this.currentWorkout.startedAt) return;
    this.currentWorkout.startedAt = new Date().toISOString();
    this.startWorkoutClock();
  },

  startWorkoutClock() {
    this.stopWorkoutClock();
    const tick = () => {
      const el = document.getElementById('workout-elapsed');
      if (!el) return;
      const startedAt = this.currentWorkout && this.currentWorkout.startedAt;
      if (!startedAt) {
        el.classList.add('hidden');
        return;
      }
      const sec = Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000));
      el.textContent = formatDuration(sec);
      el.classList.remove('hidden');
    };
    tick();
    this._workoutClockId = setInterval(tick, 1000);
  },

  stopWorkoutClock() {
    if (this._workoutClockId) {
      clearInterval(this._workoutClockId);
      this._workoutClockId = null;
    }
    const el = document.getElementById('workout-elapsed');
    if (el) el.classList.add('hidden');
  },

  updateProgress() {
    if (!this.currentWorkout) return;
    const list = Array.isArray(this.currentWorkout.exercises) ? this.currentWorkout.exercises : [];
    const total = list.length;
    let done = 0;
    list.forEach(ex => {
      if (!ex) return;
      const workSets = Array.isArray(ex.sets) ? ex.sets.filter(s => s && !s.warmup) : [];
      const doneWork = workSets.filter(s => this.isSetDone(s)).length;
      if (ex.completed || doneWork > 0) done++;
      const bar = document.getElementById(`ex-prog-${ex.id}`);
      if (bar) {
        const exPct = workSets.length > 0 ? Math.round((doneWork / workSets.length) * 100) : (ex.completed ? 100 : 0);
        bar.style.width = exPct + '%';
      }
    });
    const pct = total > 0 ? (done / total) * 100 : 0;
    document.getElementById('progress-fill').style.width = pct + '%';
    document.getElementById('progress-text').textContent = `${done} з ${total}`;
  },

  // Key for the per-split-day draft of an unfinished workout.
  draftKey(splitId, splitDay) {
    return `${splitId || ''}::${splitDay || ''}`;
  },

  cleanupStaleDrafts() {
    const drafts = DB.getDrafts();
    let changed = false;
    Object.keys(drafts).forEach(key => {
      if (!drafts[key] || drafts[key].touched !== true) {
        delete drafts[key];
        changed = true;
      }
    });
    if (changed) DB.saveDrafts(drafts);
  },

  setSaveIndicator(state, text) {
    const el = document.getElementById('save-indicator');
    if (!el) return;
    el.className = 'save-indicator' + (state ? ' is-' + state : ' hidden');
    el.textContent = text || '';
  },

  markSaving() {
    if (this._saveError) return;
    clearTimeout(this._saveSavedTimer);
    this.setSaveIndicator('saving', 'Збереження…');
    clearTimeout(this._saveSavingTimer);
    this._saveSavingTimer = setTimeout(() => {
      if (!this._saveError) this.setSaveIndicator(null, '');
    }, 250);
  },

  markSaved() {
    this._saveError = false;
    this._lastSaveErrorToastAt = 0;
    clearTimeout(this._saveSavingTimer);
    this.setSaveIndicator('saved', '✓ Збережено');
    clearTimeout(this._saveSavedTimer);
    this._saveSavedTimer = setTimeout(() => this.setSaveIndicator(null, ''), 2000);
  },

  onStorageError(key, err) {
    console.error('Storage save failed:', key, err);
    this._saveError = true;
    clearTimeout(this._saveSavingTimer);
    clearTimeout(this._saveSavedTimer);
    this.setSaveIndicator('error', 'Помилка збереження');
    const now = Date.now();
    if (!this._lastSaveErrorToastAt || now - this._lastSaveErrorToastAt > 30000) {
      this._lastSaveErrorToastAt = now;
      this.showToast('Помилка збереження! Зробіть резервну копію в Налаштуваннях (Експорт JSON).');
    }
  },

  autosaveWorkout() {
    if (!this.currentWorkout) return true;
    if (this.currentWorkout.touched !== true) return true;
    this.markSaving();
    let ok = true;
    try {
      // "Last active workout" — restored on the next app load.
      localStorage.setItem('gym_current_workout', JSON.stringify(this.currentWorkout));
    } catch (e) {
      console.error('Autosave failed:', e);
      ok = false;
    }
    // Per-day draft — restored when the user switches back to this day.
    if (this.currentWorkout.splitId && this.currentWorkout.splitDay) {
      if (!DB.saveDraft(this.draftKey(this.currentWorkout.splitId, this.currentWorkout.splitDay), this.currentWorkout)) {
        ok = false;
      }
    }
    if (ok) this.markSaved();
    else this.onStorageError('gym_current_workout', null);
    return ok;
  },

  // Mark the workout as edited by the user and persist it right away.
  saveUserEdit() {
    if (this.currentWorkout) this.currentWorkout.touched = true;
    this.autosaveWorkout();
  },

  showToast(text) {
    const existing = document.getElementById('app-toast');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'app-toast';
    el.className = 'app-toast';
    el.textContent = text;
    document.body.appendChild(el);

    requestAnimationFrame(() => el.classList.add('visible'));
    setTimeout(() => {
      el.classList.remove('visible');
      setTimeout(() => el.remove(), 300);
    }, 4000);
  },

  notifyWorkoutRestored(workout) {
    this.showToast(workout && workout.splitDay
      ? `Тренування відновлено · ${workout.splitDay}`
      : 'Тренування відновлено');
  },

  finishWorkout() {
    if (!this.currentWorkout || this.currentWorkout.exercises.length === 0) {
      alert('Додай хоча б одну вправу!');
      return;
    }

    // Archive only performed sets: checked done, or entered in this session.
    // Untouched prefilled sets are plans copied from history, not results.
    const hasPerformed = this.currentWorkout.exercises.some(ex =>
      (ex.sets || []).some(s => this.isSetDone(s) || (s._edited && (s.weight || s.reps)))
    );
    if (!hasPerformed) {
      alert('Заповни хоча б один підхід!');
      return;
    }

    this.currentWorkout.exercises.forEach(ex => {
      const kept = (ex.sets || []).filter(s =>
        this.isSetDone(s) || (s._edited && (s.weight || s.reps))
      );
      ex.sets = kept.map(s => {
        const { _edited, ...rest } = s;
        rest.done = true;
        return rest;
      });
    });
    this.currentWorkout.exercises = this.currentWorkout.exercises.filter(ex => ex.sets.length > 0);

    const finishedKey = this.draftKey(this.currentWorkout.splitId, this.currentWorkout.splitDay);

    delete this.currentWorkout.touched;
    this.currentWorkout.finishedAt = new Date().toISOString();
    this.stopWorkoutClock();

    // Draft and active workout are cleared only after a confirmed write.
    // On failure everything stays intact so the user can retry.
    const savedWorkout = DB.addWorkout(this.currentWorkout);
    if (!savedWorkout) {
      alert('Не вдалося зберегти тренування. Звільніть місце або зробіть резервну копію в Налаштуваннях і спробуйте ще раз.');
      if (this.currentWorkout.startedAt) this.startWorkoutClock();
      return;
    }
    localStorage.removeItem('gym_current_workout');
    DB.removeDraft(finishedKey);

    const newRecords = this.checkPRs();
    const summary = this.buildWorkoutSummary(this.currentWorkout, newRecords);

    // Reset workout UI
    this.currentWorkout = null;
    this.currentDayIndex = null;
    this.currentSplit = null;
    this.selectedSplitId = null;
    document.getElementById('workout-split-select').value = '';
    this.renderSplitDropdown();
    this.renderSplitDays();
    this.renderTrainExercises();

    this.showWorkoutSummary(summary);
  },

  // Best finished set per exercise vs the previous best 1RM.
  // Only beats against an existing history count as records.
  checkPRs() {
    if (!this.currentWorkout) return [];
    const history = DB.getWorkouts().slice(0, -1); // just-finished workout is last
    const records = [];

    this.currentWorkout.exercises.forEach(ex => {
      let prevMax = 0;
      let hasHistory = false;
      history.forEach(w => {
        if (!w.exercises) return;
        const prevEx = w.exercises.find(e => e.name === ex.name);
        if (!prevEx || !prevEx.sets) return;
        prevEx.sets.forEach(s => {
          if (s.warmup || !s.weight || !s.reps || !this.isSetDone(s)) return;
          const rm = calc1RM(parseFloat(s.weight), parseInt(s.reps, 10));
          hasHistory = true;
          if (rm > prevMax) prevMax = rm;
        });
      });
      if (!hasHistory || prevMax <= 0) return;

      let best = null;
      ex.sets.forEach(set => {
        if (set.warmup || !set.weight || !set.reps || !this.isSetDone(set)) return;
        const rm = calc1RM(parseFloat(set.weight), parseInt(set.reps, 10));
        if (!best || rm > best.rm) best = { weight: set.weight, reps: set.reps, rm };
      });
      if (best && best.rm > prevMax) {
        records.push({ name: ex.name, weight: best.weight, reps: best.reps, rm: best.rm, prevMax });
      }
    });

    return records;
  },

  buildWorkoutSummary(workout, records) {
    const statsOf = (w) => {
      let volume = 0, repsTotal = 0;
      (w.exercises || []).forEach(ex => (ex.sets || []).forEach(s => {
        if (s.warmup || !DB.isPerformedSet(s)) return;
        const weight = parseFloat(s.weight), reps = parseInt(s.reps, 10);
        if (Number.isFinite(reps) && reps > 0) repsTotal += reps;
        if (Number.isFinite(weight) && Number.isFinite(reps) && weight > 0 && reps > 0) volume += weight * reps;
      }));
      return { volume, reps: repsTotal };
    };

    let workingSets = 0, totalReps = 0;
    const muscles = new Map();
    (workout.exercises || []).forEach(ex => {
      (ex.sets || []).forEach(s => {
        if (s.warmup || !DB.isPerformedSet(s)) return;
        workingSets++;
        const reps = parseInt(s.reps, 10);
        if (Number.isFinite(reps) && reps > 0) totalReps += reps;
        const group = ex.muscleGroup || 'Інше';
        muscles.set(group, (muscles.get(group) || 0) + 1);
      });
    });

    const durationSec = (workout.startedAt && workout.finishedAt)
      ? Math.max(0, Math.floor((new Date(workout.finishedAt) - new Date(workout.startedAt)) / 1000))
      : null;

    // Progress vs the previous workout of the same split day as a single
    // percentage from weight x reps x sets (tonnage), falling back to
    // total reps for bodyweight-only sessions.
    const curStats = statsOf(workout);
    let prevStats = null;
    const history = DB.getWorkouts().slice(0, -1);
    for (let i = history.length - 1; i >= 0; i--) {
      const w = history[i];
      if (w.splitId === workout.splitId && w.splitDay === workout.splitDay) {
        prevStats = statsOf(w);
        break;
      }
    }
    let progressPct = null;
    let progressBasis = null;
    if (curStats.volume > 0 && prevStats && prevStats.volume > 0) {
      progressPct = Math.round((curStats.volume - prevStats.volume) / prevStats.volume * 100);
      progressBasis = 'volume';
    } else if (curStats.reps > 0 && prevStats && prevStats.reps > 0) {
      progressPct = Math.round((curStats.reps - prevStats.reps) / prevStats.reps * 100);
      progressBasis = 'reps';
    }

    return {
      durationSec,
      workingSets,
      exercisesCount: (workout.exercises || []).length,
      progressPct,
      progressBasis,
      hasPrev: prevStats !== null,
      muscles: [...muscles.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      records: records || [],
    };
  },

  showWorkoutSummary(summary) {
    const fmtDur = s => {
      const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
      const p = n => String(n).padStart(2, '0');
      return h > 0 ? `${h}:${p(m)}:${p(sec)}` : `${m}:${p(sec)}`;
    };
    const unit = DB.weightUnitLabel();
    const pct = summary.progressPct;
    const pctClass = pct === null ? ' flat' : (pct > 0 ? ' up' : (pct < 0 ? ' down' : ' flat'));
    const pctText = pct === null ? '—' : (pct > 0 ? `+${pct}%` : `${pct}%`);
    const pctSub = pct === null
      ? (summary.hasPrev ? 'немає з чим порівняти' : 'перше тренування цього дня')
      : 'до минулого тренування';

    const maxMuscle = summary.muscles.length ? summary.muscles[0].count : 0;
    const musclesHtml = summary.muscles.map(m => `
      <div class="ws-muscle-row">
        <span class="ws-muscle-name">${m.name}</span>
        <div class="ws-muscle-bar"><div class="ws-muscle-fill" data-w="${maxMuscle ? Math.round(m.count / maxMuscle * 100) : 0}"></div></div>
        <span class="ws-muscle-count">${m.count}</span>
      </div>`).join('');

    const recordsHtml = summary.records.length ? `
      <div class="ws-section-title">★ Нові рекорди</div>
      <div class="pr-celebration-list">${summary.records.map(r => `
        <div class="pr-celebration-item">
          <div class="pr-celebration-name">${r.name}</div>
          <div class="pr-celebration-val">${this.fmtW(r.weight)} ${unit} × ${r.reps}</div>
          <div class="pr-celebration-sub">1RM ${this.fmtW(r.rm)} ${unit} · було ${this.fmtW(r.prevMax)} ${unit}</div>
        </div>`).join('')}
      </div>` : '';

    this.openModal(`
      <div class="ws-hero">
        <div class="ws-title">Тренування завершено</div>
        <div class="ws-duration" id="ws-duration">${summary.durationSec !== null ? fmtDur(summary.durationSec) : '—'}</div>
        <div class="ws-duration-label">тривалість</div>
      </div>
      <div class="ws-tiles">
        <div class="ws-tile"><div class="ws-tile-value" id="ws-sets">0</div><div class="ws-tile-label">Робочих підходів</div></div>
        <div class="ws-tile"><div class="ws-tile-value" id="ws-exercises">0</div><div class="ws-tile-label">Вправ виконано</div></div>
        <div class="ws-tile"><div class="ws-tile-value${pctClass}" id="ws-progress">${pctText}</div><div class="ws-tile-label">Прогрес</div><div class="ws-tile-sub${pctClass}">${pctSub}</div></div>
        <div class="ws-tile"><div class="ws-tile-value" id="ws-muscles-count">0</div><div class="ws-tile-label">Груп м'язів</div></div>
      </div>
      ${recordsHtml}
      ${summary.muscles.length ? `<div class="ws-section-title">Задіяні м'язи</div><div class="ws-muscles">${musclesHtml}</div>` : ''}
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="App.closeModal()">Чудово</button>
      </div>
    `);

    // Count-up animation for the headline numbers + muscle bar fills.
    const animate = (id, to, format) => {
      const el = document.getElementById(id);
      if (!el) return;
      const start = performance.now(), dur = 700;
      const step = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = format(to * eased);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (summary.durationSec !== null) {
      animate('ws-duration', summary.durationSec, v => fmtDur(Math.round(v)));
    }
    animate('ws-sets', summary.workingSets, v => String(Math.round(v)));
    animate('ws-exercises', summary.exercisesCount, v => String(Math.round(v)));
    animate('ws-muscles-count', summary.muscles.length, v => String(Math.round(v)));
    if (summary.progressPct !== null) {
      animate('ws-progress', summary.progressPct, v => {
        const r = Math.round(v);
        return (r > 0 ? '+' : '') + r + '%';
      });
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.querySelectorAll('.ws-muscle-fill').forEach(el => {
          el.style.width = el.dataset.w + '%';
        });
      });
    });
  },

  // === TIMER ===
  bindTimer() {
    document.getElementById('timer-pause').addEventListener('click', () => {
      if (TimerModule.isPaused) {
        TimerModule.resume();
        document.getElementById('timer-pause').textContent = '⏸';
      } else {
        TimerModule.pause();
        document.getElementById('timer-pause').textContent = '▶';
      }
    });

    document.getElementById('timer-stop').addEventListener('click', () => {
      TimerModule.stop();
      document.getElementById('timer-bar').classList.remove('visible');
    });
  },

  // === SPLITS PAGE ===
  bindSplitsTab() {
    document.getElementById('btn-create-split').addEventListener('click', () => {
      this.openSplitEditor();
    });
  },

  renderSplitsPage() {
    const container = document.getElementById('splits-list');
    const splits = DB.getSplits();

    if (splits.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">▦</div>
          <div class="empty-title">Немає сплітів</div>
          <div class="empty-text">Створи свій перший спліт, щоб вправи автоматично підтягувались на тренуваннях.</div>
        </div>
      `;
      return;
    }

    container.innerHTML = splits.map(split => {
      const daysHtml = split.days.map(d => `<span class="split-day-chip">${[d.name, d.label].filter(Boolean).join(' · ')}</span>`).join('');
      const exCount = split.days.reduce((acc, d) => acc + (d.exerciseIds ? d.exerciseIds.length : 0), 0);
      const exWord = this.pluralize(exCount, 'вправа', 'вправи', 'вправ');
      return `
        <div class="split-card" data-ex-id="${split.id}">
          <div class="split-card-header">
            <span class="drag-handle" title="Утримуйте, щоб перемістити">⠿</span>
            <div class="split-card-title">${split.name}</div>
            <button class="btn btn-sm btn-outline" onclick="App.startSplit('${split.id}')">Почати</button>
          </div>
          <div class="split-card-meta-row">
            <div class="split-card-days">${daysHtml}</div>
            <div class="split-card-exercises">${exCount} ${exWord}</div>
            <div class="split-card-actions">
              <button class="btn btn-sm btn-ghost" onclick="App.duplicateSplit('${split.id}')" title="Дублювати">⧉</button>
              <button class="icon-btn" onclick="App.openSplitEditor('${split.id}')">✎</button>
              <button class="icon-btn danger" onclick="App.deleteSplit('${split.id}')">✕</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
    this.bindSplitsPageDrag();
  },

  pluralize(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  },

  startSplit(splitId) {
    const split = DB.getSplitById(splitId);
    if (!split) return;
    this.selectedSplitId = splitId;
    this.currentSplit = split;
    document.getElementById('workout-split-select').value = splitId;
    this.renderSplitDropdown();
    this.renderSplitDays();
    if (split.days.length > 0) this.selectDay(0);
    this.switchPage('train');
  },

  duplicateSplit(splitId) {
    const split = DB.getSplitById(splitId);
    if (!split) return;
    const copy = JSON.parse(JSON.stringify(split));
    copy.id = uid();
    copy.name = split.name + ' (копія)';
    const splits = DB.getSplits();
    splits.push(copy);
    DB.saveSplits(splits);
    this.renderSplitsPage();
    this.renderSplitSelect();
  },

  // Drag-reorder splits by their ⠿ handle (same engine as workout exercises).
  bindSplitsPageDrag() {
    const list = document.getElementById('splits-list');
    if (!list) return;
    this.enableDragList(list, {
      itemSelector: '.split-card',
      handleSelector: '.drag-handle',
      longPressSelector: '.split-card-header',
      longPressDelay: 280,
      onDrop: (ids) => this.reorderSplits(ids),
    });
  },

  reorderSplits(ids) {
    const splits = DB.getSplits();
    const byId = new Map();
    splits.forEach(s => byId.set(String(s.id), s));
    const ordered = [];
    ids.forEach(id => {
      const s = byId.get(String(id));
      if (s) { ordered.push(s); byId.delete(String(id)); }
    });
    // Keep any split that somehow wasn't represented in the DOM.
    byId.forEach(s => ordered.push(s));
    if (ordered.length !== splits.length) return;
    DB.saveSplits(ordered);
    this.renderSplitsPage();
    this.renderSplitSelect();
  },

  openSplitEditor(splitId = null) {
    let split;
    if (splitId && this.editingSplit && this.editingSplit.id === splitId) {
      // Reuse the in-memory split being edited (e.g. when adding exercises to a new unsaved split)
      split = this.editingSplit;
    } else if (splitId) {
      split = DB.getSplitById(splitId);
    } else {
      split = {
        id: uid(),
        name: 'Новий спліт',
        days: [
          { name: 'Пн', exerciseIds: [], muscles: [], label: '' },
        ],
      };
    }

    this.editingSplit = JSON.parse(JSON.stringify(split));

    // Track muscle selections per day in editingSplit.days[idx].muscles (array)
    this.editingSplit.days.forEach(d => {
      d.muscles = this.normalizeMuscles(
        (Array.isArray(d.muscles) && d.muscles.length > 0)
          ? d.muscles
          : this.parseMusclesFromLabel(d.label || '')
      );

      // If still empty, infer from existing exercise IDs (helps legacy/broken data).
      if ((!d.muscles || d.muscles.length === 0) && Array.isArray(d.exerciseIds) && d.exerciseIds.length > 0) {
        const all = DB.getExercises();
        const inferred = [];
        d.exerciseIds.forEach(id => {
          const ex = all.find(e => e.id === id);
          if (ex && ex.muscleGroup && !inferred.includes(ex.muscleGroup)) inferred.push(ex.muscleGroup);
        });
        if (inferred.length > 0) {
          d.muscles = inferred;
          d.label = d.label || inferred.join(' + ');
        }
      }

      // Keep the user's manual exercise selection exactly as saved.
      this.syncExercisesForDay(d);
    });

    const renderDays = () => this.editingSplit.days.map((d, idx) => {
      const exercises = d.exerciseIds.map(id => {
        const ex = DB.getExercises().find(e => e.id === id);
        return ex ? `<div class="split-editor-ex-row" data-ex-id="${id}">
          <span class="drag-handle" title="Утримуйте, щоб перемістити">⠿</span>
          <span class="split-editor-ex-name">${ex.name}</span>
          <button class="icon-btn danger" style="width:26px; height:26px;" onclick="App.removeExerciseFromSplitDay(${idx}, '${id}')">✕</button>
        </div>` : '';
      }).join('');

      const muscleChips = MUSCLE_GROUPS.map(g => {
        const active = d.muscles.includes(g);
        return `<span class="muscle-chip ${active ? 'active' : ''}" onclick="App.toggleMuscleChip(${idx}, '${g}')">${g}</span>`;
      }).join('');

      return `
        <div class="card" style="margin-bottom:10px;">
          <div class="form-row" style="margin-bottom:8px;">
            <div class="form-col" style="flex:0 0 70px;">
              <label>День</label>
              <input type="text" class="input" value="${d.name}" data-day-name-idx="${idx}" oninput="App.editingSplit.days[${idx}].name = this.value" style="text-align:center;">
            </div>
            <div class="form-col">
              <label>Вправи${(d.exerciseIds || []).length ? ' · ' + d.exerciseIds.length : ''}</label>
              <button class="btn btn-outline btn-block" onclick="App.openAddExerciseToSplit(${idx})" style="font-size:0.8rem;">+ Додати</button>
            </div>
            <div class="form-col" style="flex:0; display:flex; align-items:flex-end;">
              <button class="icon-btn danger" onclick="App.removeSplitDay(${idx})">✕</button>
            </div>
          </div>
          <div class="form-col" style="margin-bottom:8px;">
            <label>Групи м'язів (фільтр)</label>
            <div class="muscle-filter">${muscleChips}</div>
          </div>
          <div class="split-editor-ex-list" data-day-idx="${idx}">${exercises || '<div style="font-size:0.8rem; color:var(--text-tertiary); padding:6px 0;">Немає вправ</div>'}</div>
        </div>
      `;
    }).join('');

    this.openModal(`
      <div class="modal-title">${splitId ? 'Редагувати спліт' : 'Новий спліт'}</div>
      <div class="drag-hint">Утримуйте ⠿ біля вправи, щоб змінити порядок</div>
      <div class="drag-hint">Групи м'язів лише фільтрують список — вправи додаються вручну</div>
      <div class="form-col mb-16">
        <label>Назва спліту</label>
        <input type="text" class="input" id="split-edit-name" value="${split.name}" oninput="App.editingSplit.name = this.value">
      </div>
      <div id="split-days-editor">${renderDays()}</div>
      <button class="btn btn-outline btn-block mb-16" onclick="App.addSplitDay()">+ Додати день</button>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="App.closeModal()">Скасувати</button>
        <button class="btn btn-primary" onclick="App.saveSplit()">Зберегти</button>
      </div>
    `);
    this.bindSplitEditorDrag();
  },

  addSplitDay() {
    this.editingSplit.days.push({ name: `Д${this.editingSplit.days.length + 1}`, exerciseIds: [], muscles: [], label: '' });
    this.refreshSplitEditorDays();
  },

  removeSplitDay(idx) {
    this.editingSplit.days.splice(idx, 1);
    this.refreshSplitEditorDays();
  },

  removeExerciseFromSplitDay(dayIdx, exId) {
    this.editingSplit.days[dayIdx].exerciseIds = this.editingSplit.days[dayIdx].exerciseIds.filter(id => id !== exId);
    this.refreshSplitEditorDays();
  },

  openAddExerciseToSplit(dayIdx) {
    // Keep whatever the user typed in the split/day name fields before the
    // modal content is replaced by the exercise picker.
    this.syncEditingSplitForm();

    const day = this.editingSplit.days[dayIdx];
    const muscles = this.normalizeMuscles(
      (day.muscles && day.muscles.length > 0)
        ? day.muscles
        : this.parseMusclesFromLabel(day.label || '')
    );

    this._splitPickerDayIdx = dayIdx;
    // Default the picker to the groups chosen for this day. '__day__' means
    // "all groups selected for the day", '' means every exercise.
    this._splitPickerMuscle = muscles.length > 0 ? '__day__' : '';

    const dayChip = muscles.length > 0
      ? `<span class="muscle-chip ${this._splitPickerMuscle === '__day__' ? 'active' : ''}" onclick="App.filterSplitExercisePicker('__day__')">Обрані</span>`
      : '';
    const chips = dayChip +
      `<span class="muscle-chip ${this._splitPickerMuscle === '' ? 'active' : ''}" onclick="App.filterSplitExercisePicker('')">Усі</span>` +
      MUSCLE_GROUPS.map(g =>
        `<span class="muscle-chip ${g === this._splitPickerMuscle ? 'active' : ''}" onclick="App.filterSplitExercisePicker('${g}')">${g}</span>`
      ).join('');

    this.openModal(`
      <div class="modal-title" style="display:flex; justify-content:space-between; align-items:center;">
        <span>Обрати вправи</span>
        <button class="icon-btn" onclick="App.openSplitEditor('${this.editingSplit.id}')" title="Закрити">✕</button>
      </div>
      <div class="split-picker-hint">Натискайте вправу, щоб додати або прибрати її. <span id="split-pick-count"></span></div>
      <div class="search-box mb-12">
        <input type="text" class="input" id="split-ex-search" placeholder="Пошук..." oninput="App.renderSplitExerciseSearch(${dayIdx})">
      </div>
      <div class="muscle-filter" id="split-picker-filter">${chips}</div>
      <div id="split-ex-list" class="split-ex-list"></div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-block" onclick="App.openSplitEditor('${this.editingSplit.id}')">Готово</button>
      </div>
    `);
    this.renderSplitExerciseSearch(dayIdx);
  },

  filterSplitExercisePicker(muscle) {
    this._splitPickerMuscle = muscle || '';
    document.querySelectorAll('#split-picker-filter .muscle-chip').forEach(chip => {
      const label = chip.textContent.trim();
      let active = false;
      if (this._splitPickerMuscle === '') active = label === 'Усі';
      else if (this._splitPickerMuscle === '__day__') active = label === 'Обрані';
      else active = label === this._splitPickerMuscle;
      chip.classList.toggle('active', active);
    });
    this.renderSplitExerciseSearch(this._splitPickerDayIdx);
  },

  renderSplitExerciseSearch(dayIdx) {
    const day = this.editingSplit && this.editingSplit.days ? this.editingSplit.days[dayIdx] : null;
    if (!day) return;
    const query = (document.getElementById('split-ex-search')?.value || '').toLowerCase().trim();
    const muscle = this._splitPickerMuscle || '';
    const dayMuscles = this.normalizeMuscles(day.muscles || []);

    let pool = DB.getExercises();
    if (muscle === '__day__') {
      // Show exercises from every group selected for this day.
      if (dayMuscles.length > 0) pool = pool.filter(e => dayMuscles.includes(e.muscleGroup));
    } else if (muscle) {
      pool = pool.filter(e => e.muscleGroup === muscle);
    }
    if (query) pool = pool.filter(e => e.name.toLowerCase().includes(query));

    const list = document.getElementById('split-ex-list');
    if (!list) return;
    const scroll = list.scrollTop;
    list.innerHTML = this.renderSplitExerciseList(dayIdx, pool);
    list.scrollTop = scroll;

    const count = document.getElementById('split-pick-count');
    if (count) {
      const n = (day.exerciseIds || []).length;
      count.textContent = n > 0 ? `Обрано: ${n}` : 'Ще нічого не обрано';
    }
  },

  renderSplitExerciseList(dayIdx, exercises) {
    if (exercises.length === 0) {
      return '<div style="padding:16px; text-align:center; color:var(--text-tertiary);">Немає вправ</div>';
    }

    // Sort exercises by muscle group order, then by name
    const sorted = [...exercises].sort((a, b) => {
      const idxA = MUSCLE_GROUPS.indexOf(a.muscleGroup);
      const idxB = MUSCLE_GROUPS.indexOf(b.muscleGroup);
      if (idxA !== idxB) return idxA - idxB;
      return a.name.localeCompare(b.name);
    });

    let currentGroup = null;
    let html = '';
    const day = this.editingSplit.days[dayIdx];
    const chosenIds = new Set((day && day.exerciseIds) || []);
    sorted.forEach(ex => {
      if (ex.muscleGroup !== currentGroup) {
        currentGroup = ex.muscleGroup;
        html += `<div class="exercise-group-header">${currentGroup}</div>`;
      }
      const chosen = chosenIds.has(ex.id);
      html += `
        <div class="archive-item split-pick-item ${chosen ? 'chosen' : ''}" onclick="App.addExerciseToSplitDay(${dayIdx}, '${ex.id}')">
          <div class="archive-item-header">
            <span class="exercise-name-display">${ex.name}</span>
            <span class="ex-badge muscle muscle-${this.toKebab(currentGroup)}">${ex.muscleGroup}</span>
            <span class="split-pick-mark" aria-hidden="true">${chosen ? '✓' : '+'}</span>
          </div>
        </div>
      `;
    });
    return html;
  },

  toKebab(str) {
    if (!str) return '';
    return str.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  },

  // === DRAG & DROP REORDER (press and hold) ===
  // Generic long-press sorter used by the split editor and the workout screen.
  enableDragList(container, opts = {}) {
    if (!container) return;
    if (container.__dragDown) {
      container.removeEventListener('pointerdown', container.__dragDown);
      container.__dragDown = null;
    }

    const itemSel = opts.itemSelector;
    const handleSel = opts.handleSelector || null;
    const longPressSel = opts.longPressSelector || null;
    const delay = opts.longPressDelay != null ? opts.longPressDelay : 320;
    const onDrop = opts.onDrop || function () {};

    let st = null;

    const scrollParentOf = (el) => {
      let node = el.parentElement;
      while (node && node !== document.body) {
        const s = getComputedStyle(node);
        if (/(auto|scroll)/.test(s.overflowY) && node.scrollHeight > node.clientHeight + 2) return node;
        node = node.parentElement;
      }
      return null;
    };

    const finish = (fireDrop) => {
      if (!st) return;
      const item = st.item;
      const active = st.active;
      if (st.timer) clearTimeout(st.timer);
      if (st.ghost && st.ghost.parentNode) st.ghost.parentNode.removeChild(st.ghost);
      if (item) item.classList.remove('drag-source');
      document.body.classList.remove('dragging-active');
      window.removeEventListener('pointermove', onMove, { passive: false });
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      st = null;

      if (active && fireDrop) {
        const ids = Array.from(container.querySelectorAll(itemSel))
          .map(el => el.getAttribute('data-ex-id'))
          .filter(Boolean);
        // Swallow the click that would otherwise fire after releasing the drag.
        const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
        document.addEventListener('click', swallow, true);
        setTimeout(() => document.removeEventListener('click', swallow, true), 350);
        onDrop(ids);
      }
    };

    const activate = () => {
      if (!st || st.active) return;
      const item = st.item;
      st.active = true;
      st.timer = null;
      const rect = item.getBoundingClientRect();
      st.offsetY = st.startY - rect.top;

      const ghost = item.cloneNode(true);
      ghost.removeAttribute('id');
      ghost.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      ghost.classList.add('drag-ghost');
      ghost.style.position = 'fixed';
      ghost.style.left = rect.left + 'px';
      ghost.style.top = rect.top + 'px';
      ghost.style.width = rect.width + 'px';
      ghost.style.height = rect.height + 'px';
      ghost.style.margin = '0';
      ghost.style.pointerEvents = 'none';
      ghost.style.zIndex = '10000';
      document.body.appendChild(ghost);
      st.ghost = ghost;

      item.classList.add('drag-source');
      document.body.classList.add('dragging-active');
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }
    };

    const onMove = (e) => {
      if (!st) return;
      if (!st.active) {
        // Moved before the long-press fired: treat as a scroll, not a drag.
        if (Math.hypot(e.clientX - st.startX, e.clientY - st.startY) > 10) finish(false);
        return;
      }
      e.preventDefault();
      if (st.ghost) {
        st.ghost.style.top = Math.max(0, e.clientY - st.offsetY) + 'px';
      }

      // Auto-scroll the nearest scrollable container (modal or page).
      const scroller = st.scroller;
      const EDGE = 72;
      if (scroller) {
        const rr = scroller.getBoundingClientRect();
        if (e.clientY < rr.top + EDGE) scroller.scrollTop -= 14;
        else if (e.clientY > rr.bottom - EDGE) scroller.scrollTop += 14;
      } else {
        if (e.clientY < EDGE) window.scrollBy(0, -14);
        else if (e.clientY > window.innerHeight - EDGE) window.scrollBy(0, 14);
      }

      // Live reorder: insert before/after the row under the pointer.
      const siblings = Array.from(container.querySelectorAll(itemSel)).filter(el => el !== st.item);
      let target = null;
      let placeAfter = false;
      for (const el of siblings) {
        const r = el.getBoundingClientRect();
        if (e.clientY < r.top + r.height / 2) { target = el; placeAfter = false; break; }
        if (e.clientY < r.bottom) { target = el; placeAfter = true; break; }
      }
      if (target) {
        if (placeAfter) {
          const ref = target.nextElementSibling;
          if (ref !== st.item) container.insertBefore(st.item, ref);
        } else if (target !== st.item.nextElementSibling) {
          container.insertBefore(st.item, target);
        }
      } else if (siblings.length) {
        container.appendChild(st.item);
      }
    };

    const onUp = () => finish(true);

    const onDown = (e) => {
      if (e.button != null && e.button !== 0) return;
      const item = e.target.closest(itemSel);
      if (!item || !container.contains(item)) return;

      const handle = handleSel ? e.target.closest(handleSel) : null;
      if (!handle) {
        if (e.target.closest('button, input, select, textarea, a')) return;
        if (longPressSel && !e.target.closest(longPressSel)) return;
      }

      if (handle) e.preventDefault();
      st = {
        item,
        active: false,
        timer: null,
        startX: e.clientX,
        startY: e.clientY,
        scroller: scrollParentOf(item),
      };
      const wait = handle ? 60 : delay;
      st.timer = setTimeout(activate, wait);
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    };

    container.addEventListener('pointerdown', onDown);
    container.__dragDown = onDown;
  },

  bindSplitEditorDrag() {
    const lists = document.querySelectorAll('#split-days-editor .split-editor-ex-list');
    lists.forEach(list => {
      const dayIdx = parseInt(list.getAttribute('data-day-idx'), 10);
      this.enableDragList(list, {
        itemSelector: '.split-editor-ex-row',
        handleSelector: '.drag-handle',
        longPressSelector: '.split-editor-ex-row',
        longPressDelay: 280,
        onDrop: (ids) => {
          const day = this.editingSplit && this.editingSplit.days ? this.editingSplit.days[dayIdx] : null;
          if (!day) return;
          day.exerciseIds = ids;
          this.refreshSplitEditorDays();
        },
      });
    });
  },

  bindTrainExerciseDrag() {
    const list = document.getElementById('train-exercises');
    if (!list) return;
    this.enableDragList(list, {
      itemSelector: '.exercise-entry',
      handleSelector: '.drag-handle',
      longPressSelector: '.exercise-entry-header',
      longPressDelay: 280,
      onDrop: (ids) => this.reorderWorkoutExercises(ids),
    });
  },

  reorderWorkoutExercises(ids) {
    if (!this.currentWorkout || !Array.isArray(this.currentWorkout.exercises)) return;
    const byId = new Map();
    this.currentWorkout.exercises.forEach(ex => {
      if (ex && ex.id != null) byId.set(String(ex.id), ex);
    });
    const ordered = [];
    ids.forEach(id => {
      const ex = byId.get(String(id));
      if (ex) { ordered.push(ex); byId.delete(String(id)); }
    });
    // Keep any exercise that somehow wasn't represented in the DOM.
    byId.forEach(ex => ordered.push(ex));
    if (ordered.length !== this.currentWorkout.exercises.length) return;
    this.currentWorkout.exercises = ordered;
    this.saveUserEdit();
    this.renderTrainExercises();
  },

  addExerciseToSplitDay(dayIdx, exId) {
    const day = this.editingSplit && this.editingSplit.days ? this.editingSplit.days[dayIdx] : null;
    if (!day) return;
    const ex = DB.getExercises().find(e => e.id === exId);
    if (!ex) return;

    day.exerciseIds = Array.isArray(day.exerciseIds) ? day.exerciseIds : [];
    day.muscles = this.normalizeMuscles(
      (Array.isArray(day.muscles) && day.muscles.length > 0)
        ? day.muscles
        : this.parseMusclesFromLabel(day.label || '')
    );

    const at = day.exerciseIds.indexOf(exId);
    if (at >= 0) {
      // Tapping an already added exercise removes it again.
      day.exerciseIds.splice(at, 1);
    } else {
      day.exerciseIds.push(exId);
      // Remember the group so the day label and the picker filter stay useful.
      if (ex.muscleGroup && !day.muscles.includes(ex.muscleGroup)) day.muscles.push(ex.muscleGroup);
    }
    day.label = day.muscles.join(' + ');

    // Stay in the picker so several exercises can be chosen in a row.
    this.renderSplitExerciseSearch(dayIdx);
  },

  refreshSplitEditorDays() {
    const renderDays = () => this.editingSplit.days.map((d, idx) => {
      const exercises = d.exerciseIds.map(id => {
        const ex = DB.getExercises().find(e => e.id === id);
        return ex ? `<div class="split-editor-ex-row" data-ex-id="${id}">
          <span class="drag-handle" title="Утримуйте, щоб перемістити">⠿</span>
          <span class="split-editor-ex-name">${ex.name}</span>
          <button class="icon-btn danger" style="width:26px; height:26px;" onclick="App.removeExerciseFromSplitDay(${idx}, '${id}')">✕</button>
        </div>` : '';
      }).join('');

      const muscleChips = MUSCLE_GROUPS.map(g => {
        const active = d.muscles.includes(g);
        return `<span class="muscle-chip ${active ? 'active' : ''}" onclick="App.toggleMuscleChip(${idx}, '${g}')">${g}</span>`;
      }).join('');

      return `
        <div class="card" style="margin-bottom:10px;">
          <div class="form-row" style="margin-bottom:8px;">
            <div class="form-col" style="flex:0 0 70px;">
              <label>День</label>
              <input type="text" class="input" value="${d.name}" data-day-name-idx="${idx}" oninput="App.editingSplit.days[${idx}].name = this.value" style="text-align:center;">
            </div>
            <div class="form-col">
              <label>Вправи${(d.exerciseIds || []).length ? ' · ' + d.exerciseIds.length : ''}</label>
              <button class="btn btn-outline btn-block" onclick="App.openAddExerciseToSplit(${idx})" style="font-size:0.8rem;">+ Додати</button>
            </div>
            <div class="form-col" style="flex:0; display:flex; align-items:flex-end;">
              <button class="icon-btn danger" onclick="App.removeSplitDay(${idx})">✕</button>
            </div>
          </div>
          <div class="form-col" style="margin-bottom:8px;">
            <label>Групи м'язів (фільтр)</label>
            <div class="muscle-filter">${muscleChips}</div>
          </div>
          <div class="split-editor-ex-list" data-day-idx="${idx}">${exercises || '<div style="font-size:0.8rem; color:var(--text-tertiary); padding:6px 0;">Немає вправ</div>'}</div>
        </div>
      `;
    }).join('');

    document.getElementById('split-days-editor').innerHTML = renderDays();
    this.bindSplitEditorDrag();
  },

  toggleMuscleChip(dayIdx, muscle) {
    const day = this.editingSplit.days[dayIdx];
    if (!day) return;
    day.muscles = this.normalizeMuscles(
      (Array.isArray(day.muscles) && day.muscles.length > 0)
        ? day.muscles
        : this.parseMusclesFromLabel(day.label || '')
    );
    const i = day.muscles.indexOf(muscle);
    if (i >= 0) {
      day.muscles.splice(i, 1);
    } else {
      day.muscles.push(muscle);
    }
    // Chips only choose which groups the picker suggests. The exercise list stays
    // exactly as the user built it — nothing is added or removed automatically.
    day.label = day.muscles.join(' + ');
    this.refreshSplitEditorDays();
  },

  // Copy name fields from the editor DOM into editingSplit. The editor markup is
  // replaced when the exercise picker opens, so this must happen before that.
  syncEditingSplitForm() {
    if (!this.editingSplit) return;
    const nameEl = document.getElementById('split-edit-name');
    if (nameEl) this.editingSplit.name = nameEl.value;
    document.querySelectorAll('#split-days-editor [data-day-name-idx]').forEach(el => {
      const idx = parseInt(el.getAttribute('data-day-name-idx'), 10);
      if (this.editingSplit.days[idx]) this.editingSplit.days[idx].name = el.value;
    });
  },

  saveSplit() {
    this.syncEditingSplitForm();
    this.editingSplit.name = (this.editingSplit.name || '').trim() || 'Без назви';
    const splits = DB.getSplits();
    const idx = splits.findIndex(s => s.id === this.editingSplit.id);
    if (idx >= 0) {
      splits[idx] = this.editingSplit;
    } else {
      splits.push(this.editingSplit);
    }
    DB.saveSplits(splits);
    this.closeModal();
    this.renderSplitsPage();
    this.renderSplitSelect();

    // If the edited split is currently selected in the workout page, refresh it immediately
    if (this.selectedSplitId === this.editingSplit.id) {
      this.currentSplit = this.editingSplit;
      this.renderSplitDays();
      if (this.currentDayIndex !== null && this.currentSplit.days[this.currentDayIndex]) {
        this.selectDay(this.currentDayIndex);
      } else if (this.currentSplit.days.length > 0) {
        this.selectDay(0);
      }
    }
  },

  deleteSplit(id) {
    const split = DB.getSplitById(id);
    const name = split ? split.name : 'цей спліт';
    if (!confirm(`Видалити спліт «${name}»?\nЙого дні та налаштування вправ буде втрачено.`)) return;

    const splits = DB.getSplits().filter(s => s.id !== id);
    DB.saveSplits(splits);

    // Drop unfinished-workout drafts that belong to the deleted split.
    const drafts = DB.getDrafts();
    let draftsChanged = false;
    Object.keys(drafts).forEach(key => {
      if (key.indexOf(id + '::') === 0) { delete drafts[key]; draftsChanged = true; }
    });
    if (draftsChanged) DB.saveDrafts(drafts);

    // An active workout of the deleted split is no longer valid.
    if (this.currentWorkout && this.currentWorkout.splitId === id) {
      this.currentWorkout = null;
      this.currentDayIndex = null;
      localStorage.removeItem('gym_current_workout');
    }

    this.renderSplitsPage();
    this.renderSplitSelect();
    if (this.selectedSplitId === id) {
      this.selectedSplitId = null;
      this.currentSplit = null;
      if (splits.length === 0) {
        this.renderSplitDays();
        this.renderTrainNoSplits();
      } else {
        // Stay neutral: no split is auto-picked after a deletion either.
        const sel = document.getElementById('workout-split-select');
        if (sel) sel.value = '';
        this.renderSplitDropdown();
        this.renderSplitDays();
        this.renderTrainExercises();
      }
    }
  },

  // === PROGRESS TAB ===
  bindProgressTab() {
    document.getElementById('progress-exercise-select').addEventListener('change', (e) => {
      this.renderExerciseChart(e.target.value);
    });

    const progressTrigger = document.getElementById('progress-exercise-trigger');
    if (progressTrigger) {
      progressTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleProgressExerciseMenu();
      });
    }
    document.addEventListener('click', (e) => {
      const menu = document.getElementById('progress-exercise-menu');
      if (!menu || menu.classList.contains('hidden')) return;
      const wrap = menu.closest('.progress-select-wrap');
      if (wrap && !wrap.contains(e.target)) this.closeProgressExerciseMenu();
    });

    document.getElementById('btn-add-body-weight').addEventListener('click', () => {
      const weight = parseFloat(document.getElementById('body-weight-input').value);
      const date = document.getElementById('body-weight-date').value || todayISO();
      if (!weight) {
        alert('Введи вагу!');
        return;
      }
      DB.addBodyWeight({ date, weight: DB.toStorageWeight(weight) });
      document.getElementById('body-weight-input').value = '';
      this.renderBodyWeightChart();
    });
  },

  syncProgressExerciseLabel(value) {
    const label = document.getElementById('progress-exercise-label');
    if (!label) return;
    label.textContent = value || '— Оберіть вправу —';
    label.classList.toggle('placeholder', !value);
  },

  selectProgressExercise(name) {
    const select = document.getElementById('progress-exercise-select');
    if (select) select.value = name || '';
    this.syncProgressExerciseLabel(select ? select.value : '');
    document.querySelectorAll('#progress-exercise-menu .split-select-option[data-name]').forEach(o => {
      o.classList.toggle('selected', o.dataset.name === (select ? select.value : ''));
    });
    this.renderExerciseChart(select ? select.value : '');
  },

  toggleProgressExerciseMenu() {
    const menu = document.getElementById('progress-exercise-menu');
    const trigger = document.getElementById('progress-exercise-trigger');
    if (!menu || !trigger) return;
    if (menu.classList.contains('hidden')) {
      menu.classList.remove('hidden');
      trigger.classList.add('open');
    } else {
      this.closeProgressExerciseMenu();
    }
  },

  closeProgressExerciseMenu() {
    const menu = document.getElementById('progress-exercise-menu');
    const trigger = document.getElementById('progress-exercise-trigger');
    if (menu) menu.classList.add('hidden');
    if (trigger) trigger.classList.remove('open');
  },

  renderProgressTab() {
    const select = document.getElementById('progress-exercise-select');
    const all = DB.getExercises();

    // Build the picker from the full exercise database, grouped by muscle group,
    // so every exercise is reachable (not only the ones already performed).
    select.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = '— Оберіть вправу —';
    select.appendChild(placeholder);

    const groups = new Map();
    all.forEach(ex => {
      const g = ex.muscleGroup || 'Інше';
      if (!groups.has(g)) groups.set(g, new Set());
      groups.get(g).add(ex.name);
    });

    const groupOrder = [
      ...MUSCLE_GROUPS,
      ...[...groups.keys()].filter(g => !MUSCLE_GROUPS.includes(g)),
    ];

    groupOrder.forEach(g => {
      const names = groups.get(g);
      if (!names || names.size === 0) return;
      const og = document.createElement('optgroup');
      og.label = g;
      [...names].sort((a, b) => a.localeCompare(b, 'uk')).forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        og.appendChild(opt);
      });
      select.appendChild(og);
    });

    // Keep historical/custom exercise names that are not in the database.
    const known = new Set(all.map(e => e.name));
    const extras = new Set();
    DB.getWorkouts().forEach(w => {
      if (w.exercises) w.exercises.forEach(e => {
        if (e.name && !known.has(e.name)) extras.add(e.name);
      });
    });
    if (extras.size > 0) {
      const og = document.createElement('optgroup');
      og.label = 'Інші';
      [...extras].sort((a, b) => a.localeCompare(b, 'uk')).forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        og.appendChild(opt);
      });
      select.appendChild(og);
    }

    // Mirror the native select into the custom dropdown menu.
    const progressMenu = document.getElementById('progress-exercise-menu');
    if (progressMenu) {
      const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      let menuHtml = '';
      const appendGroup = (label, names) => {
        if (!names || !names.length) return;
        menuHtml += `<div class="split-select-group">${label}</div>` + names.map(name =>
          `<div class="split-select-option" data-name="${esc(name)}"><span>${name}</span></div>`
        ).join('');
      };
      groupOrder.forEach(g => {
        const names = groups.get(g);
        if (names) appendGroup(g, [...names].sort((a, b) => a.localeCompare(b, 'uk')));
      });
      if (extras.size > 0) appendGroup('Інші', [...extras].sort((a, b) => a.localeCompare(b, 'uk')));
      progressMenu.innerHTML = menuHtml || '<div class="split-select-option" style="color:var(--text-tertiary);cursor:default">Немає вправ</div>';
      progressMenu.querySelectorAll('.split-select-option[data-name]').forEach(opt => {
        opt.addEventListener('click', () => {
          this.selectProgressExercise(opt.dataset.name);
          this.closeProgressExerciseMenu();
        });
      });
    }
    this.syncProgressExerciseLabel(select.value);

    this.renderBodyWeightChart();
    this.renderAnalytics();
    document.getElementById('body-weight-date').value = todayISO();
  },

  // === ANALYTICS v2 STATE & HELPERS ===
  analyticsTab: 'overview',
  analyticsPeriod: 'month',
  analyticsOffset: 0,
  analyticsDetailName: null,
  analyticsMuscleFilter: null,
  analyticsDetailPeriod: '3m',
  analyticsDetailPointIdx: null,

  toggleAnalyticsMuscle(mg) {
    this.analyticsMuscleFilter = this.analyticsMuscleFilter === mg ? null : mg;
    this.renderAnalytics();
  },

  resetAnalyticsMuscle() {
    this.analyticsMuscleFilter = null;
    this.renderAnalytics();
  },

  setAnalyticsDetailPeriod(p) {
    this.analyticsDetailPeriod = p;
    this.analyticsDetailPointIdx = null;
    document.querySelectorAll('.an-dp-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.anDp === p);
    });
    if (this.analyticsDetailName) this.renderAnalyticsDetail(this.analyticsDetailName);
  },

  selectAnalyticsDetailPoint(idx) {
    this.analyticsDetailPointIdx = idx;
    if (this.analyticsDetailName) this.renderAnalyticsDetail(this.analyticsDetailName);
  },

  switchAnalyticsTab(tab) {
    this.analyticsTab = tab;
    document.querySelectorAll('.an-subtab').forEach(b => {
      b.classList.toggle('active', b.dataset.anTab === tab);
    });
    ['overview', 'charts', 'prs'].forEach(t => {
      const panel = document.getElementById('an-tab-' + t);
      if (panel) panel.classList.toggle('hidden', t !== tab);
    });
    if (tab === 'charts') {
      this.renderBodyWeightChart();
      if (this.currentExerciseName) this.renderExerciseChart(this.currentExerciseName);
    }
  },

  setAnalyticsPeriod(period) {
    this.analyticsPeriod = period;
    this.analyticsOffset = 0;
    document.querySelectorAll('.an-period-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.anPeriod === period);
    });
    this.renderAnalytics();
  },

  shiftAnalyticsPeriod(dir) {
    if (this.analyticsPeriod === 'all') return;
    const next = this.analyticsOffset + dir;
    if (next > 0) return;
    this.analyticsOffset = next;
    this.renderAnalytics();
  },

  _anRange() {
    const now = new Date();
    const DAY = 86400000;
    const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const months = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
    const shortM = ['січ.', 'лют.', 'бер.', 'квіт.', 'трав.', 'черв.', 'лип.', 'серп.', 'вер.', 'жовт.', 'лист.', 'груд.'];

    if (this.analyticsPeriod === 'all') {
      return { start: 0, end: Infinity, prevStart: 0, prevEnd: 0, label: 'Весь час' };
    }
    if (this.analyticsPeriod === 'week') {
      const today = startOfDay(now);
      const dow = (today.getDay() + 6) % 7; // Mon = 0
      const startD = new Date(today.getTime() - (dow - this.analyticsOffset * 7) * DAY);
      const endD = new Date(startD.getTime() + 7 * DAY - 1);
      const lastD = new Date(startD.getTime() + 6 * DAY);
      const label = startD.getMonth() === lastD.getMonth()
        ? `${startD.getDate()}–${lastD.getDate()} ${shortM[lastD.getMonth()]}`
        : `${startD.getDate()} ${shortM[startD.getMonth()]}–${lastD.getDate()} ${shortM[lastD.getMonth()]}`;
      return {
        start: startD.getTime(),
        end: endD.getTime(),
        prevStart: startD.getTime() - 7 * DAY,
        prevEnd: startD.getTime() - 1,
        label,
      };
    }
    // month
    const target = new Date(now.getFullYear(), now.getMonth() + this.analyticsOffset, 1);
    const startD = new Date(target.getFullYear(), target.getMonth(), 1);
    const endD = new Date(target.getFullYear(), target.getMonth() + 1, 1);
    const prevStartD = new Date(target.getFullYear(), target.getMonth() - 1, 1);
    return {
      start: startD.getTime(),
      end: endD.getTime() - 1,
      prevStart: prevStartD.getTime(),
      prevEnd: startD.getTime() - 1,
      label: `${months[target.getMonth()]} ${target.getFullYear()}`,
    };
  },

  _parseDateMs(iso) {
    if (!iso) return 0;
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).getTime();
  },

  _lookupExercise(name) {
    const all = DB.getExercises();
    return all.find(e => e.name === name) || null;
  },

  _sparkSVG(values, color) {
    if (!values || values.length < 2) return '';
    const w = 82, h = 36, pad = 4;
    const mn = Math.min(...values), mx = Math.max(...values);
    const sp = mx - mn || 1;
    const pts = values.map((v, i) => [
      pad + (i / (values.length - 1)) * (w - pad * 2),
      h - pad - ((v - mn) / sp) * (h - pad * 2),
    ]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const last = pts[pts.length - 1];
    return `<svg viewBox="0 0 ${w} ${h}" class="an-spark" aria-hidden="true">
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="2.8" fill="${color}" />
    </svg>`;
  },

  _dualChartSVG(rmArr, wtArr) {
    if (!rmArr || rmArr.length < 2) {
      return '<div class="chart-empty-hint" style="padding:20px 0;">Потрібно щонайменше 2 тренування для графіка.</div>';
    }
    const w = 340, h = 156, px = 14, py = 18;
    const norm = arr => {
      const mn = Math.min(...arr), mx = Math.max(...arr), sp = mx - mn || 1;
      return arr.map((v, i) => [
        px + (i / (arr.length - 1)) * (w - px * 2),
        h - py - ((v - mn) / sp) * (h - py * 2),
      ]);
    };
    const p1 = norm(rmArr);
    const p2 = norm(wtArr);
    const pathOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    const grid = [0.25, 0.5, 0.75]
      .map(t => `<line x1="${px}" x2="${w - px}" y1="${(py + t * (h - py * 2)).toFixed(1)}" y2="${(py + t * (h - py * 2)).toFixed(1)}" stroke="var(--border-strong)" stroke-dasharray="3 3"/>`)
      .join('');
    const dots = (pts, col) => pts.map(p => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="${col}"/>`).join('');
    return `<svg viewBox="0 0 ${w} ${h}" class="an-dual-svg">
      ${grid}
      <path d="${pathOf(p2)}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/>
      <path d="${pathOf(p1)}" fill="none" stroke="var(--accent-2)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots(p2, 'var(--accent)')}
      ${dots(p1, 'var(--accent-2)')}
    </svg>`;
  },

  renderAnalytics() {
    const labelEl = document.getElementById('an-period-label');
    if (!labelEl) return;
    const range = this._anRange();
    labelEl.textContent = range.label;

    const prevBtn = document.getElementById('an-prev-period');
    const nextBtn = document.getElementById('an-next-period');
    if (prevBtn) prevBtn.disabled = this.analyticsPeriod === 'all';
    if (nextBtn) nextBtn.disabled = this.analyticsPeriod === 'all' || this.analyticsOffset >= 0;

    const unit = DB.weightUnitLabel();
    const workouts = [...DB.getWorkouts()].sort((a, b) => this._parseDateMs(a.date) - this._parseDateMs(b.date));
    const inPeriod = workouts.filter(w => {
      const t = this._parseDateMs(w.date);
      return t >= range.start && t <= range.end;
    });

    // Running best 1RM before each workout to count PRs set in the selected period
    const runningBest = new Map();
    let prCount = 0;
    const exStats = new Map();
    const muscleSets = new Map();

    workouts.forEach(w => {
      const t = this._parseDateMs(w.date);
      const isCur = t >= range.start && t <= range.end;
      const isPrev = this.analyticsPeriod !== 'all' && t >= range.prevStart && t <= range.prevEnd;

      (w.exercises || []).forEach(ex => {
        if (!ex.name) return;
        const dbEx = this._lookupExercise(ex.name);
        const mg = ex.muscleGroup || (dbEx && dbEx.muscleGroup) || 'Інше';

        if (!exStats.has(ex.name)) {
          exStats.set(ex.name, {
            name: ex.name,
            muscleGroup: mg,
            setsPeriod: 0,
            setsAll: 0,
            bestPeriod: null,
            bestPrev: null,
            everBest: null,
            series: [],
            appsPeriod: 0,
            appsAll: 0,
          });
        }
        const st = exStats.get(ex.name);
        let sessionBestRM = 0, sessionBestSet = null, sessionDoneSets = 0;

        (ex.sets || []).forEach(s => {
          if (s.warmup || !this.isSetDone(s)) return;
          const wt = parseFloat(s.weight) || 0;
          const rp = parseInt(s.reps, 10) || 0;
          if (!wt && !rp) return;
          sessionDoneSets++;
          st.setsAll++;
          if (isCur) {
            st.setsPeriod++;
            muscleSets.set(mg, (muscleSets.get(mg) || 0) + 1);
          }
          if (wt > 0 && rp > 0) {
            const rm = calc1RM(wt, rp);
            if (rm > sessionBestRM) {
              sessionBestRM = rm;
              sessionBestSet = { rm, weight: wt, reps: rp, t };
            }
            const prevMax = runningBest.get(ex.name) || 0;
            if (rm > prevMax) {
              if (prevMax > 0 && isCur) prCount++;
              runningBest.set(ex.name, rm);
            }
          }
        });

        if (sessionDoneSets > 0) {
          st.appsAll++;
          if (isCur) st.appsPeriod++;
        }
        if (sessionBestSet) {
          st.series.push(sessionBestSet);
          if (!st.everBest || sessionBestSet.rm > st.everBest.rm) st.everBest = sessionBestSet;
          if (isCur && (!st.bestPeriod || sessionBestSet.rm > st.bestPeriod.rm)) st.bestPeriod = sessionBestSet;
          if (isPrev && (!st.bestPrev || sessionBestSet.rm > st.bestPrev.rm)) st.bestPrev = sessionBestSet;
        }
      });
    });

    // Summary 2x3 (no volume!)
    let totalDurSec = 0, totalSets = 0, totalReps = 0;
    const uniqueEx = new Set();
    inPeriod.forEach(w => {
      if (w.startedAt && w.finishedAt) {
        totalDurSec += Math.max(0, Math.floor((new Date(w.finishedAt) - new Date(w.startedAt)) / 1000));
      }
      (w.exercises || []).forEach(ex => {
        if (ex.name) uniqueEx.add(ex.name);
        (ex.sets || []).forEach(s => {
          if (s.warmup || !this.isSetDone(s)) return;
          totalSets++;
          totalReps += parseInt(s.reps, 10) || 0;
        });
      });
    });
    let durCount = 0;
    inPeriod.forEach(w => { if (w.startedAt && w.finishedAt) durCount++; });
    const durHrs = Math.floor(totalDurSec / 3600);
    const durMins = Math.floor((totalDurSec % 3600) / 60);
    const durText = totalDurSec > 0 ? (durHrs > 0 ? `${durHrs}г ${durMins}хв` : `${durMins} хв`) : '—';
    const avgMin = durCount > 0 ? Math.round((totalDurSec / durCount) / 60) : 0;
    const durSub = avgMin > 0 ? `~${avgMin} хв / тр.` : '';

    const sumGrid = document.getElementById('an-summary-grid');
    if (sumGrid) {
      const cells = [
        { lbl: 'Тренування', val: inPeriod.length, cls: '', sub: '' },
        { lbl: 'Тривалість', val: durText, cls: '', sub: durSub },
        { lbl: 'Вправи', val: uniqueEx.size, cls: '', sub: '' },
        { lbl: 'Підходи', val: totalSets, cls: '', sub: '' },
        { lbl: 'Повторення', val: totalReps, cls: '', sub: '' },
        { lbl: 'Рекорди', val: `${prCount} PR`, cls: prCount > 0 ? 'pr' : '', sub: '' },
      ];
      sumGrid.innerHTML = cells.map(c =>
        `<div class="an-stat-card"><div class="an-stat-label">${c.lbl}</div><div class="an-stat-val ${c.cls}">${c.val}</div>${c.sub ? `<div class="an-stat-sub">${c.sub}</div>` : ''}</div>`
      ).join('');
    }

    // Muscle groups stacked bar
    const barEl = document.getElementById('an-muscle-bar');
    const legEl = document.getElementById('an-muscle-legend');
    const palette = ['#34c759', '#0a84ff', '#ff9f0a', '#bf5af2', '#ff453a', '#64d2ff', '#ffd60a'];
    const mgArr = [...muscleSets.entries()].sort((a, b) => b[1] - a[1]);
    const mgTotal = mgArr.reduce((acc, x) => acc + x[1], 0);
    const activeMg = this.analyticsMuscleFilter && muscleSets.has(this.analyticsMuscleFilter)
      ? this.analyticsMuscleFilter
      : null;
    if (this.analyticsMuscleFilter && !activeMg) this.analyticsMuscleFilter = null;

    const resetBtn = document.getElementById('an-mg-reset');
    const mgHint = document.getElementById('an-mg-hint');
    if (resetBtn) resetBtn.classList.toggle('hidden', !activeMg);
    if (mgHint) mgHint.classList.toggle('hidden', Boolean(activeMg));

    if (barEl && legEl) {
      if (!mgTotal) {
        barEl.innerHTML = '';
        legEl.innerHTML = '<div class="chart-empty-hint" style="grid-column:1/-1;padding:6px 0;">Немає завершених підходів за обраний період.</div>';
      } else {
        const escQ = s => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
        barEl.innerHTML = mgArr.map(([name, cnt], i) => {
          const pct = (cnt / mgTotal) * 100;
          const dim = activeMg && activeMg !== name;
          return `<button type="button" class="an-muscle-seg-btn" onclick="App.toggleAnalyticsMuscle('${escQ(name)}')" style="width:${pct.toFixed(1)}%;background:${palette[i % palette.length]};opacity:${dim ? 0.22 : 1}" title="${name}: ${Math.round(pct)}% (${cnt} сетів)"></button>`;
        }).join('');
        legEl.innerHTML = mgArr.map(([name, cnt], i) => {
          const pct = Math.round((cnt / mgTotal) * 1000) / 10;
          const sel = activeMg === name;
          const dim = activeMg && !sel;
          return `<button type="button" class="an-legend-item an-legend-btn ${sel ? 'selected' : ''}" onclick="App.toggleAnalyticsMuscle('${escQ(name)}')" style="opacity:${dim ? 0.45 : 1}">
            <span class="an-legend-name"><span class="an-legend-swatch" style="background:${palette[i % palette.length]}"></span>${name}</span>
            <span class="an-legend-pct">${pct}%</span>
          </button>`;
        }).join('');
      }
    }

    // Compute deltas for every exercise
    const withBest = [...exStats.values()].filter(s => s.everBest).map(s => {
      let delta = null;
      if (this.analyticsPeriod === 'all' && s.series.length >= 2) {
        delta = Math.round((s.series[s.series.length - 1].rm - s.series[0].rm) * 10) / 10;
      } else if (s.bestPeriod && s.bestPrev) {
        delta = Math.round((s.bestPeriod.rm - s.bestPrev.rm) * 10) / 10;
      } else if (s.series.length >= 2) {
        const last = s.series[s.series.length - 1];
        const prev = s.series[s.series.length - 2];
        delta = Math.round((last.rm - prev.rm) * 10) / 10;
      }
      return { ...s, delta };
    });

    // Top Exercises (sparkline + sets + weight gain + max), filtered by active muscle group
    const topTitleEl = document.getElementById('an-top-title');
    const topMetaEl = document.getElementById('an-top-meta');
    if (topTitleEl) topTitleEl.textContent = activeMg ? `Вправи · ${activeMg}` : 'Головні вправи';
    if (topMetaEl) topMetaEl.textContent = activeMg ? `${muscleSets.get(activeMg) || 0} робочих сетів` : 'натисни для деталей';

    const topContainer = document.getElementById('top-exercises');
    if (topContainer) {
      const pool = activeMg ? withBest.filter(s => s.muscleGroup === activeMg) : withBest;
      const top = pool
        .sort((a, b) => (b.appsPeriod - a.appsPeriod) || (b.appsAll - a.appsAll))
        .slice(0, activeMg ? 12 : 6);
      this._topExercises = top;
      if (!top.length) {
        topContainer.innerHTML = '<div class="chart-empty-hint">Після кількох тренувань тут з’являться головні вправи.</div>';
      } else {
        topContainer.innerHTML = top.map((s, i) => {
          const cur = s.bestPeriod || s.everBest;
          const setsShown = this.analyticsPeriod === 'all' ? s.setsAll : (s.setsPeriod || s.setsAll);
          let deltaText = '—', deltaCls = 'flat';
          if (s.delta !== null && s.delta > 0) { deltaText = `+${this.fmtW(s.delta)} ${unit}`; deltaCls = 'up'; }
          else if (s.delta !== null && s.delta < 0) { deltaText = `${this.fmtW(s.delta)} ${unit}`; deltaCls = 'down'; }
          const sparkVals = s.series.slice(-10).map(p => p.rm);
          return `<button type="button" class="an-ex-card" onclick="App.openAnalyticsDetailByIndex(${i})">
            <div class="an-ex-main">
              <div class="an-ex-name">${s.name}</div>
              <div class="an-ex-metrics">
                <div><div class="an-ex-metric-lbl">Сетів</div><div class="an-ex-metric-val">${setsShown}</div></div>
                <div><div class="an-ex-metric-lbl">Приріст</div><div class="an-ex-metric-val ${deltaCls}">${deltaText}</div></div>
                <div class="an-ex-max-pill"><div class="an-ex-metric-lbl">Макс</div><div class="an-ex-metric-val">${this.fmtW(cur.weight)} ${unit}</div></div>
              </div>
            </div>
            ${this._sparkSVG(sparkVals, 'var(--accent-2)')}
          </button>`;
        }).join('');
      }
    }

    // Strength Gain chart (Charts subtab)
    const gainEl = document.getElementById('an-strength-gain');
    if (gainEl) {
      const gained = withBest.filter(s => s.delta !== null && s.delta !== 0)
        .sort((a, b) => b.delta - a.delta)
        .slice(0, 6);
      if (!gained.length) {
        gainEl.innerHTML = '<div class="chart-empty-hint">Ще недостатньо даних для порівняння приросту.</div>';
      } else {
        const mxAbs = Math.max(...gained.map(g => Math.abs(g.delta))) || 1;
        gainEl.innerHTML = gained.map(g => {
          const pct = Math.round((Math.abs(g.delta) / mxAbs) * 100);
          const up = g.delta > 0;
          return `<div>
            <div class="an-gain-head">
              <span class="an-gain-name">${g.name}</span>
              <span class="an-gain-delta ${up ? 'up' : 'down'}">${up ? '+' : ''}${this.fmtW(g.delta)} ${unit}</span>
            </div>
            <div class="an-gain-track"><div class="an-gain-fill" style="width:${pct}%;background:${up ? 'var(--accent)' : 'var(--danger)'}"></div></div>
          </div>`;
        }).join('');
      }
    }

    // Weekly Frequency (last 4 weeks)
    const freqEl = document.getElementById('an-weekly-freq');
    if (freqEl) {
      const DAY = 86400000;
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const dow = (now.getDay() + 6) % 7;
      const curMon = today - dow * DAY;
      const counts = [3, 2, 1, 0].map(wBack => {
        const ws = curMon - wBack * 7 * DAY;
        const we = ws + 7 * DAY - 1;
        const c = workouts.filter(w => {
          const t = this._parseDateMs(w.date);
          return t >= ws && t <= we;
        }).length;
        const lbl = wBack === 0 ? 'Цей тиж.' : `−${wBack} тиж.`;
        return { c, lbl };
      });
      freqEl.innerHTML = counts.map(x =>
        `<div class="an-freq-box"><div class="an-freq-num">${x.c}</div><div class="an-freq-lbl">${x.lbl}</div></div>`
      ).join('');
    }

    // PRs list (Рекорди subtab)
    const prsEl = document.getElementById('an-prs-list');
    if (prsEl) {
      const prs = [...withBest].sort((a, b) => b.everBest.rm - a.everBest.rm);
      this._prExercises = prs;
      if (!prs.length) {
        prsEl.innerHTML = '<div class="chart-empty-hint">Особисті рекорди з’являться після перших тренувань.</div>';
      } else {
        prsEl.innerHTML = prs.map((s, i) => {
          const d = s.delta;
          const dHtml = d === null ? '' : (d > 0
            ? `<div class="an-pr-delta up">+${this.fmtW(d)} ${unit}</div>`
            : (d < 0 ? `<div class="an-pr-delta down">${this.fmtW(d)} ${unit}</div>` : '<div class="an-pr-delta flat">0</div>'));
          return `<button type="button" class="an-pr-row" onclick="App.openAnalyticsDetail('${s.name.replace(/'/g, "\\'")}')">
            <div class="an-pr-left">
              <div class="an-pr-name">${s.name}</div>
              <div class="an-pr-sub">Макс. підхід: ${this.fmtW(s.everBest.weight)} ${unit} × ${s.everBest.reps}</div>
            </div>
            <div class="an-pr-right">
              <div class="an-pr-1rm">${this.fmtW(s.everBest.rm)} ${unit}</div>
              ${dHtml}
            </div>
          </button>`;
        }).join('');
      }
    }
  },

  renderTopExercises() {
    this.renderAnalytics();
  },

  openAnalyticsDetailByIndex(idx) {
    const item = this._topExercises && this._topExercises[idx];
    if (!item) return;
    this.openAnalyticsDetail(item.name);
  },

  openAnalyticsDetail(exerciseName) {
    const overlay = document.getElementById('an-detail-overlay');
    if (!overlay || !exerciseName) return;
    this.analyticsDetailName = exerciseName;
    document.getElementById('an-detail-title').textContent = exerciseName;
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    this.analyticsDetailPointIdx = null;
    document.querySelectorAll('.an-dp-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.anDp === this.analyticsDetailPeriod);
    });
    this.switchAnalyticsDetailTab('progress');
    this.renderAnalyticsDetail(exerciseName);
  },

  closeAnalyticsDetail() {
    const overlay = document.getElementById('an-detail-overlay');
    if (overlay) overlay.classList.add('hidden');
    document.body.style.overflow = '';
  },

  switchAnalyticsDetailTab(tab) {
    document.querySelectorAll('.an-detail-tab').forEach(b => {
      b.classList.toggle('active', b.dataset.anDtab === tab);
    });
    ['progress', 'guide', 'records'].forEach(t => {
      const el = document.getElementById('an-dtab-' + t);
      if (el) el.classList.toggle('hidden', t !== tab);
    });
  },

  renderAnalyticsDetail(exerciseName) {
    const unit = DB.weightUnitLabel();
    const workouts = [...DB.getWorkouts()].sort((a, b) => this._parseDateMs(a.date) - this._parseDateMs(b.date));
    const sessions = [];
    const rmSeries = [], wtSeries = [];
    let best1RM = 0, bestWeight = 0, bestSet = null, totalSets = 0;

    workouts.forEach(w => {
      const ex = (w.exercises || []).find(e => e.name === exerciseName);
      if (!ex || !ex.sets) return;
      const doneSets = ex.sets.filter(s => !s.warmup && this.isSetDone(s) && (parseFloat(s.weight) > 0 || parseInt(s.reps, 10) > 0));
      if (!doneSets.length) return;
      let sBestRM = 0, sBestW = 0;
      const rows = doneSets.map((s, idx) => {
        const wt = parseFloat(s.weight) || 0;
        const rp = parseInt(s.reps, 10) || 0;
        const rm = (wt && rp) ? calc1RM(wt, rp) : 0;
        if (rm > sBestRM) sBestRM = rm;
        if (wt > sBestW) sBestW = wt;
        if (rm > best1RM) { best1RM = rm; bestSet = { wt, rp, rm }; }
        if (wt > bestWeight) bestWeight = wt;
        totalSets++;
        return { num: idx + 1, wt, rp, rm };
      });
      rmSeries.push(sBestRM);
      wtSeries.push(sBestW);
      sessions.push({ date: w.date, ms: this._parseDateMs(w.date), bestRM: sBestRM, rows });
    });

    // Filter sessions by detail period (1m / 3m / 1y / all)
    const DAY_MS = 86400000;
    const nowMs = Date.now();
    let cutoffMs = 0;
    if (this.analyticsDetailPeriod === '1m') cutoffMs = nowMs - 31 * DAY_MS;
    else if (this.analyticsDetailPeriod === '3m') cutoffMs = nowMs - 92 * DAY_MS;
    else if (this.analyticsDetailPeriod === '1y') cutoffMs = nowMs - 366 * DAY_MS;

    let chartSessions = sessions.filter(s => s.ms >= cutoffMs && s.bestRM > 0);
    if (chartSessions.length < 2 && sessions.length >= 2) {
      chartSessions = sessions.filter(s => s.bestRM > 0);
    }

    const chartEl = document.getElementById('an-detail-chart');
    const ptDateEl = document.getElementById('an-pt-date');
    const ptSetEl = document.getElementById('an-pt-set');
    const ptRmEl = document.getElementById('an-pt-rm');
    const axStartEl = document.getElementById('an-axis-start');
    const axEndEl = document.getElementById('an-axis-end');
    const axDeltaEl = document.getElementById('an-axis-delta');
    const detStatsEl = document.getElementById('an-det-stats');

    if (chartEl) {
      if (chartSessions.length < 2) {
        chartEl.innerHTML = '<div class="chart-empty-hint" style="padding:20px 0;">Потрібно щонайменше 2 тренування для графіка.</div>';
        if (ptDateEl) ptDateEl.textContent = 'Недостатньо даних';
        if (ptSetEl) ptSetEl.textContent = '—';
        if (ptRmEl) ptRmEl.textContent = '—';
        if (axStartEl) axStartEl.textContent = '—';
        if (axEndEl) axEndEl.textContent = '—';
        if (axDeltaEl) axDeltaEl.textContent = '—';
        if (detStatsEl) detStatsEl.innerHTML = '';
      } else {
        const ptsData = chartSessions.map(ses => {
          let bestRow = ses.rows[0];
          ses.rows.forEach(r => { if (r.rm > bestRow.rm) bestRow = r; });
          return { date: ses.date, wt: bestRow.wt, rp: bestRow.rp, rm: bestRow.rm };
        });
        let selIdx = this.analyticsDetailPointIdx;
        if (selIdx === null || selIdx < 0 || selIdx >= ptsData.length) selIdx = ptsData.length - 1;

        const w = 340, h = 156, px = 16, py = 18;
        const allV = ptsData.flatMap(d => [d.rm, d.wt]);
        const mn = Math.min(...allV), mx = Math.max(...allV);
        const sp = mx - mn || 1;
        const xOf = i => px + (i / (ptsData.length - 1)) * (w - px * 2);
        const yOf = v => h - py - ((v - mn) / sp) * (h - py * 2);
        const rmPath = ptsData.map((d, i) => `${i ? 'L' : 'M'}${xOf(i).toFixed(1)},${yOf(d.rm).toFixed(1)}`).join(' ');
        const wtPath = ptsData.map((d, i) => `${i ? 'L' : 'M'}${xOf(i).toFixed(1)},${yOf(d.wt).toFixed(1)}`).join(' ');
        const selX = xOf(selIdx).toFixed(1);
        const grid = [0.25, 0.5, 0.75]
          .map(t => `<line x1="${px}" x2="${w - px}" y1="${(py + t * (h - py * 2)).toFixed(1)}" y2="${(py + t * (h - py * 2)).toFixed(1)}" stroke="var(--border-strong)" stroke-dasharray="3 3"/>`)
          .join('');
        const halfStep = (w - px * 2) / Math.max(2, (ptsData.length - 1) * 2);
        const hits = ptsData.map((d, i) => {
          const isSel = i === selIdx;
          const cx = xOf(i).toFixed(1);
          const rx = (xOf(i) - halfStep).toFixed(1);
          const rw = (halfStep * 2).toFixed(1);
          return `<g style="cursor:pointer" onclick="App.selectAnalyticsDetailPoint(${i})">
            <rect x="${rx}" y="0" width="${rw}" height="${h}" fill="transparent"/>
            <circle cx="${cx}" cy="${yOf(d.wt).toFixed(1)}" r="${isSel ? 4.8 : 2.8}" fill="var(--accent)" stroke="var(--surface)" stroke-width="${isSel ? 2 : 0}"/>
            <circle cx="${cx}" cy="${yOf(d.rm).toFixed(1)}" r="${isSel ? 5.5 : 3}" fill="var(--accent-2)" stroke="var(--surface)" stroke-width="${isSel ? 2 : 0}"/>
          </g>`;
        }).join('');

        chartEl.innerHTML = `<svg viewBox="0 0 ${w} ${h}" class="an-dual-svg">
          ${grid}
          <line x1="${selX}" x2="${selX}" y1="6" y2="${h - 6}" stroke="var(--text-tertiary)" stroke-width="1" stroke-dasharray="3 3"/>
          <path d="${wtPath}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="${rmPath}" fill="none" stroke="var(--accent-2)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
          ${hits}
        </svg>`;

        const cur = ptsData[selIdx];
        if (ptDateEl) ptDateEl.textContent = `${formatDate(cur.date)} · обране тренування`;
        if (ptSetEl) ptSetEl.textContent = `${this.fmtW(cur.wt)} ${unit} × ${cur.rp} повт.`;
        if (ptRmEl) ptRmEl.textContent = `${this.fmtW(cur.rm)} ${unit}`;

        const startRM = ptsData[0].rm;
        const peakRM = Math.max(...ptsData.map(d => d.rm));
        const diffRM = Math.round((ptsData[ptsData.length - 1].rm - startRM) * 10) / 10;
        if (axStartEl) axStartEl.textContent = formatDate(ptsData[0].date);
        if (axEndEl) axEndEl.textContent = formatDate(ptsData[ptsData.length - 1].date);
        if (axDeltaEl) {
          axDeltaEl.textContent = `${diffRM > 0 ? '+' : ''}${this.fmtW(diffRM)} ${unit} 1RM`;
          axDeltaEl.classList.toggle('down', diffRM < 0);
        }
        if (detStatsEl) {
          detStatsEl.innerHTML = `
            <div class="an-det-stat"><div class="an-det-stat-lbl">Старт 1RM</div><div class="an-det-stat-val">${this.fmtW(startRM)} ${unit}</div></div>
            <div class="an-det-stat"><div class="an-det-stat-lbl">Пік 1RM</div><div class="an-det-stat-val gold">${this.fmtW(peakRM)} ${unit}</div></div>
            <div class="an-det-stat"><div class="an-det-stat-lbl">Тренувань</div><div class="an-det-stat-val">${ptsData.length}</div></div>
          `;
        }
      }
    }

    // Sessions history table (newest first)
    const sesEl = document.getElementById('an-detail-sessions');
    if (sesEl) {
      const now = Date.now();
      const rev = [...sessions].reverse().slice(0, 12);
      sesEl.innerHTML = rev.map(ses => {
        const days = Math.max(0, Math.floor((now - ses.ms) / 86400000));
        const ago = days === 0 ? 'сьогодні' : `${days} д`;
        return `<div class="an-session-card">
          <div class="an-session-head">
            <span>${formatDate(ses.date)}</span>
            <span class="an-session-ago">${ago}</span>
          </div>
          <table class="an-set-table">
            <thead><tr><th>СЕТ</th><th>${unit.toUpperCase()}</th><th>ПОВТ</th><th>1RM</th></tr></thead>
            <tbody>
              ${ses.rows.map(r => {
                const isBest = r.rm > 0 && Math.abs(r.rm - ses.bestRM) < 0.01;
                return `<tr>
                  <td>${r.num}</td>
                  <td>${this.fmtW(r.wt)}</td>
                  <td>× ${r.rp}</td>
                  <td class="${isBest ? 'best-rm' : ''}">${r.rm > 0 ? this.fmtW(r.rm) : '—'}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
      }).join('') || '<div class="chart-empty-hint">Немає завершених підходів для цієї вправи.</div>';
    }

    // Guide tab (live 2-layer WebGL animation + technique)
    const guideEl = document.getElementById('an-detail-guide');
    if (guideEl) {
      const exObj = this._lookupExercise(exerciseName) || { name: exerciseName, muscleGroup: 'Груди' };
      guideEl.innerHTML = `<div class="card">
        <div class="guide-modal-anim">${ExerciseAnimation.render(exObj)}</div>
        ${exObj.technique ? `<div class="ex-card-section"><div class="ex-card-section-title">Техніка</div><div class="ex-card-section-text">${exObj.technique}</div></div>` : ''}
        ${exObj.synergists && exObj.synergists.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Синергісти</div><div class="ex-card-section-text">${exObj.synergists.join(', ')}</div></div>` : ''}
      </div>`;
    }

    // Records tab
    const recEl = document.getElementById('an-detail-records');
    if (recEl) {
      const delta = rmSeries.length >= 2 ? Math.round((rmSeries[rmSeries.length - 1] - rmSeries[0]) * 10) / 10 : null;
      const dTxt = delta === null ? '—' : `${delta > 0 ? '+' : ''}${this.fmtW(delta)} ${unit}`;
      recEl.innerHTML = `
        <div class="an-rec-card"><div class="an-rec-label">Найкращий 1RM</div><div class="an-rec-val gold">${best1RM ? this.fmtW(best1RM) + ' ' + unit : '—'}</div></div>
        <div class="an-rec-card"><div class="an-rec-label">Макс. робоча вага</div><div class="an-rec-val">${bestWeight ? this.fmtW(bestWeight) + ' ' + unit : '—'}</div></div>
        <div class="an-rec-card"><div class="an-rec-label">Загальний приріст</div><div class="an-rec-val ${delta > 0 ? 'green' : ''}">${dTxt}</div></div>
        <div class="an-rec-card"><div class="an-rec-label">Робочих сетів</div><div class="an-rec-val">${totalSets}</div></div>
      `;
    }

    const fcEl = document.getElementById('an-detail-forecast');
    if (fcEl && sessions.length >= 2) {
      const lastW = wtSeries[wtSeries.length - 1];
      const prevW = wtSeries[wtSeries.length - 2];
      const step = DB.getUnits() === 'lbs' ? 5 : 2.5;
      let note = '';
      if (lastW > prevW) note = `Ти ростеш. На наступному тренуванні спробуй ${this.fmtW(lastW + step)} ${unit}.`;
      else if (lastW === prevW) note = `Вага стабільна. Якщо RIR ≤ 2 — піднімай до ${this.fmtW(lastW + step)} ${unit}.`;
      else note = `Вага знизилась. Залишся на ${this.fmtW(lastW)} ${unit} і відпрацюй техніку.`;
      fcEl.innerHTML = `<div class="forecast-card"><div class="forecast-label">Прогноз</div><div class="forecast-text">${note}</div></div>`;
    } else if (fcEl) {
      fcEl.innerHTML = '';
    }
  },

  selectProgressExerciseByIndex(idx) {
    const item = this._topExercises && this._topExercises[idx];
    if (!item) return;
    this.openAnalyticsDetail(item.name);
  },
  renderExerciseChart(exerciseName) {
    this.currentExerciseName = exerciseName;
    const container = document.getElementById('exercise-chart-container');
    const prSection = document.getElementById('exercise-pr-section');

    if (!exerciseName) {
      container.classList.add('hidden');
      prSection.innerHTML = '';
      return;
    }

    const workouts = DB.getWorkouts();
    const dataPoints = [];
    let max1RM = 0, maxWeight = 0, prSet = null;

    workouts.forEach(w => {
      if (!w.exercises) return;
      const ex = w.exercises.find(e => e.name === exerciseName);
      if (ex && ex.sets) {
        let best1RM = 0, bestSet = null;
        ex.sets.forEach(s => {
          if (!s.warmup && s.weight && s.reps && this.isSetDone(s)) {
            const rm = calc1RM(parseFloat(s.weight), parseInt(s.reps));
            if (rm > best1RM) {
              best1RM = rm;
              bestSet = s;
            }
          }
        });
        if (bestSet) {
          dataPoints.push({ date: w.date, weight: DB.toDisplayWeight(parseFloat(bestSet.weight)), reps: parseInt(bestSet.reps), rm: DB.toDisplayWeight(best1RM) });
          if (best1RM > max1RM) {
            max1RM = best1RM;
            maxWeight = parseFloat(bestSet.weight);
            prSet = bestSet;
          }
        }
      }
    });

    if (dataPoints.length === 0) {
      container.classList.add('hidden');
      prSection.innerHTML = '<div class="empty-state" style="padding:20px;"><div class="empty-text">Немає даних для цієї вправи</div></div>';
      return;
    }

    container.classList.remove('hidden');
    if (this.exerciseChart) this.exerciseChart.destroy();

    const showWeight = this.exerciseMetric === 'weight';
    const datasets = showWeight
      ? [{ label: 'Макс. вага, ' + DB.weightUnitLabel(), data: dataPoints.map(d => d.weight), borderColor: '#34c759', backgroundColor: 'rgba(52,199,89,0.1)', tension: 0.3, fill: true }]
      : [{ label: '1RM, ' + DB.weightUnitLabel(), data: dataPoints.map(d => d.rm), borderColor: '#0a84ff', backgroundColor: 'rgba(10,132,255,0.1)', tension: 0.3, fill: true }];

    const cc = this.chartColors();
    this.exerciseChart = new Chart(document.getElementById('exercise-chart'), {
      type: 'line',
      data: {
        labels: dataPoints.map(d => formatDate(d.date)),
        datasets,
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: cc.text, font: { size: 11 } } } },
        scales: {
          x: { ticks: { color: cc.ticks, font: { size: 9 } }, grid: { color: cc.grid } },
          y: { ticks: { color: cc.ticks }, grid: { color: cc.grid }, beginAtZero: true },
        },
      },
    });

    let prHtml = '', forecastHtml = '';
    if (prSet) {
      prHtml = `
        <div class="pr-card">
          <div class="pr-label">Рекорд</div>
          <div class="pr-value">${this.fmtW(prSet.weight)} ${DB.weightUnitLabel()} × ${prSet.reps}</div>
          <div class="pr-exercise">Розрахунковий 1RM: ${this.fmtW(max1RM)} ${DB.weightUnitLabel()}</div>
        </div>
      `;
    }

    if (dataPoints.length >= 2) {
      const last = dataPoints[dataPoints.length - 1];
      const prev = dataPoints[dataPoints.length - 2];
      const trend = last.weight - prev.weight;
      let note = '';
      const step = DB.getUnits() === 'lbs' ? 5 : 2.5;
      const unit = DB.weightUnitLabel();
      const fnum = v => String(Math.round(v * 10) / 10).replace('.', ',');
      if (trend > 0) note = `Ти ростеш. Спробуй ${fnum(last.weight + step)} ${unit} × ${last.reps}.`;
      else if (trend === 0) note = `Вага стабільна. Якщо RIR ≤ 2 — піднімай до ${fnum(last.weight + step)} ${unit}.`;
      else note = `Вага впала. Залишись на ${fnum(last.weight)} ${unit} і відпрацюй техніку.`;
      forecastHtml = `
        <div class="forecast-card">
          <div class="forecast-label">Прогноз</div>
          <div class="forecast-text">${note}</div>
        </div>
      `;
    }

    prSection.innerHTML = prHtml + forecastHtml;
  },

  switchExerciseMetric(metric) {
    this.exerciseMetric = metric;
    document.querySelectorAll('.metric-toggle-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.metric === metric);
    });
    if (this.currentExerciseName) this.renderExerciseChart(this.currentExerciseName);
  },

  renderBodyWeightChart() {
    const canvas = document.getElementById('body-weight-chart');
    const weights = DB.getBodyWeights();
    if (this.bodyWeightChart) {
      this.bodyWeightChart.destroy();
      this.bodyWeightChart = null;
    }

    if (weights.length < 2) {
      // Show an HTML hint instead of drawing on the canvas (avoids stretched/overlapping text)
      this.bodyWeightChart = null;
      canvas.classList.add('hidden');
      const hint = weights.length === 1
        ? `Перший запис: ${this.fmtW(weights[0].weight)} ${DB.weightUnitLabel()}. Додай ще один, щоб побачити графік.`
        : 'Додай свою вагу, щоб побачити графік прогресу.';
      const hintEl = document.getElementById('body-weight-hint');
      hintEl.textContent = hint;
      hintEl.classList.remove('hidden');
      return;
    }

    canvas.classList.remove('hidden');
    document.getElementById('body-weight-hint').classList.add('hidden');

    const ctx = canvas.getContext('2d');

    // Auto-scale Y axis to data range with padding (in display units)
    const values = weights.map(w => DB.toDisplayWeight(w.weight));
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const padding = Math.max((maxVal - minVal) * 0.15, 1);
    const yMin = Math.floor((minVal - padding) * 10) / 10;
    const yMax = Math.ceil((maxVal + padding) * 10) / 10;

    const cc = this.chartColors();
    this.bodyWeightChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: weights.map(w => formatDate(w.date)),
        datasets: [{ label: 'Вага тіла, ' + DB.weightUnitLabel(), data: weights.map(w => DB.toDisplayWeight(w.weight)), borderColor: '#0a84ff', backgroundColor: 'rgba(10,132,255,0.1)', tension: 0.3, fill: true }],
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: cc.text } } },
        scales: {
          x: { ticks: { color: cc.ticks, font: { size: 9 } }, grid: { color: cc.grid } },
          y: { ticks: { color: cc.ticks }, grid: { color: cc.grid }, min: yMin, max: yMax },
        },
      },
    });
  },

  // === ARCHIVE TAB ===
  bindArchiveTab() {
    document.getElementById('archive-filter').addEventListener('change', (e) => {
      this.archiveFilter = e.target.value;
      this.renderArchiveList();
    });

    document.getElementById('archive-search').addEventListener('input', (e) => {
      this.archiveSearch = e.target.value.toLowerCase();
      this.renderArchiveList();
    });
  },

  renderArchiveTab() {
    this.renderArchiveSummary();
    this.renderHeatmap();
    this.renderActivityChart();
    this.renderArchiveFilter();
    this.renderArchiveList();
  },

  renderArchiveSummary() {
    const workouts = DB.getWorkouts();
    const total = workouts.length;
    const totalSets = workouts.reduce((acc, w) => acc + (w.exercises ? w.exercises.reduce((a, e) => a + (e.sets ? e.sets.filter(s => !s.warmup && this.isSetDone(s)).length : 0), 0) : 0), 0);
    const uniqueExercises = new Set();
    workouts.forEach(w => {
      if (w.exercises) w.exercises.forEach(e => uniqueExercises.add(e.name));
    });

    document.getElementById('archive-summary').innerHTML = `
      <div class="summary-card"><div class="summary-value">${total}</div><div class="summary-label">Тренувань</div></div>
      <div class="summary-card"><div class="summary-value">${totalSets}</div><div class="summary-label">Підходів</div></div>
      <div class="summary-card"><div class="summary-value">${uniqueExercises.size}</div><div class="summary-label">Вправ</div></div>
    `;
  },

  renderArchiveFilter() {
    const select = document.getElementById('archive-filter');
    const splits = DB.getSplits();
    select.innerHTML = '<option value="">Усі спліти</option>' +
      splits.map(s => `<optgroup label="${s.name}">` +
        s.days.map(d => `<option value="${s.id}:${d.name}">${s.name} — ${d.name}</option>`).join('') +
      '</optgroup>').join('');
  },

  renderHeatmap() {
    const container = document.getElementById('heatmap-container');
    const workouts = DB.getWorkouts();
    const workoutMap = {};
    workouts.forEach(w => { workoutMap[w.date] = (workoutMap[w.date] || 0) + 1; });

    if (!this.calendarDate) this.calendarDate = new Date();
    const calDate = new Date(this.calendarDate);
    const year = calDate.getFullYear();
    const month = calDate.getMonth();
    const monthNames = ['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'];
    const todayStr = todayISO();

    // Build calendar grid
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Mon=0
    const daysInMonth = lastDay.getDate();
    const weekDays = ['Пн','Вт','Ср','Чт','Пт','Сб','Нд'];

    // Count workouts in current month for summary
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    const monthWorkouts = workouts.filter(w => w.date && w.date.startsWith(monthPrefix)).length;

    let html = `
      <div class="cal-nav">
        <button class="icon-btn" onclick="App.changeCalendarMonth(-1)">‹</button>
        <span class="cal-month">${monthNames[month]} ${year}</span>
        <button class="icon-btn" onclick="App.changeCalendarMonth(1)">›</button>
      </div>
      <div class="cal-grid">
    `;
    weekDays.forEach(d => html += `<div class="cal-weekday">${d}</div>`);

    for (let i = 0; i < startWeekday; i++) html += '<div class="cal-empty"></div>';

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const has = workoutMap[dateStr];
      let cls = 'cal-day';
      if (has) cls += ' has-workout';
      if (dateStr === todayStr) cls += ' today';
      if (dateStr === this.selectedArchiveDate) cls += ' selected';
      const label = has ? `${day}` : day;
      html += `<div class="${cls}" onclick="App.filterArchiveByDate('${dateStr}')" title="${has ? has + ' тренувань' : 'немає тренувань'}">${label}</div>`;
    }

    html += '</div>';
    html += `<div class="cal-legend">
      <div class="cal-legend-item"><div class="cal-legend-dot has"></div>Тренування</div>
      <div class="cal-legend-item"><div class="cal-legend-dot none"></div>Вільний день</div>
      <div class="cal-legend-item"><div class="cal-legend-dot today"></div>Сьогодні</div>
    </div>`;
    html += `<div style="font-size:0.78rem; color:var(--text-secondary); margin-bottom:16px; text-align:center;">Тренувань за місяць: <strong style="color:var(--accent);">${monthWorkouts}</strong></div>`;

    container.innerHTML = html;
  },

  // Workouts per week (Monday-start) for the last 8 weeks, plus streak.
  renderActivityChart() {
    const canvas = document.getElementById('activity-chart');
    const hintEl = document.getElementById('activity-chart-hint');
    const summaryEl = document.getElementById('activity-summary');
    if (!canvas) return;

    if (this.activityChart) {
      this.activityChart.destroy();
      this.activityChart = null;
    }

    const workouts = DB.getWorkouts();
    const pad = n => String(n).padStart(2, '0');
    const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    const now = new Date();
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

    const weeks = [];
    for (let i = 7; i >= 0; i--) {
      const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 7 * i);
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
      weeks.push({ start, end, startISO: toISO(start), endISO: toISO(end), count: 0 });
    }

    workouts.forEach(w => {
      if (!w.date) return;
      const wk = weeks.find(b => w.date >= b.startISO && w.date < b.endISO);
      if (!wk) return;
      wk.count++;
    });

    const totalCount = weeks.reduce((a, b) => a + b.count, 0);

    // Streak of consecutive weeks with at least one workout.
    // An empty current week does not break it yet.
    let streak = 0;
    for (let i = weeks.length - 1; i >= 0; i--) {
      if (weeks[i].count > 0) streak++;
      else if (i === weeks.length - 1) continue;
      else break;
    }

    if (totalCount === 0) {
      canvas.classList.add('hidden');
      hintEl.textContent = 'За останні 8 тижнів тренувань немає.';
      hintEl.classList.remove('hidden');
      summaryEl.textContent = '';
      return;
    }
    canvas.classList.remove('hidden');
    hintEl.classList.add('hidden');

    const monthShort = ['січ.', 'лют.', 'бер.', 'квіт.', 'трав.', 'черв.', 'лип.', 'серп.', 'вер.', 'жовт.', 'лист.', 'груд.'];
    const labels = weeks.map(b => `${b.start.getDate()} ${monthShort[b.start.getMonth()]}`);

    const cc = this.chartColors();
    this.activityChart = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Тренування за тиждень',
          data: weeks.map(b => b.count),
          backgroundColor: 'rgba(52,199,89,0.55)',
          borderColor: '#34c759',
          borderWidth: 1,
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { labels: { color: cc.text, font: { size: 11 } } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const n = weeks[ctx.dataIndex].count;
                return ` ${n} ${this.pluralize(n, 'тренування', 'тренування', 'тренувань')}`;
              },
            },
          },
        },
        scales: {
          x: { ticks: { color: cc.ticks, font: { size: 9 } }, grid: { color: cc.grid } },
          y: {
            beginAtZero: true,
            ticks: { color: cc.ticks, precision: 0 },
            grid: { color: cc.grid },
          },
        },
      },
    });

    const curCount = weeks[weeks.length - 1].count;
    summaryEl.innerHTML = `Цей тиждень: <strong>${curCount}</strong> ${this.pluralize(curCount, 'тренування', 'тренування', 'тренувань')} · Стрік: <strong>${streak}</strong> ${this.pluralize(streak, 'тиждень', 'тижні', 'тижнів')} поспіль`;
  },

  changeCalendarMonth(delta) {
    this.calendarDate = new Date(this.calendarDate.getFullYear(), this.calendarDate.getMonth() + delta, 1);
    this.selectedArchiveDate = null;
    this.renderHeatmap();
    this.renderArchiveList();
  },

  filterArchiveByDate(dateStr) {
    // Toggle: if same date selected, clear filter
    if (this.selectedArchiveDate === dateStr) {
      this.selectedArchiveDate = null;
    } else {
      this.selectedArchiveDate = dateStr;
    }
    this.renderHeatmap();
    this.renderArchiveList();
  },

  renderArchiveList() {
    const container = document.getElementById('archive-list');
    let workouts = [...DB.getWorkouts()].sort((a, b) => b.date.localeCompare(a.date));

    if (this.selectedArchiveDate) {
      workouts = workouts.filter(w => w.date === this.selectedArchiveDate);
    }

    if (this.archiveFilter) {
      const [splitId, dayName] = this.archiveFilter.split(':');
      workouts = workouts.filter(w => w.splitId === splitId && w.splitDay === dayName);
    }

    if (this.archiveSearch) {
      workouts = workouts.filter(w => w.exercises && w.exercises.some(e => e.name.toLowerCase().includes(this.archiveSearch)));
    }

    if (workouts.length === 0) {
      const msg = this.selectedArchiveDate
        ? `Того дня не було тренування`
        : 'Тренувань не знайдено';
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">📭</div><div class="empty-title">Пусто</div><div class="empty-text">${msg}</div></div>`;
      return;
    }

    container.innerHTML = workouts.map(w => this.renderArchiveCard(w)).join('');
    if (this._archiveEdit) this.enhanceArchiveEditDate();
  },

  renderArchiveCard(w) {
    const isEditing = this._archiveEdit && this._archiveEdit.id === w.id;
    if (isEditing) {
      const ew = this._archiveEdit.workout;
      const unit = DB.weightUnitLabel();
      const exercisesHtml = (ew.exercises || []).map((e, exIdx) => {
        let workNum = 0;
        const rows = (e.sets || []).map((s, setIdx) => {
          const isWarmup = s.warmup === true;
          if (!isWarmup) workNum++;
          const isDone = this.isSetDone(s);
          return `<div class="archive-set-row ${isWarmup ? 'warmup' : ''}">
            <button type="button" class="set-num-compact set-type-btn ${isWarmup ? 'is-warmup' : ''}" onclick="App.toggleArchiveWarmup(${exIdx}, ${setIdx})" title="${isWarmup ? 'Розминковий підхід. Натисніть, щоб зробити робочим' : 'Робочий підхід. Натисніть, щоб зробити розминковим'}">${isWarmup ? 'W' : workNum}</button>
            <input type="text" class="archive-edit-input" inputmode="decimal" placeholder="${unit}" value="${DB.toDisplayWeight(s.weight)}" oninput="App.updateArchiveSet(${exIdx}, ${setIdx}, 'weight', this.value)">
            <input type="text" class="archive-edit-input" inputmode="numeric" placeholder="повт." value="${s.reps || ''}" oninput="App.updateArchiveSet(${exIdx}, ${setIdx}, 'reps', this.value)">
            <button type="button" class="set-rir-btn ${s.rir ? 'has-value' : ''}" onclick="App.cycleArchiveRir(${exIdx}, ${setIdx}, this)" title="RIR — натисніть, щоб змінити">${s.rir ? s.rir : 'RIR'}</button>
            <button type="button" class="set-check-btn ${isDone ? 'checked' : ''}" onclick="App.toggleArchiveDone(${exIdx}, ${setIdx})" title="Виконано">✓</button>
            <button type="button" class="set-delete-btn" onclick="App.removeArchiveSet(${exIdx}, ${setIdx})" title="Видалити підхід">✕</button>
          </div>`;
        }).join('');
        return `<div class="archive-exercise-block">
          <div class="archive-exercise-head">
            <div class="archive-exercise-name">${e.name}</div>
            <button type="button" class="icon-btn" onclick="App.openArchiveExercisePicker(${exIdx})" title="Замінити вправу">↻</button>
          </div>
          ${rows}
          <button type="button" class="btn btn-sm btn-outline" onclick="App.addArchiveSet(${exIdx})">+ Підхід</button>
        </div>`;
      }).join('');

      return `
        <div class="archive-item expanded">
          <div class="archive-item-header">
            <span class="archive-item-date">${formatDate(ew.date)}</span>
            <span class="archive-item-split">${ew.splitName || ''} · ${ew.splitDay || ''}</span>
          </div>
          <div class="archive-edit" onclick="event.stopPropagation()">
            <div class="archive-edit-date-row">
              <label>Дата тренування</label>
              <input type="date" class="input input-sm archive-edit-date" value="${ew.date}" onchange="App.updateArchiveDate(this.value)">
            </div>
            ${exercisesHtml || '<div class="empty-text">У цього тренування немає вправ.</div>'}
            <div class="archive-edit-actions">
              <button type="button" class="btn btn-primary" onclick="App.saveArchiveEdit()">Зберегти</button>
              <button type="button" class="btn btn-outline" onclick="App.cancelArchiveEdit()">Скасувати</button>
            </div>
          </div>
        </div>
      `;
    }

    const exNames = w.exercises ? w.exercises.map(e => e.name).join(', ') : '';
    const exCount = w.exercises ? w.exercises.length : 0;
    const exWord = this.pluralize(exCount, 'вправа', 'вправи', 'вправ');
    const setsHtml = w.exercises ? w.exercises.map(e => {
      const setsStr = e.sets.map(s => `${s.warmup ? 'W ' : ''}${DB.toDisplayWeight(s.weight)}×${s.reps}${s.rir ? ` @${s.rir}` : ''}`).join(' / ');
      const notes = e.sets.filter(s => s.note).map(s => `<div class="archive-note">${s.note}</div>`).join('');
      const workTotal = e.sets.filter(s => !s.warmup).length;
      const doneCount = e.sets.filter(s => !s.warmup && this.isSetDone(s)).length;
      const doneBadge = doneCount > 0
        ? `<span class="archive-done-badge">✓ ${doneCount} з ${workTotal}</span>`
        : '';
      const exNote = e.note ? `<div class="archive-note">Нотатка: ${e.note}</div>` : '';
      return `
        <div class="archive-exercise-block">
          <div class="archive-exercise-name">${e.name} ${doneBadge}</div>
          <div class="archive-sets">${setsStr}</div>
          ${exNote}
          ${notes}
        </div>
      `;
    }).join('') : '';

    return `
      <div class="archive-item" onclick="this.classList.toggle('expanded')">
        <div class="archive-item-header">
          <span class="archive-item-date">${formatDate(w.date)}</span>
          <span class="archive-item-split">${w.splitName || ''} · ${w.splitDay || ''}</span>
        </div>
        <div class="archive-item-exercises">${exCount} ${exWord}: ${exNames}</div>
        <div class="archive-item-body">
          ${setsHtml}
          <div style="display:flex; gap:8px; margin-top:12px;">
            <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); App.startArchiveEdit('${w.id}')">Редагувати</button>
            <button class="btn btn-sm btn-danger-subtle" onclick="event.stopPropagation(); App.deleteWorkout('${w.id}')">Видалити</button>
          </div>
        </div>
      </div>
    `;
  },

  // --- Archive workout editing (history correction) ---
  enhanceArchiveEditDate() {
    const el = document.querySelector('.archive-edit-date');
    if (el) this.enhanceDateInput(el);
  },

  startArchiveEdit(workoutId) {
    const w = DB.getWorkoutById(workoutId);
    if (!w) return;
    this._archiveEdit = { id: workoutId, dirty: false, workout: JSON.parse(JSON.stringify(w)) };
    this.renderArchiveList();
    const card = document.querySelector('.archive-item.expanded');
    if (card) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
  },

  markArchiveDirty() {
    if (this._archiveEdit) this._archiveEdit.dirty = true;
  },

  updateArchiveDate(value) {
    if (!this._archiveEdit) return;
    this._archiveEdit.workout.date = value;
    this.markArchiveDirty();
  },

  cycleArchiveRir(exIdx, setIdx, btn) {
    const ew = this._archiveEdit && this._archiveEdit.workout;
    const set = ew && ew.exercises[exIdx] && ew.exercises[exIdx].sets[setIdx];
    if (!set) return;
    const order = ['', '0', '1', '2', '3', '4'];
    const cur = (set.rir === null || set.rir === undefined) ? '' : String(set.rir);
    const next = order[(order.indexOf(cur) + 1) % order.length];
    set.rir = next;
    this.markArchiveDirty();
    if (btn) {
      btn.textContent = next === '' ? 'RIR' : next;
      btn.classList.toggle('has-value', next !== '');
    }
  },

  updateArchiveSet(exIdx, setIdx, field, value) {
    const ew = this._archiveEdit && this._archiveEdit.workout;
    const ex = ew && ew.exercises[exIdx];
    const set = ex && ex.sets[setIdx];
    if (!set) return;
    set[field] = field === 'weight' ? DB.toStorageWeight(value) : value;
    this.markArchiveDirty();
  },

  toggleArchiveDone(exIdx, setIdx) {
    const ew = this._archiveEdit && this._archiveEdit.workout;
    const set = ew && ew.exercises[exIdx] && ew.exercises[exIdx].sets[setIdx];
    if (!set) return;
    set.done = !this.isSetDone(set);
    this.markArchiveDirty();
    this.renderArchiveList();
  },

  toggleArchiveWarmup(exIdx, setIdx) {
    const ew = this._archiveEdit && this._archiveEdit.workout;
    const set = ew && ew.exercises[exIdx] && ew.exercises[exIdx].sets[setIdx];
    if (!set) return;
    set.warmup = set.warmup !== true;
    this.markArchiveDirty();
    this.renderArchiveList();
  },

  addArchiveSet(exIdx) {
    const ew = this._archiveEdit && this._archiveEdit.workout;
    const ex = ew && ew.exercises[exIdx];
    if (!ex) return;
    if (!Array.isArray(ex.sets)) ex.sets = [];
    ex.sets.push({ weight: '', reps: '', rir: '', note: '', done: false, warmup: false });
    this.markArchiveDirty();
    this.renderArchiveList();
  },

  removeArchiveSet(exIdx, setIdx) {
    const ew = this._archiveEdit && this._archiveEdit.workout;
    const ex = ew && ew.exercises[exIdx];
    if (!ex || !ex.sets) return;
    ex.sets.splice(setIdx, 1);
    this.markArchiveDirty();
    this.renderArchiveList();
  },

  cancelArchiveEdit() {
    if (this._archiveEdit && this._archiveEdit.dirty && !confirm('Скасувати всі зміни?')) return;
    this._archiveEdit = null;
    this.renderArchiveList();
  },

  openArchiveExercisePicker(exIdx) {
    this._pickerForArchiveEdit = { exIdx };
    this.openExercisePicker(null, '');
  },

  archiveSwapExerciseConfirm(exerciseId) {
    const edit = this._archiveEdit;
    const ctx = this._pickerForArchiveEdit;
    if (!edit || !ctx) return;
    const newEx = DB.getExercises().find(e => e.id === exerciseId);
    const target = edit.workout.exercises[ctx.exIdx];
    if (!newEx || !target) return;

    const oldSets = Array.isArray(target.sets) ? target.sets : [];
    const count = Math.max(1, oldSets.length);
    target.exerciseId = newEx.id;
    target.name = newEx.name;
    target.muscleGroup = newEx.muscleGroup;
    // Same rule as live swap: keep structure (count + warmup), not results.
    target.sets = Array.from({ length: count }, (_, i) => ({
      weight: '',
      reps: '',
      rir: '',
      note: '',
      done: false,
      warmup: oldSets[i] ? oldSets[i].warmup === true : false,
    }));
    target.completed = false;
    target.note = '';

    this.markArchiveDirty();
    this.closeModal();
    this.renderArchiveList();
  },

  saveArchiveEdit() {
    const edit = this._archiveEdit;
    if (!edit) return;
    const ew = edit.workout;
    if (!DB.isISODate(ew.date)) {
      alert('Вкажи коректну дату тренування.');
      return;
    }
    // Drop exercises left without any filled/done set (only commit if valid).
    const keptExercises = (ew.exercises || []).filter(ex =>
      (ex.sets || []).some(s => s.done || s.weight || s.reps || s.rir || s.note)
    );
    if (!keptExercises.length) {
      alert('Не можна зберегти порожнє тренування. Додай підхід або скасуй редагування.');
      return;
    }
    ew.exercises = keptExercises;
    const clean = DB.normalizeWorkout(ew);
    if (!clean) {
      alert('Не вдалося зберегти тренування.');
      return;
    }
    const updated = DB.updateWorkout(edit.id, { date: clean.date, exercises: clean.exercises });
    if (!updated) {
      alert('Не вдалося зберегти зміни. Звільніть місце або зробіть резервну копію в Налаштуваннях і спробуйте ще раз.');
      return;
    }
    this._archiveEdit = null;
    this.renderArchiveTab();
    this.showToast('Тренування оновлено');
  },

  deleteWorkout(id) {
    const w = DB.getWorkoutById(id);
    const label = w
      ? [formatDate(w.date), w.splitDay].filter(Boolean).join(' · ')
      : 'це тренування';
    if (confirm(`Видалити тренування за ${label}?\nДію не можна скасувати.`)) {
      DB.deleteWorkout(id);
      this.renderArchiveTab();
    }
  },

  // === GUIDE TAB ===
  bindGuideTab() {
    document.getElementById('guide-search').addEventListener('input', (e) => {
      this.guideSearchQuery = e.target.value.toLowerCase();
      this.renderGuideExercises();
    });

    document.getElementById('btn-add-custom-exercise').addEventListener('click', () => {
      this.openAddCustomExerciseModal();
    });
  },

  getFavoriteIds() {
    const favs = DB.getSettings().favorites;
    return Array.isArray(favs) ? favs : [];
  },

  toggleGuideFavorite(exId) {
    const settings = DB.getSettings();
    const favs = Array.isArray(settings.favorites) ? [...settings.favorites] : [];
    const idx = favs.indexOf(exId);
    if (idx >= 0) favs.splice(idx, 1);
    else favs.push(exId);
    settings.favorites = favs;
    DB.saveSettings(settings);
    this.renderGuideTab();
  },

  toggleFavoritesOnly() {
    this.guideFavoritesOnly = !this.guideFavoritesOnly;
    this.renderGuideTab();
  },

  setEquipmentFilter(equipment) {
    this.guideFilterEquipment = equipment;
    this.renderGuideTab();
  },

  renderGuideTab() {
    const favorites = this.getFavoriteIds();
    const filterContainer = document.getElementById('guide-muscle-filter');
    filterContainer.innerHTML =
      `<span class="muscle-chip fav-chip ${this.guideFavoritesOnly ? 'active' : ''}" onclick="App.toggleFavoritesOnly()">★ Обране${favorites.length ? ` (${favorites.length})` : ''}</span>` +
      `<span class="muscle-chip ${this.guideFilterMuscle === '' ? 'active' : ''}" onclick="App.setMuscleFilter('')">Усі</span>` +
      MUSCLE_GROUPS.map(g => `<span class="muscle-chip ${g === this.guideFilterMuscle ? 'active' : ''}" onclick="App.setMuscleFilter('${g}')">${g}</span>`).join('');

    const eqContainer = document.getElementById('guide-equipment-filter');
    if (eqContainer) {
      const equipments = [...new Set(
        DB.getExercises().map(e => (e.equipment || '').trim()).filter(Boolean)
      )].sort((a, b) => a.localeCompare(b, 'uk'));
      eqContainer.innerHTML =
        `<span class="muscle-chip ${this.guideFilterEquipment === '' ? 'active' : ''}" onclick="App.setEquipmentFilter('')">Усе обладнання</span>` +
        equipments.map(eq => `<span class="muscle-chip ${eq === this.guideFilterEquipment ? 'active' : ''}" onclick="App.setEquipmentFilter('${eq.replace(/'/g, "\\'")}')">${eq}</span>`).join('');
    }
    this.renderGuideExercises();
  },

  setMuscleFilter(muscle) {
    this.guideFilterMuscle = muscle;
    this.renderGuideTab();
  },

  // Large guide view: tap a thumbnail to see the animation full-size.
  openGuideModal(exerciseId) {
    const ex = DB.getExercises().find(e => e.id === exerciseId);
    if (!ex) return;
    const lastPerf = DB.getLastPerformance(ex.name, ex.id);
    this.openModal(`
      <div class="modal-title">${ex.name}</div>
      <div class="guide-modal-badges">
        <span class="ex-badge muscle">${ex.muscleGroup}</span>
        <span class="ex-badge equipment">${ex.equipment}</span>
        <span class="ex-badge">${ex.difficulty}</span>
      </div>
      <div class="guide-modal-anim">${ExerciseAnimation.render(ex)}</div>
      ${lastPerf ? `<div class="last-perf" style="display:block;text-align:center;margin-top:8px">Минулого разу: ${lastPerf.setsStr} · ${formatDate(lastPerf.date)}</div>` : ''}
      ${ex.technique ? `<div class="ex-card-section"><div class="ex-card-section-title">Техніка</div><div class="ex-card-section-text">${ex.technique}</div></div>` : ''}
      ${ex.synergists && ex.synergists.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Синергісти</div><div class="ex-card-section-text">${ex.synergists.join(', ')}</div></div>` : ''}
      ${ex.alternatives && ex.alternatives.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Альтернативи</div><div class="ex-card-section-text">${ex.alternatives.join(', ')}</div></div>` : ''}
      <div class="ex-card-section"><div class="ex-card-section-title">Ціль повторів</div>
        <input type="number" class="archive-edit-input guide-goal-input" min="1" max="50" inputmode="numeric" placeholder="${this.defaultGoalReps(ex)} (типово)" value="${ex.goalReps || ''}" onchange="App.setExerciseGoal('${ex.id}', this.value)">
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="App.closeModal()">Закрити</button>
      </div>
    `);
  },

  renderGuideExercises() {
    const container = document.getElementById('guide-exercises');
    let exercises = DB.getExercises();

    if (this.guideFavoritesOnly) {
      const favs = new Set(this.getFavoriteIds());
      exercises = exercises.filter(e => favs.has(e.id));
    }
    if (this.guideFilterMuscle) exercises = exercises.filter(e => e.muscleGroup === this.guideFilterMuscle);
    if (this.guideFilterEquipment) exercises = exercises.filter(e => (e.equipment || '').trim() === this.guideFilterEquipment);
    if (this.guideSearchQuery) {
      exercises = exercises.filter(e => e.name.toLowerCase().includes(this.guideSearchQuery) || (e.technique && e.technique.toLowerCase().includes(this.guideSearchQuery)));
    }

    if (exercises.length === 0) {
      const favEmpty = this.guideFavoritesOnly && this.getFavoriteIds().length === 0;
      container.innerHTML = favEmpty
        ? '<div class="empty-state"><div class="empty-icon">☆</div><div class="empty-title">Немає обраних вправ</div><div class="empty-text">Натисни ☆ на картці вправи, щоб додати її сюди.</div></div>'
        : '<div class="empty-state"><div class="empty-icon">🔍</div><div class="empty-title">Не знайдено</div></div>';
      return;
    }

    const favSet = new Set(this.getFavoriteIds());
    container.innerHTML = exercises.map(ex => `
      <div class="ex-card" onclick="this.classList.toggle('expanded')">
        <div class="ex-card-header">
          <div class="ex-card-name">${ex.name}${ex.isCustom ? ' ✎' : ''}</div>
          <button type="button" class="guide-fav-btn ${favSet.has(ex.id) ? 'active' : ''}" onclick="event.stopPropagation(); App.toggleGuideFavorite('${ex.id}')" title="${favSet.has(ex.id) ? 'Прибрати з обраного' : 'Додати в обране'}">${favSet.has(ex.id) ? '★' : '☆'}</button>
          <div class="ex-card-meta">
            <span class="ex-badge muscle">${ex.muscleGroup}</span>
            <span class="ex-badge equipment">${ex.equipment}</span>
            <span class="ex-badge">${ex.difficulty}</span>
          </div>
        </div>
        <div class="ex-card-body">
          <div class="ex-card-anim guide-thumb" onclick="event.stopPropagation(); App.openGuideModal('${ex.id}')" title="Збільшити">${ExerciseAnimation.render(ex)}</div>
          <div class="ex-card-content">
            ${ex.synergists && ex.synergists.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Синергісти</div><div class="ex-card-section-text">${ex.synergists.join(', ')}</div></div>` : ''}
            <div class="ex-card-section"><div class="ex-card-section-title">Техніка</div><div class="ex-card-section-text">${ex.technique || '—'}</div></div>
            ${ex.alternatives && ex.alternatives.length ? `<div class="ex-card-section"><div class="ex-card-section-title">Альтернативи</div><div class="ex-card-section-text">${ex.alternatives.join(', ')}</div></div>` : ''}
            <div class="ex-card-section"><div class="ex-card-section-title">Ціль повторів</div>
              <input type="number" class="archive-edit-input guide-goal-input" min="1" max="50" inputmode="numeric" placeholder="${this.defaultGoalReps(ex)} (типово)" value="${ex.goalReps || ''}" onchange="event.stopPropagation(); App.setExerciseGoal('${ex.id}', this.value)">
            </div>
            ${ex.videoUrl ? `<div class="ex-card-section"><div class="ex-card-section-title">Відео</div><a href="${ex.videoUrl}" target="_blank" style="color:var(--accent-2); font-size:0.85rem;">▶ Дивитись</a></div>` : ''}
            ${ex.isCustom ? `<div style="margin-top:14px;"><button class="btn btn-sm btn-danger-subtle" onclick="event.stopPropagation(); App.deleteCustomExercise('${ex.id}')">Видалити вправу</button></div>` : ''}
          </div>
        </div>
      </div>
    `).join('');
  },

  openAddCustomExerciseModal() {
    // Track if we came from the exercise picker
    const pickerFilter = document.querySelector('#picker-filter .muscle-chip.active');
    const pickerVisible = !!document.getElementById('picker-list');
    if (pickerVisible) {
      const activeMuscle = pickerFilter && pickerFilter.textContent !== 'Усі' ? pickerFilter.textContent : '';
      // Determine swapIndex from the picker context
      const searchInput = document.getElementById('picker-search');
      this._pickerContext = {
        swapIndex: this._currentPickerSwapIndex ?? null,
        filterMuscle: activeMuscle,
      };
    }

    this.openModal(`
      <div class="modal-title">Нова вправа</div>
      <div class="form-col mb-16">
        <label>Назва</label>
        <input type="text" class="input" id="new-ex-name" placeholder="Напр. Жим у тренажері Hammer">
      </div>
      <div class="form-row">
        <div class="form-col">
          <label>Група м'язів</label>
          <select class="select" id="new-ex-muscle">${MUSCLE_GROUPS.map(g => `<option value="${g}">${g}</option>`).join('')}</select>
        </div>
        <div class="form-col">
          <label>Обладнання</label>
          <select class="select" id="new-ex-equipment">
            <option value="штанга">штанга</option>
            <option value="гантелі">гантелі</option>
            <option value="тренажер">тренажер</option>
            <option value="вага тіла">вага тіла</option>
          </select>
        </div>
      </div>
      <div class="form-col mb-16">
        <label>Складність</label>
        <select class="select" id="new-ex-difficulty">
          <option value="початківець">початківець</option>
          <option value="середній">середній</option>
          <option value="просунутий">просунутий</option>
        </select>
      </div>
      <div class="form-col mb-16">
        <label>Синергісти (через кому)</label>
        <input type="text" class="input" id="new-ex-synergists" placeholder="Тріцепс, Передня дельта">
      </div>
      <div class="form-col mb-16">
        <label>Техніка</label>
        <textarea class="textarea" id="new-ex-technique" placeholder="Опис техніки..."></textarea>
      </div>
      <div class="form-col mb-16">
        <label>Альтернативи (через кому)</label>
        <input type="text" class="input" id="new-ex-alternatives" placeholder="Жим гантелями, Жим у тренажері">
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="App.closeModal()">Скасувати</button>
        <button class="btn btn-primary" onclick="App.saveCustomExercise()">Додати</button>
      </div>
    `);
  },

  saveCustomExercise() {
    const name = document.getElementById('new-ex-name').value.trim();
    if (!name) { alert('Введи назву!'); return; }
    const newEx = {
      id: uid(),
      name,
      muscleGroup: document.getElementById('new-ex-muscle').value,
      equipment: document.getElementById('new-ex-equipment').value,
      difficulty: document.getElementById('new-ex-difficulty').value,
      synergists: document.getElementById('new-ex-synergists').value.split(',').map(s => s.trim()).filter(Boolean),
      technique: document.getElementById('new-ex-technique').value.trim(),
      alternatives: document.getElementById('new-ex-alternatives').value.split(',').map(s => s.trim()).filter(Boolean),
      videoUrl: '',
      isCustom: true,
    };
    DB.addExercise(newEx);
    this.closeModal();

    // If picker was open, reopen it with the new exercise visible
    if (this._pickerContext) {
      const { swapIndex, filterMuscle } = this._pickerContext;
      this.openExercisePicker(swapIndex, filterMuscle);
      this._pickerContext = null;
    } else {
      this.renderGuideTab();
    }
  },

  deleteCustomExercise(id) {
    const ex = DB.getExercises().find(e => e.id === id);
    const name = ex ? ex.name : 'цю вправу';
    if (confirm(`Видалити вправу «${name}» з довідника?\nІсторія тренувань залишиться, але вправа зникне зі списків вибору.`)) {
      DB.deleteExercise(id);
      this.renderGuideTab();
      this.renderSplitSelect();
    }
  },

  // === DATA TAB ===
  bindDataTab() {
    document.getElementById('setting-timer-enabled').addEventListener('change', (e) => {
      const settings = DB.getSettings();
      settings.timerEnabled = e.target.checked;
      DB.saveSettings(settings);
    });

    document.getElementById('setting-timer-sound').addEventListener('change', (e) => {
      const settings = DB.getSettings();
      settings.timerSound = e.target.checked;
      DB.saveSettings(settings);
    });

    document.getElementById('setting-timer-vibration').addEventListener('change', (e) => {
      const settings = DB.getSettings();
      settings.timerVibration = e.target.checked;
      DB.saveSettings(settings);
    });

    document.getElementById('setting-bodyweight').addEventListener('change', (e) => {
      const settings = DB.getSettings();
      settings.showBodyWeight = e.target.checked;
      DB.saveSettings(settings);
      this.applyBodyWeightVisibility();
    });

    document.querySelectorAll('#setting-theme-seg .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const settings = DB.getSettings();
        settings.theme = btn.dataset.value === 'light' ? 'light' : 'dark';
        DB.saveSettings(settings);
        this.applyTheme(settings.theme);
        this.syncSegControl('setting-theme-seg', settings.theme);
      });
    });

    document.querySelectorAll('#setting-units-seg .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const settings = DB.getSettings();
        settings.units = btn.dataset.value;
        DB.saveSettings(settings);
        this.syncSegControl('setting-units-seg', settings.units);
        this.refreshUnitDisplays();
      });
    });

    document.getElementById('btn-export-json').addEventListener('click', () => {
      const data = DB.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gym_backup_${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      const workouts = DB.getWorkouts();
      let csv = 'Date,Split,Day,Exercise,Set,Weight,Reps,RIR,Note,Type,ExerciseNote,Unit\n';
      workouts.forEach(w => {
        if (!w.exercises) return;
        w.exercises.forEach(ex => {
          ex.sets.forEach((s, i) => {
            csv += `"${w.date}","${w.splitName || ''}","${w.splitDay || ''}","${ex.name}",${i + 1},${DB.toDisplayWeight(s.weight)},${s.reps || ''},${s.rir || ''},"${(s.note || '').replace(/"/g, '""')}",${s.warmup ? '"warmup"' : '"workup"'},"${(ex.note || '').replace(/"/g, '""')}","${DB.getUnits()}"\n`;
          });
        });
      });
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gym_workouts_${todayISO()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('btn-import').addEventListener('click', () => {
      document.getElementById('import-file').click();
    });

    document.getElementById('import-file').addEventListener('change', (e) => {
      this.importFile(e.target.files[0]);
    });

    document.getElementById('btn-clear-all').addEventListener('click', () => {
      if (confirm('Усі дані будуть видалені! Підтвердити?')) {
        Object.values(DB.KEYS).forEach(k => localStorage.removeItem(k));
        localStorage.removeItem('gym_current_workout');
        DB.setSchemaVersion(DB.SCHEMA_VERSION);
        this.currentWorkout = null;
        this.currentDayIndex = null;
        this.selectedSplitId = null;
        initDefaultExercises();
        this.loadSettings();
        this.renderSplitSelect();
        this.renderSplitDays();
        this.renderTrainExercises();
        alert('Усі дані видалено.');
      }
    });
  },

  importFile(file) {
    if (!file) return;
    const resultEl = document.getElementById('import-result');
    const showResult = (text, isError) => {
      resultEl.textContent = text;
      resultEl.style.color = isError ? 'var(--danger)' : 'var(--accent)';
    };

    const reader = new FileReader();
    reader.onerror = () => showResult('Не вдалося прочитати файл.', true);
    reader.onload = (e) => {
      try {
        const content = e.target.result;
        if (file.name.toLowerCase().endsWith('.json')) {
          this.importJSON(content, showResult);
        } else if (file.name.toLowerCase().endsWith('.csv')) {
          this.importCSV(content, showResult);
        } else {
          showResult('Підтримуються лише файли .json та .csv.', true);
        }
      } catch (err) {
        showResult('Помилка імпорту: ' + err.message, true);
      }
    };
    reader.readAsText(file);
    // Allow selecting the same file again after an error.
    const input = document.getElementById('import-file');
    if (input) input.value = '';
  },

  importJSON(content, showResult) {
    let data;
    try {
      data = JSON.parse(content);
    } catch (err) {
      showResult('Файл пошкоджений: це не коректний JSON.', true);
      return;
    }

    // Validate everything first — stored data is only touched after confirmation.
    const prepared = DB.prepareImport(data);
    if (!prepared.ok) {
      showResult('Імпорт скасовано: ' + prepared.error, true);
      return;
    }

    const c = prepared.counts;
    const skipped = Object.values(prepared.skipped).reduce((a, b) => a + b, 0);
    const duplicates = Object.values(prepared.duplicates).reduce((a, b) => a + b, 0);
    const summary = `${c.workouts} тренувань, ${c.exercises} вправ, ${c.splits} сплітів, ${c.bodyWeight} замірів ваги`;
    const notes = [];
    if (duplicates > 0) notes.push(`дублів пропущено: ${duplicates}`);
    if (skipped > 0) notes.push(`пошкоджених записів пропущено: ${skipped}`);

    const msg = `Імпортувати бекап?\n${summary}.` +
      (notes.length ? `\n${notes.join(', ')}.` : '') +
      '\n\nПоточні дані буде замінено.';
    if (!confirm(msg)) return;

    if (!DB.applyImport(prepared)) {
      showResult('Імпорт не вдався: не вистачає місця в сховищі. Дані не змінено.', true);
      return;
    }
    this.afterImportRefresh();

    showResult(
      `Імпортовано: ${summary}.` + (notes.length ? ` ${notes.join('; ')}.` : ''),
      false
    );
  },

  importCSV(content, showResult) {
    const parseLine = (line) => {
      const out = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inQuotes) {
          if (ch === '"') {
            if (line[i + 1] === '"') { cur += '"'; i++; }
            else inQuotes = false;
          } else {
            cur += ch;
          }
        } else if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          out.push(cur);
          cur = '';
        } else if (ch !== '\r') {
          cur += ch;
        }
      }
      out.push(cur);
      return out;
    };

    const lines = content.replace(/^\ufeff/, '').split('\n').filter(l => l.trim());
    if (lines.length === 0) {
      showResult('Файл порожній.', true);
      return;
    }
    const firstCell = parseLine(lines[0])[0].trim().toLowerCase();
    if (firstCell === 'date' || firstCell === 'дата') lines.shift();

    const byWorkout = new Map();
    let skipped = 0;

    lines.forEach(line => {
      const vals = parseLine(line);
      if (vals.length < 5) { skipped++; return; }
      const [date, splitName, splitDay, exName, , weight, reps, rir, note, type, exNote, unit] = vals.map(v => String(v).trim());
      if (!DB.isISODate(date) || !exName) { skipped++; return; }

      const key = `${date}|${splitName}|${splitDay}`;
      let w = byWorkout.get(key);
      if (!w) {
        w = { id: uid(), date, splitName, splitDay, exercises: [] };
        byWorkout.set(key, w);
      }
      let ex = w.exercises.find(x => x.name === exName);
      if (!ex) {
        ex = { id: uid(), exerciseId: null, name: exName, muscleGroup: '', sets: [], note: exNote || '' };
        w.exercises.push(ex);
      }
      if (!ex.note && exNote) ex.note = exNote;
      // CSV weights may be in lbs; storage is always kg.
      const storedWeight = weight && unit === 'lbs' && Number.isFinite(parseFloat(weight))
        ? String(Math.round((parseFloat(weight) / DB.KG_TO_LB) * 10) / 10)
        : weight;
      ex.sets.push({ weight: storedWeight || '', reps: reps || '', rir: rir || '', note: note || '', done: false, warmup: type === 'warmup' });
    });

    if (byWorkout.size === 0) {
      showResult('У файлі не знайдено коректних рядків тренувань.', true);
      return;
    }

    const normalized = [];
    byWorkout.forEach(w => {
      const nw = DB.normalizeWorkout(w);
      if (nw) normalized.push(nw); else skipped++;
    });

    const incoming = DB.dedupeWorkouts(normalized);
    const existing = DB.getWorkouts();
    const knownIds = new Set(existing.map(w => w.id));
    const knownSigs = new Set(existing.map(w => DB.workoutSignature(w)));
    const toAdd = [];
    let duplicates = incoming.duplicates;

    incoming.list.forEach(w => {
      const sig = DB.workoutSignature(w);
      if (knownIds.has(w.id) || knownSigs.has(sig)) { duplicates++; return; }
      knownIds.add(w.id);
      knownSigs.add(sig);
      toAdd.push(w);
    });

    if (toAdd.length === 0) {
      showResult(
        `Нових тренувань немає — усі ${duplicates} вже є в архіві.`,
        false
      );
      return;
    }

    const notes = [];
    if (duplicates > 0) notes.push(`${duplicates} дублів пропущено`);
    if (skipped > 0) notes.push(`${skipped} пошкоджених рядків пропущено`);
    const msg = `Додати ${toAdd.length} тренувань з CSV?` +
      (notes.length ? `\n${notes.join(', ')}.` : '');
    if (!confirm(msg)) return;

    if (!DB.saveWorkouts([...existing, ...toAdd])) {
      showResult('Не вдалося зберегти тренування: не вистачає місця в сховищі.', true);
      return;
    }
    this.afterImportRefresh();
    showResult(
      `Додано ${toAdd.length} тренувань.` + (notes.length ? ` ${notes.join('; ')}.` : ''),
      false
    );
  },

  // Reset the workout UI after imported data replaced or extended the archive.
  afterImportRefresh() {
    localStorage.removeItem('gym_current_workout');
    this.currentWorkout = null;
    this.currentDayIndex = null;
    this.selectedSplitId = null;
    this.currentSplit = null;

    // Restore the base reference data without re-seeding sample workouts.
    initDefaultExercises({ seedExamples: false });

    this.loadSettings();
    this.initTrainTab();
    this.renderSplitsPage();
    this.renderArchiveTab();
    this.renderProgressTab();
    this.renderGuideTab();
  },
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
