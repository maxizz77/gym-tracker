// === EXERCISE ANIMATION ENGINE ===
// Animated SVG silhouettes with joint movement patterns and target muscle highlighting.

const ExerciseAnimation = {

  // Map exercise name keywords to movement patterns
  detectPattern(exercise) {
    const name = (exercise.name || '').toLowerCase();
    const muscle = exercise.muscleGroup || '';

    // Incline dumbbell press → dedicated detailed animation
    if (/жим.*гантел.*похил|incline.*db.*press|похил.*лаві.*гантел/.test(name)) return 'db_press_incline';

    // Flat dumbbell press
    if (/жим.*гантел.*лежач|flat.*db.*press/.test(name)) return 'db_press_flat';

    // Fly / pec deck / cable crossover → fly pattern
    if (/зведення|метелик|crossover|кросовер|fly|pec deck/.test(name)) return 'fly';

    // Biceps → curl
    if (muscle === 'Біцепс' || /біцепс|згинання рук|curl|молот/.test(name)) return 'curl';

    // Triceps → press (overhead extension uses press-down variant)
    if (muscle === 'Тріцепс' || /тріцепс|розгинання|француз|pushdown|kickback/.test(name)) return 'tricep';

    // Back → pull
    if (muscle === 'Спина' || /підтяг|тяга|pull|row|pulldown|chin/.test(name)) return 'pull';

    // Legs
    if (muscle === 'Ноги') {
      if (/присід|squat|leg press|гакк|випад|lunge/.test(name)) return 'squat';
      if (/румунськ|rdl|deadlift|станова/.test(name)) return 'rdl';
      if (/згинання ніг|leg curl|hamstring/.test(name)) return 'legcurl';
      if (/розгинання ніг|leg ext/.test(name)) return 'legext';
      if (/носки|calf/.test(name)) return 'calf';
      return 'squat';
    }

    // Shoulders
    if (muscle === 'Плечі' || /дельт|shoulder|махи|face pull|side lateral/.test(name)) {
      if (/face pull|зворотн|rear delt|метелик.*задн/.test(name)) return 'facemull';
      if (/махи|відведення|lateral|side/.test(name)) return 'lateralraise';
      return 'press';
    }

    // Chest press variations
    if (muscle === 'Груди' || /жим|press|віджим|dip|бруси/.test(name)) return 'press';

    return 'press';
  },

  // Target muscle region for highlighting
  getMuscleRegion(pattern, muscle) {
    const regions = {
      'Груди': 'muscle-chest',
      'Біцепс': 'muscle-biceps',
      'Спина': 'muscle-back',
      'Тріцепс': 'muscle-triceps',
      'Ноги': 'muscle-legs',
      'Плечі': 'muscle-shoulders',
    };
    return regions[muscle] || regions['Груди'];
  },

  // Generate the SVG element for an exercise
  render(exercise) {
    const pattern = this.detectPattern(exercise);
    const muscleClass = this.getMuscleRegion(pattern, exercise.muscleGroup);

    // Detailed scenes for dumbbell press variations
    if (pattern === 'db_press_incline' || pattern === 'db_press_flat') {
      return this.renderDumbbellPress(pattern, muscleClass);
    }

    return `
      <div class="ex-anim" data-pattern="${pattern}">
        <svg class="ex-anim-svg" viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg">
          ${this.buildBody(muscleClass)}
        </svg>
        <div class="ex-anim-label">${this.patternLabel(pattern)}</div>
      </div>
    `;
  },

  // === DETAILED DUMBBELL PRESS SCENE ===
  // Person lying on a bench (incline or flat), pressing dumbbells up and down.
  // Arms animate through full press ROM: extension (top) → flexion (bottom).
  renderDumbbellPress(pattern, muscleClass) {
    const incline = pattern === 'db_press_incline';
    // Bench angle: incline = 45°, flat = ~15°
    const benchAngle = incline ? 45 : 15;

    return `
      <div class="ex-anim ex-anim-detailed" data-pattern="${pattern}">
        <svg class="ex-anim-svg" viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg">
          ${this.buildDumbbellPressScene(muscleClass, incline)}
        </svg>
        <div class="ex-anim-label">${this.patternLabel(pattern)}</div>
      </div>
    `;
  },

  buildDumbbellPressScene(muscleClass, incline) {
    // Simplified side-view scene:
    // Person lies on bench. We draw the body already rotated so no parent transform needed.
    // Arms are separate groups that animate via CSS.
    // Coordinates are pre-computed for incline (45°) and flat (15°) bench angles.

    if (incline) {
      // === INCLINE 45° BENCH ===
      // Bench from (16,130) to (88,52) — angle ~45°
      return `
        <!-- Bench frame -->
        <path d="M16,130 L88,52" class="db-bench"/>
        <line x1="22" y1="124" x2="22" y2="150" class="db-bench-leg"/>
        <line x1="82" y1="56" x2="82" y2="86" class="db-bench-leg"/>
        <!-- Bench pad -->
        <path d="M14,134 L90,48 L94,52 L18,138 Z" class="db-bench-pad"/>

        <!-- Hips -->
        <ellipse cx="24" cy="126" rx="7" ry="5" class="ex-body-part"/>
        <!-- Legs to floor -->
        <line x1="24" y1="126" x2="20" y2="152" class="ex-limb ex-thigh"/>
        <line x1="20" y1="152" x2="14" y2="155" class="ex-limb ex-shin"/>
        <line x1="14" y1="155" x2="8" y2="155" class="ex-limb ex-foot"/>

        <!-- Torso (pre-rotated along bench) -->
        <path d="M24,126 L74,78 Q78,74 76,70 L28,118 Q24,122 24,126 Z" class="ex-body-part ${muscleClass}"/>

        <!-- Chest highlight (upper portion) -->
        <ellipse cx="60" cy="88" rx="13" ry="7" class="ex-muscle-glow ${muscleClass}"/>

        <!-- Head -->
        <circle cx="80" cy="72" r="6" class="ex-body-part"/>

        <!-- Shoulders -->
        <circle cx="72" cy="78" r="3" class="ex-joint"/>
        <circle cx="60" cy="90" r="3" class="ex-joint"/>

        <!-- === RIGHT ARM (viewer right, near head) === -->
        <g class="db-arm-right">
          <line x1="72" y1="78" x2="72" y2="60" class="ex-limb ex-upper-arm"/>
          <circle cx="72" cy="60" r="2.5" class="ex-joint"/>
          <g class="db-forearm-right">
            <line x1="72" y1="60" x2="72" y2="44" class="ex-limb ex-forearm"/>
            <!-- Dumbbell -->
            <rect x="68" y="36" width="8" height="5" rx="2" class="db-dumbbell"/>
            <rect x="66" y="34" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
            <rect x="75" y="34" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
          </g>
        </g>

        <!-- === LEFT ARM (viewer left, lower) === -->
        <g class="db-arm-left">
          <line x1="60" y1="90" x2="60" y2="72" class="ex-limb ex-upper-arm"/>
          <circle cx="60" cy="72" r="2.5" class="ex-joint"/>
          <g class="db-forearm-left">
            <line x1="60" y1="72" x2="60" y2="56" class="ex-limb ex-forearm"/>
            <!-- Dumbbell -->
            <rect x="56" y="48" width="8" height="5" rx="2" class="db-dumbbell"/>
            <rect x="54" y="46" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
            <rect x="63" y="46" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
          </g>
        </g>
      `;
    }

    // === FLAT BENCH (~15°) ===
    return `
      <!-- Bench frame -->
      <path d="M16,132 L106,98" class="db-bench"/>
      <line x1="22" y1="128" x2="22" y2="152" class="db-bench-leg"/>
      <line x1="100" y1="94" x2="100" y2="120" class="db-bench-leg"/>
      <!-- Bench pad -->
      <path d="M14,136 L108,94 L112,98 L18,140 Z" class="db-bench-pad"/>

      <!-- Hips -->
      <ellipse cx="24" cy="130" rx="7" ry="5" class="ex-body-part"/>
      <!-- Legs -->
      <line x1="24" y1="130" x2="20" y2="154" class="ex-limb ex-thigh"/>
      <line x1="20" y1="154" x2="14" y2="156" class="ex-limb ex-shin"/>
      <line x1="14" y1="156" x2="8" y2="156" class="ex-limb ex-foot"/>

      <!-- Torso (nearly horizontal) -->
      <path d="M24,130 L92,112 Q96,110 94,106 L26,124 Q22,126 24,130 Z" class="ex-body-part ${muscleClass}"/>

      <!-- Chest highlight -->
      <ellipse cx="60" cy="118" rx="16" ry="6" class="ex-muscle-glow ${muscleClass}"/>

      <!-- Head -->
      <circle cx="98" cy="108" r="6" class="ex-body-part"/>

      <!-- Shoulders -->
      <circle cx="90" cy="112" r="3" class="ex-joint"/>
      <circle cx="74" cy="118" r="3" class="ex-joint"/>

      <!-- === RIGHT ARM (viewer right, near head) === -->
      <g class="db-arm-right">
        <line x1="90" y1="112" x2="90" y2="94" class="ex-limb ex-upper-arm"/>
        <circle cx="90" cy="94" r="2.5" class="ex-joint"/>
        <g class="db-forearm-right">
          <line x1="90" y1="94" x2="90" y2="76" class="ex-limb ex-forearm"/>
          <rect x="86" y="68" width="8" height="5" rx="2" class="db-dumbbell"/>
          <rect x="84" y="66" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
          <rect x="93" y="66" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
        </g>
      </g>

      <!-- === LEFT ARM === -->
      <g class="db-arm-left">
        <line x1="74" y1="118" x2="74" y2="100" class="ex-limb ex-upper-arm"/>
        <circle cx="74" cy="100" r="2.5" class="ex-joint"/>
        <g class="db-forearm-left">
          <line x1="74" y1="100" x2="74" y2="82" class="ex-limb ex-forearm"/>
          <rect x="70" y="74" width="8" height="5" rx="2" class="db-dumbbell"/>
          <rect x="68" y="72" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
          <rect x="77" y="72" width="3" height="9" rx="1" class="db-dumbbell-plate"/>
        </g>
      </g>
    `;
  },

  patternLabel(pattern) {
    const labels = {
      press: 'Жим',
      pull: 'Тяга',
      curl: 'Згинання',
      tricep: 'Розгинання',
      fly: 'Зведення',
      squat: 'Присід',
      rdl: 'Тяга',
      legcurl: 'Згинання ніг',
      legext: 'Розгинання ніг',
      calf: 'Підйом на носки',
      lateralraise: 'Відведення',
      facemull: 'Тяга до обличчя',
      db_press_incline: 'Жим гантелей 45°',
      db_press_flat: 'Жим гантелей',
    };
    return labels[pattern] || 'Жим';
  },

  // Build the SVG body with highlighted muscle and animated joints
  buildBody(muscleClass) {
    // The body is drawn facing the viewer. Joints use CSS animation classes.
    // Each pattern gets specific animated segments via data-pattern on parent.
    return `
      <!-- Head -->
      <circle cx="60" cy="18" r="9" class="ex-body-part"/>

      <!-- Neck -->
      <rect x="57" y="25" width="6" height="6" class="ex-body-part" rx="2"/>

      <!-- Torso -->
      <path d="M44,32 Q60,30 76,32 L74,68 Q60,70 46,68 Z" class="ex-body-part ${muscleClass}"/>

      <!-- Highlighted muscle overlay -->
      <ellipse cx="60" cy="42" rx="16" ry="10" class="ex-muscle-glow ${muscleClass}"/>

      <!-- Hips -->
      <path d="M46,66 Q60,70 74,66 L72,78 Q60,80 48,78 Z" class="ex-body-part"/>

      <!-- === ARMS === -->
      <!-- Left upper arm -->
      <g class="ex-arm-left">
        <line x1="46" y1="36" x2="38" y2="58" class="ex-limb ex-upper-arm"/>
        <!-- Left forearm -->
        <g class="ex-forearm-left">
          <line x1="38" y1="58" x2="34" y2="78" class="ex-limb ex-forearm"/>
        </g>
      </g>

      <!-- Right upper arm -->
      <g class="ex-arm-right">
        <line x1="74" y1="36" x2="82" y2="58" class="ex-limb ex-upper-arm"/>
        <!-- Right forearm -->
        <g class="ex-forearm-right">
          <line x1="82" y1="58" x2="86" y2="78" class="ex-limb ex-forearm"/>
        </g>
      </g>

      <!-- === LEGS === -->
      <!-- Left thigh -->
      <g class="ex-leg-left">
        <line x1="52" y1="76" x2="50" y2="110" class="ex-limb ex-thigh"/>
        <!-- Left shin -->
        <g class="ex-shin-left">
          <line x1="50" y1="110" x2="49" y2="140" class="ex-limb ex-shin"/>
          <!-- Left foot -->
          <g class="ex-foot-left">
            <line x1="49" y1="140" x2="42" y2="142" class="ex-limb ex-foot"/>
          </g>
        </g>
      </g>

      <!-- Right thigh -->
      <g class="ex-leg-right">
        <line x1="68" y1="76" x2="70" y2="110" class="ex-limb ex-thigh"/>
        <!-- Right shin -->
        <g class="ex-shin-right">
          <line x1="70" y1="110" x2="71" y2="140" class="ex-limb ex-shin"/>
          <!-- Right foot -->
          <g class="ex-foot-right">
            <line x1="71" y1="140" x2="78" y2="142" class="ex-limb ex-foot"/>
          </g>
        </g>
      </g>

      <!-- Joint dots -->
      <circle cx="38" cy="58" r="2.5" class="ex-joint"/>
      <circle cx="82" cy="58" r="2.5" class="ex-joint"/>
      <circle cx="34" cy="78" r="2" class="ex-joint"/>
      <circle cx="86" cy="78" r="2" class="ex-joint"/>
      <circle cx="50" cy="110" r="2.5" class="ex-joint"/>
      <circle cx="70" cy="110" r="2.5" class="ex-joint"/>
    `;
  },
};
