// === EXERCISE ILLUSTRATIONS v3 ===
// Two-frame exercise illustrations (start / peak contraction) from the
// Everkinetic database — black line art on a white plate, cross-faded in CSS
// so the movement reads without any timers or extra libraries.
//
// Illustrations: Everkinetic (everkinetic.com), CC BY-SA 4.0.
// Local copies live in assets/exa/<slug>-1.png / -2.png (cropped, 4-level
// grayscale, max side 300 px — ~7 KB per file).
//
// Adding a new exercise: add its id → slug mapping to EXA_BY_ID, or a name
// rule to EXA_RULES for user-created exercises. Unknown exercises fall back
// to a scene of their muscle group.

const EXA_IMG_BASE = 'assets/exa/';

// Slugs upgraded to realistic dark-studio anatomical illustrations (.jpg).
// Remaining slugs keep their legacy .png line-art plates until upgraded.
const EXA_REALISTIC = new Set([
  'bench-press',
  'bench-press-dumbbell',
  'dumbbell-incline-bench-press',
  'incline-bench-press',
  'cable-crossover',
  'butterfly-machine',
]);

// Slug → Ukrainian movement name shown under the illustration.
const EXA_LABELS = {
  'dumbbell-incline-bench-press': 'Жим гантелей на похилій',
  'incline-bench-press': 'Жим штанги на похилій',
  'bench-press': 'Жим лежачи',
  'bench-press-dumbbell': 'Жим гантелей лежачи',
  'machine-bench-press': 'Жим у тренажері',
  'chest-dips': 'Віджимання на брусах',
  'cable-crossover': 'Зведення в кросовері',
  'butterfly-machine': 'Зведення в «Метелику»',
  'ez-bar-curl-with-barbell': 'Підйом EZ-грифа',
  'biceps-curls-with-barbell': 'Підйом штанги на біцепс',
  'standing-one-arm-curl-over-incline-bench-with-dumbbell': 'Згинання на похилій',
  'seated-biceps-curl-with-dumbbell': 'Згинання з гантелями',
  'biceps-hammer-curl-with-dumbbell': '«Молотки»',
  'pull-ups': 'Підтягування',
  'wide-grip-lat-pull-down': 'Тяга верхнього блоку',
  'rear-deltoid-row-dumbbell': 'Тяга гантелі в упорі',
  'reverse-grips-bent-over-barbell-rows': 'Тяга штанги в нахилі',
  'seated-cable-rows': 'Горизонтальна тяга',
  'smith-machine-rear-deltoid-row': 'Тяга в тренажері',
  'lying-triceps-press-with-barbell': 'Французький жим',
  'standing-overhead-triceps-extension-with-barbell': 'Розгинання з-за голови',
  'standing-triceps-extension': 'Розгинання з гантеллю',
  'triceps-pushdown-with-rope-and-cable': 'Розгинання на блоці',
  'triceps-pushdown-with-v-bar-and-cable': 'Розгинання на блоці',
  'close-grip-barbell-bench-press': 'Жим вузьким хватом',
  'barbell-squat': 'Присідання',
  'hack-squat-machine': 'Гакк-присідання',
  'leg-press': 'Жим ногами',
  'rear-lunges-with-dumbbell': 'Випади з гантелями',
  'romanian-dead-lift': 'Румунська тяга',
  'dumbbell-dead-lifts': 'Тяга з гантелями',
  'leg-extensions': 'Розгинання ніг',
  'seated-leg-curl': 'Згинання ніг сидячи',
  'lying-leg-curl-machine': 'Згинання ніг лежачи',
  'lateral-dumbbell-raises': 'Махи в сторони',
  'front-cable-raises': 'Відведення в кросовері',
  'bent-over-lateral-cable-raises': 'Тяга до обличчя',
  'seated-rear-lateral-cable-raise': 'Задня дельта',
  'standing-calf-raises-using-machine': 'Підйоми на носки',
  'seated-calf-raise-with-barbell': 'Носки сидячи',
};

// Default exercise id → illustration slug.
const EXA_BY_ID = {
  ex_incline_db_press_30: 'dumbbell-incline-bench-press',
  ex_incline_barbell_press_30: 'incline-bench-press',
  ex_flat_barbell_press: 'bench-press',
  ex_flat_db_press: 'bench-press-dumbbell',
  ex_chest_press_machine: 'machine-bench-press',
  ex_dips_chest: 'chest-dips',
  ex_cable_fly: 'cable-crossover',
  ex_pec_deck: 'butterfly-machine',
  ex_ez_bar_curl: 'ez-bar-curl-with-barbell',
  ex_straight_bar_curl: 'biceps-curls-with-barbell',
  ex_incline_db_curl: 'standing-one-arm-curl-over-incline-bench-with-dumbbell',
  ex_db_curl_sitting: 'seated-biceps-curl-with-dumbbell',
  ex_hammer_curl: 'biceps-hammer-curl-with-dumbbell',
  ex_pullups: 'pull-ups',
  ex_lat_pulldown: 'wide-grip-lat-pull-down',
  ex_one_arm_db_row: 'rear-deltoid-row-dumbbell',
  ex_barbell_row: 'reverse-grips-bent-over-barbell-rows',
  ex_seated_cable_row: 'seated-cable-rows',
  ex_hammer_row: 'smith-machine-rear-deltoid-row',
  ex_skullcrusher_ez: 'lying-triceps-press-with-barbell',
  ex_overhead_cable_tricep: 'standing-overhead-triceps-extension-with-barbell',
  ex_overhead_db_tricep: 'standing-triceps-extension',
  ex_tricep_pushdown_rope: 'triceps-pushdown-with-rope-and-cable',
  ex_tricep_pushdown_bar: 'triceps-pushdown-with-v-bar-and-cable',
  ex_close_grip_bench: 'close-grip-barbell-bench-press',
  ex_squat: 'barbell-squat',
  ex_hack_squat: 'hack-squat-machine',
  ex_leg_press: 'leg-press',
  ex_bulgarian_split_squat: 'rear-lunges-with-dumbbell',
  ex_rdl_barbell: 'romanian-dead-lift',
  ex_rdl_db: 'dumbbell-dead-lifts',
  ex_leg_extension: 'leg-extensions',
  ex_leg_curl_seated: 'seated-leg-curl',
  ex_leg_curl_lying: 'lying-leg-curl-machine',
  ex_lateral_raise: 'lateral-dumbbell-raises',
  ex_cable_lateral_raise: 'front-cable-raises',
  ex_face_pull: 'bent-over-lateral-cable-raises',
  ex_reverse_pec_deck: 'seated-rear-lateral-cable-raise',
  ex_calf_raise_standing: 'standing-calf-raises-using-machine',
  ex_calf_raise_seated: 'seated-calf-raise-with-barbell',
};

// User-created exercises: match the Ukrainian name (and equipment if needed).
const EXA_RULES = [
  [/похил.*жим|жим.*похил|incline/, /гантел/, 'dumbbell-incline-bench-press'],
  [/похил.*жим|жим.*похил|incline/, null, 'incline-bench-press'],
  [/жим.*гантел|гантел.*жим/, /похил/, 'dumbbell-incline-bench-press'],
  [/жим.*гантел|гантел.*жим/, null, 'bench-press-dumbbell'],
  [/жим.*лежачи|bench.*press/, null, 'bench-press'],
  [/брус|dips/, null, 'chest-dips'],
  [/кросовер|rossover/, null, 'cable-crossover'],
  [/метелик|pec.?deck/, null, 'butterfly-machine'],
  [/молот|hammer/, null, 'biceps-hammer-curl-with-dumbbell'],
  [/ez|EZ/, null, 'ez-bar-curl-with-barbell'],
  [/похил.*біцепс|біцепс.*похил/, null, 'standing-one-arm-curl-over-incline-bench-with-dumbbell'],
  [/згинання.*біцепс|біцепс|curl/, null, 'biceps-curls-with-barbell'],
  [/підтяг|pull.?up/, null, 'pull-ups'],
  [/верхнь.*блок|лат|pull.?down/, null, 'wide-grip-lat-pull-down'],
  [/горизонт.*тяга|seated.*row/, null, 'seated-cable-rows'],
  [/тяга.*гантел|row/, /гантел/, 'rear-deltoid-row-dumbbell'],
  [/тяга|row/, null, 'reverse-grips-bent-over-barbell-rows'],
  [/француз|skull/, null, 'lying-triceps-press-with-barbell'],
  [/з.?за голови|overhead.?tri|overhead.*extension/, /гантел/, 'standing-triceps-extension'],
  [/з.?за голови|overhead/, null, 'standing-overhead-triceps-extension-with-barbell'],
  [/розгинання|pushdown|трицепс.*блоц/, null, 'triceps-pushdown-with-rope-and-cable'],
  [/вузьк|close.?grip/, null, 'close-grip-barbell-bench-press'],
  [/гакк|hack/, null, 'hack-squat-machine'],
  [/жим.*ног|leg.?press/, null, 'leg-press'],
  [/випад|lunge/, null, 'rear-lunges-with-dumbbell'],
  [/румун|rdl|deadlift|станова/, /гантел/, 'dumbbell-dead-lifts'],
  [/румун|rdl|deadlift|станова/, null, 'romanian-dead-lift'],
  [/розгинання.*ніг|leg.?ext/, null, 'leg-extensions'],
  [/згинання.*ніг.*сид|seated.*leg.?curl/, null, 'seated-leg-curl'],
  [/згинання.*ніг|leg.?curl/, null, 'lying-leg-curl-machine'],
  [/присідан|squat/, null, 'barbell-squat'],
  [/носок|носоч|calf/, /сид/, 'seated-calf-raise-with-barbell'],
  [/носок|носоч|calf/, null, 'standing-calf-raises-using-machine'],
  [/мах.*сторон|lateral/, null, 'lateral-dumbbell-raises'],
  [/обличч|face.?pull/, null, 'bent-over-lateral-cable-raises'],
  [/задн.*дельт|rear.*delt|reverse.*pec/, null, 'seated-rear-lateral-cable-raise'],
  [/відведення.*кросовер|cable.*raise/, null, 'front-cable-raises'],
];

// Last resort: a representative illustration for the muscle group.
const EXA_GROUP = {
  'Груди': 'bench-press',
  'Спина': 'seated-cable-rows',
  'Плечі': 'lateral-dumbbell-raises',
  'Біцепс': 'biceps-curls-with-barbell',
  'Тріцепс': 'triceps-pushdown-with-rope-and-cable',
  'Ноги': 'barbell-squat',
};

// 60 fps layered WebGL morph configs for upgraded exercises.
const EXA_MORPH = {
  'bench-press': {
    bgWeight(u, v) {
      // Softly blend between upper-clean F2 and lower-clean F1 so rack/body stay 100% rigid
      const splitV = 0.50 - 0.24 * u;
      let w2 = Math.max(0, Math.min(1, (splitV + 0.025 - v) / 0.05));
      if (u > 0.55 && u < 0.65 && v < 0.43) w2 = Math.max(w2, Math.min(1, (0.43 - v) / 0.035));
      if (u > 0.28 && u < 0.37 && v < 0.47) w2 = Math.max(w2, Math.min(1, (0.47 - v) / 0.035));
      return w2;
    },
    solidSky: (u, v) => (u > 0.67 && v < 0.43),
    lockRack: (u, v) => (u > 0.16 && u < 0.22 && v > 0.23 && v < 0.66) || (u > 0.56 && u < 0.60 && v > 0.13 && v < 0.39),
    suppressChestNoise: (u, v) => (u > 0.41 && u < 0.55 && v > 0.45 && v < 0.56),
    landmarks: [
      { p1: [0.36, 0.45], p2: [0.36, 0.45], r: 0.05 },
      { p1: [0.56, 0.41], p2: [0.56, 0.41], r: 0.05 },
      { p1: [0.46, 0.49], p2: [0.46, 0.49], r: 0.07 },
      { p1: [0.43, 0.42], p2: [0.43, 0.42], r: 0.06 },
      { p1: [0.06, 0.43], p2: [0.06, 0.58], r: 0.13 },
      { p1: [0.21, 0.39], p2: [0.24, 0.53], r: 0.13 },
      { p1: [0.33, 0.35], p2: [0.35, 0.49], r: 0.11 },
      { p1: [0.48, 0.30], p2: [0.50, 0.44], r: 0.11 },
      { p1: [0.62, 0.26], p2: [0.64, 0.40], r: 0.11 },
      { p1: [0.74, 0.23], p2: [0.77, 0.36], r: 0.13 },
      { p1: [0.84, 0.20], p2: [0.86, 0.33], r: 0.13 },
      { p1: [0.34, 0.46], p2: [0.36, 0.59], r: 0.09 },
      { p1: [0.61, 0.36], p2: [0.66, 0.48], r: 0.09 },
    ],
  },
  'dumbbell-incline-bench-press': {
    bgWeight(u, v) {
      let w2 = 0;
      if (u > 0.42 && u < 0.56 && v < 0.33) w2 = Math.max(w2, Math.min(1, (0.33 - v) / 0.03));
      if (u > 0.64 && u < 0.78 && v < 0.32) w2 = Math.max(w2, Math.min(1, (0.32 - v) / 0.03));
      return w2;
    },
    solidSky: (u, v) => (v < 0.22),
    suppressChestNoise: (u, v) => (u > 0.49 && u < 0.65 && v > 0.34 && v < 0.46),
    landmarks: [
      { p1: [0.48, 0.36], p2: [0.48, 0.36], r: 0.05 },
      { p1: [0.69, 0.38], p2: [0.69, 0.38], r: 0.05 },
      { p1: [0.63, 0.31], p2: [0.63, 0.31], r: 0.06 },
      { p1: [0.55, 0.41], p2: [0.55, 0.41], r: 0.07 },
      { p1: [0.49, 0.13], p2: [0.40, 0.27], r: 0.12 },
      { p1: [0.48, 0.27], p2: [0.41, 0.39], r: 0.08 },
      { p1: [0.71, 0.18], p2: [0.79, 0.37], r: 0.12 },
      { p1: [0.72, 0.31], p2: [0.78, 0.48], r: 0.08 },
    ],
  },
  'cable-crossover': {
    bgWeight(u, v) {
      let w2 = 0;
      if (u > 0.15 && u < 0.34 && v > 0.24 && v < 0.42) {
        const edge = Math.min((u - 0.15) / 0.03, (0.34 - u) / 0.03, (v - 0.24) / 0.03, (0.42 - v) / 0.03);
        w2 = Math.max(w2, Math.min(1, edge));
      }
      if (u > 0.50 && u < 0.75 && v > 0.21 && v < 0.40) {
        const edge = Math.min((u - 0.50) / 0.03, (0.75 - u) / 0.03, (v - 0.21) / 0.03, (0.40 - v) / 0.03);
        w2 = Math.max(w2, Math.min(1, edge));
      }
      return w2;
    },
    lockRack: (u, v) => (u < 0.14 || u > 0.85),
    suppressChestNoise: (u, v) => ((u > 0.36 && u < 0.47 && v > 0.24 && v < 0.36) || v > 0.55),
    landmarks: [
      { p1: [0.41, 0.31], p2: [0.41, 0.31], r: 0.06 },
      { p1: [0.35, 0.37], p2: [0.35, 0.37], r: 0.05 },
      { p1: [0.49, 0.36], p2: [0.49, 0.36], r: 0.05 },
      { p1: [0.42, 0.52], p2: [0.42, 0.52], r: 0.07 },
      { p1: [0.12, 0.30], p2: [0.12, 0.30], r: 0.07 },
      { p1: [0.86, 0.30], p2: [0.86, 0.30], r: 0.07 },
      { p1: [0.20, 0.32], p2: [0.35, 0.49], r: 0.11 },
      { p1: [0.27, 0.35], p2: [0.40, 0.45], r: 0.08 },
      { p1: [0.69, 0.29], p2: [0.43, 0.49], r: 0.12 },
      { p1: [0.60, 0.34], p2: [0.51, 0.45], r: 0.09 },
      { p1: [0.18, 0.46], p2: [0.18, 0.42], r: 0.06 },
      { p1: [0.80, 0.54], p2: [0.80, 0.48], r: 0.06 },
    ],
  },
  'butterfly-machine': {
    bgWeight(u, v) {
      let w2 = 0;
      if (u < 0.36 && v > 0.14 && v < 0.52) {
        const edge = Math.min((0.36 - u) / 0.03, (v - 0.14) / 0.03, (0.52 - v) / 0.03);
        w2 = Math.max(w2, Math.min(1, edge));
      }
      if (u > 0.73 && v > 0.14 && v < 0.52) {
        const edge = Math.min((u - 0.73) / 0.03, (v - 0.14) / 0.03, (0.52 - v) / 0.03);
        w2 = Math.max(w2, Math.min(1, edge));
      }
      return w2;
    },
    lockRack: (u, v) => (u > 0.14 && u < 0.35 && v > 0.52) || (u > 0.40 && u < 0.62 && v < 0.16),
    suppressChestNoise: (u, v) => ((u > 0.44 && u < 0.57 && v > 0.24 && v < 0.36) || v > 0.53),
    landmarks: [
      { p1: [0.50, 0.30], p2: [0.50, 0.30], r: 0.06 },
      { p1: [0.51, 0.41], p2: [0.51, 0.41], r: 0.06 },
      { p1: [0.38, 0.39], p2: [0.38, 0.39], r: 0.05 },
      { p1: [0.62, 0.40], p2: [0.62, 0.40], r: 0.05 },
      { p1: [0.52, 0.52], p2: [0.52, 0.52], r: 0.07 },
      { p1: [0.41, 0.13], p2: [0.41, 0.13], r: 0.06 },
      { p1: [0.61, 0.13], p2: [0.61, 0.13], r: 0.06 },
      { p1: [0.10, 0.45], p2: [0.61, 0.44], r: 0.13 },
      { p1: [0.24, 0.42], p2: [0.47, 0.45], r: 0.10 },
      { p1: [0.11, 0.27], p2: [0.61, 0.28], r: 0.12 },
      { p1: [0.88, 0.45], p2: [0.71, 0.45], r: 0.12 },
      { p1: [0.75, 0.42], p2: [0.69, 0.45], r: 0.08 },
      { p1: [0.87, 0.29], p2: [0.71, 0.28], r: 0.10 },
    ],
  },
  'barbell-squat': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.40, 0.13], p2: [0.40, 0.26], r: 0.06 },
      { p1: [0.17, 0.20], p2: [0.17, 0.30], r: 0.13 },
      { p1: [0.82, 0.20], p2: [0.82, 0.30], r: 0.13 },
      { p1: [0.34, 0.24], p2: [0.34, 0.34], r: 0.08 },
      { p1: [0.60, 0.24], p2: [0.60, 0.34], r: 0.08 },
      { p1: [0.36, 0.47], p2: [0.33, 0.50], r: 0.08 },
      { p1: [0.54, 0.47], p2: [0.57, 0.50], r: 0.08 },
      { p1: [0.37, 0.66], p2: [0.27, 0.60], r: 0.09 },
      { p1: [0.56, 0.66], p2: [0.65, 0.60], r: 0.09 },
      { p1: [0.34, 0.92], p2: [0.34, 0.92], r: 0.06 },
      { p1: [0.55, 0.92], p2: [0.55, 0.92], r: 0.06 },
    ],
  },
  'wide-grip-lat-pull-down': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.30], p2: [0.50, 0.38], r: 0.06 },
      { p1: [0.06, 0.44], p2: [0.03, 0.21], r: 0.10 },
      { p1: [0.94, 0.41], p2: [0.97, 0.18], r: 0.10 },
      { p1: [0.16, 0.40], p2: [0.16, 0.20], r: 0.08 },
      { p1: [0.85, 0.38], p2: [0.85, 0.17], r: 0.08 },
      { p1: [0.14, 0.55], p2: [0.24, 0.36], r: 0.09 },
      { p1: [0.86, 0.52], p2: [0.78, 0.34], r: 0.09 },
      { p1: [0.50, 0.62], p2: [0.50, 0.62], r: 0.07 },
    ],
  },
  'reverse-grips-bent-over-barbell-rows': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.38, 0.11], p2: [0.36, 0.13], r: 0.06 },
      { p1: [0.16, 0.57], p2: [0.13, 0.38], r: 0.13 },
      { p1: [0.78, 0.70], p2: [0.80, 0.52], r: 0.13 },
      { p1: [0.32, 0.63], p2: [0.33, 0.42], r: 0.08 },
      { p1: [0.56, 0.70], p2: [0.58, 0.50], r: 0.08 },
      { p1: [0.52, 0.30], p2: [0.54, 0.32], r: 0.07 },
      { p1: [0.66, 0.38], p2: [0.66, 0.42], r: 0.07 },
      { p1: [0.44, 0.60], p2: [0.42, 0.62], r: 0.07 },
      { p1: [0.62, 0.62], p2: [0.60, 0.64], r: 0.07 },
    ],
  },
  'seated-cable-rows': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.13, 0.16], p2: [0.13, 0.20], r: 0.06 },
      { p1: [0.14, 0.28], p2: [0.14, 0.30], r: 0.06 },
      { p1: [0.30, 0.40], p2: [0.50, 0.42], r: 0.09 },
      { p1: [0.22, 0.44], p2: [0.36, 0.42], r: 0.08 },
      { p1: [0.20, 0.60], p2: [0.20, 0.60], r: 0.07 },
      { p1: [0.42, 0.60], p2: [0.44, 0.60], r: 0.07 },
      { p1: [0.68, 0.68], p2: [0.68, 0.68], r: 0.07 },
    ],
  },
  'pull-ups': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.48, 0.26], p2: [0.47, 0.17], r: 0.06 },
      { p1: [0.18, 0.14], p2: [0.18, 0.21], r: 0.06 },
      { p1: [0.80, 0.11], p2: [0.79, 0.19], r: 0.06 },
      { p1: [0.27, 0.30], p2: [0.16, 0.36], r: 0.09 },
      { p1: [0.72, 0.28], p2: [0.84, 0.34], r: 0.09 },
      { p1: [0.48, 0.60], p2: [0.48, 0.56], r: 0.08 },
      { p1: [0.52, 0.85], p2: [0.52, 0.82], r: 0.07 },
    ],
  },
  'bench-press-dumbbell': {
    // Calibrated 2-layer WebGL morph matching dumbbell-incline-bench-press /
    // bench-press: continuous smooth travel, pixel-measured dumbbell/elbow
    // landmarks, clean dark studio base without layered backward-warp snapping.
    bgWeight(u, v) {
      let w2 = 0;
      if (u > 0.14 && u < 0.38 && v < 0.39) w2 = Math.max(w2, Math.min(1, (0.39 - v) / 0.04));
      if (u > 0.37 && u < 0.60 && v < 0.34) w2 = Math.max(w2, Math.min(1, (0.34 - v) / 0.04));
      return w2;
    },
    solidSky: (u, v) => (v < 0.28),
    suppressChestNoise: (u, v) => (u > 0.39 && u < 0.59 && v > 0.39 && v < 0.51),
    landmarks: [
      // Static anchors: head, chest, torso, hips, thighs stay 100% locked
      { p1: [0.375, 0.385], p2: [0.375, 0.385], r: 0.055 },
      { p1: [0.455, 0.445], p2: [0.455, 0.445], r: 0.075 },
      { p1: [0.555, 0.515], p2: [0.555, 0.515], r: 0.08 },
      { p1: [0.625, 0.565], p2: [0.625, 0.565], r: 0.08 },
      { p1: [0.540, 0.660], p2: [0.540, 0.660], r: 0.07 },
      { p1: [0.730, 0.620], p2: [0.730, 0.620], r: 0.08 },
      // Image-left dumbbell + arm (top F1 -> chest-level bottom F2)
      { p1: [0.205, 0.235], p2: [0.165, 0.445], r: 0.09 },
      { p1: [0.263, 0.250], p2: [0.242, 0.441], r: 0.09 },
      { p1: [0.320, 0.220], p2: [0.295, 0.430], r: 0.08 },
      { p1: [0.295, 0.383], p2: [0.295, 0.530], r: 0.07 },
      // Image-right dumbbell + arm (top F1 -> shoulder-level bottom F2)
      { p1: [0.430, 0.195], p2: [0.595, 0.360], r: 0.08 },
      { p1: [0.499, 0.223], p2: [0.672, 0.380], r: 0.09 },
      { p1: [0.540, 0.185], p2: [0.715, 0.350], r: 0.09 },
      { p1: [0.505, 0.342], p2: [0.651, 0.449], r: 0.07 },
    ],
  },
  'incline-bench-press': {
    bgWeight(u, v) {
      // Same approach as bench-press / dumbbell-incline: softly blend between
      // the upper-clean frame 2 and the lower-clean frame 1 along the bar's
      // mid-travel line, so neither pose ghosts into the base plate.
      const splitV = 0.308 - 0.153 * u;
      let w2 = Math.max(0, Math.min(1, (splitV + 0.025 - v) / 0.05));
      if (u > 0.26 && u < 0.40 && v < 0.40) w2 = Math.max(w2, Math.min(1, (0.40 - v) / 0.035));
      if (u > 0.55 && u < 0.72 && v < 0.34) w2 = Math.max(w2, Math.min(1, (0.34 - v) / 0.035));
      return w2;
    },
    solidSky: (u, v) => (v < 0.22),
    suppressChestNoise: (u, v) => (u > 0.42 && u < 0.62 && v > 0.36 && v < 0.50),
    landmarks: [
      // Static anchors: head, chest, torso, hips
      { p1: [0.462, 0.272], p2: [0.462, 0.272], r: 0.05 },
      { p1: [0.45, 0.40], p2: [0.45, 0.40], r: 0.06 },
      { p1: [0.56, 0.40], p2: [0.56, 0.40], r: 0.06 },
      { p1: [0.55, 0.50], p2: [0.55, 0.50], r: 0.07 },
      { p1: [0.62, 0.56], p2: [0.62, 0.56], r: 0.07 },
      // Barbell + plates translating as a rigid body (top F1 -> chest F2).
      // Every point sits on the bar axis in both frames and shares the same
      // ~0.19 drop, so the shaft stays straight while it travels.
      { p1: [0.060, 0.205], p2: [0.058, 0.392], r: 0.06 },
      { p1: [0.200, 0.183], p2: [0.208, 0.371], r: 0.10 },
      { p1: [0.280, 0.173], p2: [0.300, 0.360], r: 0.06 },
      { p1: [0.330, 0.165], p2: [0.350, 0.347], r: 0.06 },
      { p1: [0.400, 0.153], p2: [0.415, 0.341], r: 0.06 },
      { p1: [0.500, 0.135], p2: [0.510, 0.328], r: 0.06 },
      { p1: [0.560, 0.125], p2: [0.585, 0.316], r: 0.06 },
      { p1: [0.615, 0.115], p2: [0.658, 0.305], r: 0.06 },
      { p1: [0.742, 0.096], p2: [0.835, 0.293], r: 0.10 },
      { p1: [0.895, 0.068], p2: [0.912, 0.270], r: 0.06 },
      // Elbows + arm midpoints bending from overhead to chest level;
      // shoulders stay almost in place (they belong to the static torso).
      { p1: [0.355, 0.315], p2: [0.360, 0.375], r: 0.05 },
      { p1: [0.333, 0.267], p2: [0.306, 0.475], r: 0.07 },
      { p1: [0.329, 0.215], p2: [0.325, 0.405], r: 0.05 },
      { p1: [0.600, 0.300], p2: [0.620, 0.360], r: 0.05 },
      { p1: [0.633, 0.240], p2: [0.700, 0.433], r: 0.07 },
      { p1: [0.622, 0.180], p2: [0.679, 0.370], r: 0.05 },
    ],
  },
  'leg-press': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.15, 0.47], p2: [0.15, 0.47], r: 0.06 },
      { p1: [0.62, 0.36], p2: [0.55, 0.48], r: 0.12 },
      { p1: [0.52, 0.38], p2: [0.46, 0.48], r: 0.09 },
      { p1: [0.42, 0.50], p2: [0.36, 0.58], r: 0.09 },
      { p1: [0.48, 0.48], p2: [0.44, 0.56], r: 0.09 },
      { p1: [0.30, 0.55], p2: [0.30, 0.55], r: 0.07 },
      { p1: [0.42, 0.74], p2: [0.42, 0.74], r: 0.06 },
    ],
  },
  'romanian-dead-lift': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.44, 0.14], p2: [0.74, 0.32], r: 0.07 },
      { p1: [0.20, 0.55], p2: [0.20, 0.65], r: 0.13 },
      { p1: [0.78, 0.54], p2: [0.78, 0.64], r: 0.13 },
      { p1: [0.41, 0.55], p2: [0.42, 0.65], r: 0.08 },
      { p1: [0.56, 0.55], p2: [0.57, 0.65], r: 0.08 },
      { p1: [0.42, 0.30], p2: [0.64, 0.36], r: 0.08 },
      { p1: [0.44, 0.42], p2: [0.42, 0.44], r: 0.08 },
      { p1: [0.42, 0.64], p2: [0.42, 0.66], r: 0.07 },
      { p1: [0.50, 0.64], p2: [0.50, 0.66], r: 0.07 },
    ],
  },
  'seated-biceps-curl-with-dumbbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.40, 0.15], p2: [0.40, 0.15], r: 0.06 },
      { p1: [0.30, 0.66], p2: [0.34, 0.34], r: 0.09 },
      { p1: [0.66, 0.64], p2: [0.62, 0.32], r: 0.09 },
      { p1: [0.33, 0.58], p2: [0.36, 0.40], r: 0.08 },
      { p1: [0.63, 0.56], p2: [0.60, 0.38], r: 0.08 },
      { p1: [0.32, 0.42], p2: [0.32, 0.42], r: 0.06 },
      { p1: [0.62, 0.40], p2: [0.62, 0.40], r: 0.06 },
      { p1: [0.48, 0.55], p2: [0.48, 0.55], r: 0.07 },
    ],
  },
  'triceps-pushdown-with-rope-and-cable': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.42, 0.18], p2: [0.42, 0.18], r: 0.06 },
      { p1: [0.44, 0.38], p2: [0.44, 0.62], r: 0.09 },
      { p1: [0.32, 0.44], p2: [0.32, 0.46], r: 0.07 },
      { p1: [0.54, 0.44], p2: [0.54, 0.46], r: 0.07 },
      { p1: [0.44, 0.58], p2: [0.44, 0.58], r: 0.07 },
      { p1: [0.36, 0.78], p2: [0.36, 0.78], r: 0.07 },
      { p1: [0.56, 0.78], p2: [0.56, 0.78], r: 0.07 },
    ],
  },
  'machine-bench-press': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.56, 0.14], p2: [0.56, 0.14], r: 0.06 },
      { p1: [0.42, 0.24], p2: [0.18, 0.30], r: 0.09 },
      { p1: [0.78, 0.28], p2: [0.44, 0.32], r: 0.09 },
      { p1: [0.44, 0.36], p2: [0.28, 0.36], r: 0.08 },
      { p1: [0.82, 0.38], p2: [0.52, 0.38], r: 0.08 },
      { p1: [0.44, 0.52], p2: [0.44, 0.52], r: 0.07 },
      { p1: [0.30, 0.66], p2: [0.30, 0.66], r: 0.06 },
    ],
  },
  'chest-dips': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.11], p2: [0.55, 0.22], r: 0.06 },
      { p1: [0.17, 0.62], p2: [0.17, 0.62], r: 0.07 },
      { p1: [0.84, 0.62], p2: [0.84, 0.62], r: 0.07 },
      { p1: [0.20, 0.42], p2: [0.12, 0.48], r: 0.09 },
      { p1: [0.80, 0.42], p2: [0.88, 0.48], r: 0.09 },
      { p1: [0.30, 0.26], p2: [0.32, 0.34], r: 0.08 },
      { p1: [0.70, 0.26], p2: [0.68, 0.34], r: 0.08 },
      { p1: [0.50, 0.56], p2: [0.50, 0.62], r: 0.08 },
    ],
  },
  'ez-bar-curl-with-barbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.44, 0.13], p2: [0.44, 0.13], r: 0.06 },
      { p1: [0.18, 0.66], p2: [0.18, 0.38], r: 0.12 },
      { p1: [0.84, 0.62], p2: [0.84, 0.34], r: 0.12 },
      { p1: [0.36, 0.60], p2: [0.36, 0.34], r: 0.08 },
      { p1: [0.66, 0.57], p2: [0.66, 0.32], r: 0.08 },
      { p1: [0.30, 0.44], p2: [0.30, 0.46], r: 0.07 },
      { p1: [0.70, 0.42], p2: [0.70, 0.44], r: 0.07 },
      { p1: [0.50, 0.56], p2: [0.50, 0.56], r: 0.07 },
    ],
  },
  'biceps-curls-with-barbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.42, 0.13], p2: [0.42, 0.13], r: 0.06 },
      { p1: [0.17, 0.63], p2: [0.17, 0.36], r: 0.12 },
      { p1: [0.83, 0.60], p2: [0.83, 0.33], r: 0.12 },
      { p1: [0.38, 0.57], p2: [0.38, 0.33], r: 0.08 },
      { p1: [0.65, 0.54], p2: [0.65, 0.31], r: 0.08 },
      { p1: [0.32, 0.42], p2: [0.32, 0.44], r: 0.07 },
      { p1: [0.68, 0.40], p2: [0.68, 0.42], r: 0.07 },
      { p1: [0.50, 0.55], p2: [0.50, 0.55], r: 0.07 },
    ],
  },
  'biceps-hammer-curl-with-dumbbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.44, 0.12], p2: [0.44, 0.12], r: 0.06 },
      { p1: [0.24, 0.68], p2: [0.32, 0.42], r: 0.09 },
      { p1: [0.72, 0.68], p2: [0.66, 0.40], r: 0.09 },
      { p1: [0.28, 0.58], p2: [0.34, 0.44], r: 0.08 },
      { p1: [0.68, 0.58], p2: [0.62, 0.42], r: 0.08 },
      { p1: [0.28, 0.40], p2: [0.28, 0.42], r: 0.07 },
      { p1: [0.68, 0.40], p2: [0.68, 0.42], r: 0.07 },
      { p1: [0.48, 0.52], p2: [0.48, 0.52], r: 0.07 },
    ],
  },
  'rear-deltoid-row-dumbbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.74, 0.16], p2: [0.76, 0.22], r: 0.06 },
      { p1: [0.52, 0.66], p2: [0.36, 0.48], r: 0.09 },
      { p1: [0.52, 0.60], p2: [0.40, 0.44], r: 0.08 },
      { p1: [0.50, 0.44], p2: [0.34, 0.38], r: 0.08 },
      { p1: [0.54, 0.30], p2: [0.52, 0.30], r: 0.07 },
      { p1: [0.30, 0.34], p2: [0.30, 0.38], r: 0.07 },
      { p1: [0.82, 0.48], p2: [0.82, 0.48], r: 0.06 },
      { p1: [0.32, 0.56], p2: [0.32, 0.56], r: 0.06 },
    ],
  },
  'standing-one-arm-curl-over-incline-bench-with-dumbbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.48, 0.14], p2: [0.48, 0.16], r: 0.06 },
      { p1: [0.62, 0.62], p2: [0.62, 0.34], r: 0.09 },
      { p1: [0.58, 0.58], p2: [0.60, 0.38], r: 0.08 },
      { p1: [0.52, 0.42], p2: [0.52, 0.44], r: 0.07 },
      { p1: [0.50, 0.28], p2: [0.50, 0.28], r: 0.06 },
      { p1: [0.40, 0.46], p2: [0.40, 0.46], r: 0.07 },
      { p1: [0.40, 0.72], p2: [0.40, 0.72], r: 0.06 },
    ],
  },
  'smith-machine-rear-deltoid-row': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.38, 0.16], p2: [0.38, 0.20], r: 0.06 },
      { p1: [0.16, 0.46], p2: [0.16, 0.38], r: 0.12 },
      { p1: [0.82, 0.58], p2: [0.82, 0.50], r: 0.12 },
      { p1: [0.34, 0.46], p2: [0.34, 0.38], r: 0.08 },
      { p1: [0.58, 0.50], p2: [0.58, 0.42], r: 0.08 },
      { p1: [0.34, 0.36], p2: [0.28, 0.40], r: 0.08 },
      { p1: [0.62, 0.38], p2: [0.66, 0.42], r: 0.08 },
      { p1: [0.52, 0.40], p2: [0.52, 0.44], r: 0.07 },
    ],
  },
  'lying-triceps-press-with-barbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.28, 0.34], p2: [0.26, 0.48], r: 0.12 },
      { p1: [0.84, 0.30], p2: [0.82, 0.44], r: 0.12 },
      { p1: [0.54, 0.36], p2: [0.54, 0.52], r: 0.08 },
      { p1: [0.58, 0.44], p2: [0.60, 0.46], r: 0.08 },
      { p1: [0.70, 0.68], p2: [0.70, 0.68], r: 0.06 },
      { p1: [0.40, 0.46], p2: [0.40, 0.46], r: 0.07 },
    ],
  },
  'standing-overhead-triceps-extension-with-barbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.22], p2: [0.50, 0.24], r: 0.06 },
      { p1: [0.16, 0.16], p2: [0.16, 0.28], r: 0.12 },
      { p1: [0.84, 0.16], p2: [0.84, 0.28], r: 0.12 },
      { p1: [0.38, 0.16], p2: [0.38, 0.30], r: 0.08 },
      { p1: [0.60, 0.16], p2: [0.60, 0.30], r: 0.08 },
      { p1: [0.36, 0.30], p2: [0.30, 0.36], r: 0.08 },
      { p1: [0.62, 0.30], p2: [0.68, 0.36], r: 0.08 },
      { p1: [0.50, 0.54], p2: [0.50, 0.54], r: 0.07 },
    ],
  },
  'standing-triceps-extension': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.22], p2: [0.50, 0.22], r: 0.06 },
      { p1: [0.42, 0.14], p2: [0.44, 0.10], r: 0.09 },
      { p1: [0.42, 0.18], p2: [0.44, 0.14], r: 0.08 },
      { p1: [0.30, 0.30], p2: [0.34, 0.22], r: 0.08 },
      { p1: [0.66, 0.30], p2: [0.62, 0.22], r: 0.08 },
      { p1: [0.50, 0.52], p2: [0.50, 0.52], r: 0.07 },
    ],
  },
  'triceps-pushdown-with-v-bar-and-cable': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.48, 0.18], p2: [0.48, 0.18], r: 0.06 },
      { p1: [0.50, 0.42], p2: [0.48, 0.64], r: 0.09 },
      { p1: [0.30, 0.48], p2: [0.32, 0.50], r: 0.07 },
      { p1: [0.68, 0.48], p2: [0.66, 0.50], r: 0.07 },
      { p1: [0.48, 0.60], p2: [0.48, 0.60], r: 0.07 },
    ],
  },
  'close-grip-barbell-bench-press': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.66, 0.62], p2: [0.66, 0.62], r: 0.06 },
      { p1: [0.24, 0.44], p2: [0.24, 0.34], r: 0.12 },
      { p1: [0.84, 0.30], p2: [0.84, 0.20], r: 0.12 },
      { p1: [0.44, 0.46], p2: [0.44, 0.34], r: 0.08 },
      { p1: [0.58, 0.36], p2: [0.58, 0.26], r: 0.08 },
      { p1: [0.42, 0.52], p2: [0.40, 0.44], r: 0.08 },
      { p1: [0.62, 0.44], p2: [0.64, 0.36], r: 0.08 },
      { p1: [0.36, 0.44], p2: [0.36, 0.44], r: 0.07 },
    ],
  },
  'hack-squat-machine': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.72, 0.34], p2: [0.72, 0.34], r: 0.06 },
      { p1: [0.72, 0.52], p2: [0.74, 0.46], r: 0.11 },
      { p1: [0.42, 0.52], p2: [0.40, 0.50], r: 0.08 },
      { p1: [0.48, 0.48], p2: [0.46, 0.52], r: 0.08 },
      { p1: [0.52, 0.44], p2: [0.52, 0.46], r: 0.07 },
      { p1: [0.58, 0.30], p2: [0.58, 0.30], r: 0.06 },
    ],
  },
  'rear-lunges-with-dumbbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.44, 0.14], p2: [0.44, 0.20], r: 0.06 },
      { p1: [0.26, 0.56], p2: [0.26, 0.62], r: 0.09 },
      { p1: [0.58, 0.56], p2: [0.56, 0.62], r: 0.09 },
      { p1: [0.30, 0.50], p2: [0.30, 0.56], r: 0.08 },
      { p1: [0.56, 0.50], p2: [0.56, 0.56], r: 0.08 },
      { p1: [0.46, 0.48], p2: [0.44, 0.56], r: 0.08 },
      { p1: [0.58, 0.68], p2: [0.60, 0.62], r: 0.08 },
      { p1: [0.36, 0.74], p2: [0.22, 0.80], r: 0.08 },
      { p1: [0.62, 0.94], p2: [0.62, 0.94], r: 0.06 },
    ],
  },
  'dumbbell-dead-lifts': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.18, 0.20], p2: [0.38, 0.16], r: 0.07 },
      { p1: [0.34, 0.32], p2: [0.40, 0.28], r: 0.08 },
      { p1: [0.30, 0.68], p2: [0.26, 0.62], r: 0.09 },
      { p1: [0.54, 0.68], p2: [0.58, 0.62], r: 0.09 },
      { p1: [0.52, 0.36], p2: [0.50, 0.44], r: 0.08 },
      { p1: [0.46, 0.62], p2: [0.48, 0.66], r: 0.07 },
      { p1: [0.44, 0.94], p2: [0.44, 0.94], r: 0.06 },
    ],
  },
  'leg-extensions': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.14], p2: [0.50, 0.14], r: 0.06 },
      { p1: [0.30, 0.74], p2: [0.24, 0.74], r: 0.09 },
      { p1: [0.22, 0.88], p2: [0.16, 0.78], r: 0.08 },
      { p1: [0.36, 0.90], p2: [0.34, 0.76], r: 0.08 },
      { p1: [0.34, 0.62], p2: [0.38, 0.62], r: 0.08 },
      { p1: [0.52, 0.62], p2: [0.54, 0.62], r: 0.08 },
      { p1: [0.38, 0.50], p2: [0.38, 0.50], r: 0.07 },
      { p1: [0.58, 0.50], p2: [0.58, 0.50], r: 0.07 },
    ],
  },
  'seated-leg-curl': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.14], p2: [0.50, 0.14], r: 0.06 },
      { p1: [0.20, 0.70], p2: [0.28, 0.84], r: 0.09 },
      { p1: [0.18, 0.68], p2: [0.26, 0.86], r: 0.08 },
      { p1: [0.38, 0.62], p2: [0.36, 0.66], r: 0.08 },
      { p1: [0.56, 0.62], p2: [0.54, 0.66], r: 0.08 },
      { p1: [0.40, 0.50], p2: [0.40, 0.50], r: 0.07 },
      { p1: [0.60, 0.50], p2: [0.60, 0.50], r: 0.07 },
    ],
  },
  'lying-leg-curl-machine': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.20, 0.30], p2: [0.20, 0.30], r: 0.06 },
      { p1: [0.84, 0.62], p2: [0.66, 0.56], r: 0.10 },
      { p1: [0.88, 0.66], p2: [0.70, 0.52], r: 0.08 },
      { p1: [0.62, 0.58], p2: [0.58, 0.60], r: 0.08 },
      { p1: [0.46, 0.48], p2: [0.46, 0.48], r: 0.07 },
      { p1: [0.14, 0.44], p2: [0.14, 0.44], r: 0.06 },
    ],
  },
  'lateral-dumbbell-raises': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.48, 0.16], p2: [0.48, 0.16], r: 0.06 },
      { p1: [0.10, 0.36], p2: [0.20, 0.58], r: 0.10 },
      { p1: [0.90, 0.36], p2: [0.74, 0.58], r: 0.10 },
      { p1: [0.18, 0.38], p2: [0.28, 0.52], r: 0.08 },
      { p1: [0.82, 0.38], p2: [0.68, 0.52], r: 0.08 },
      { p1: [0.28, 0.34], p2: [0.30, 0.40], r: 0.08 },
      { p1: [0.72, 0.34], p2: [0.68, 0.40], r: 0.08 },
      { p1: [0.48, 0.54], p2: [0.48, 0.54], r: 0.07 },
    ],
  },
  'front-cable-raises': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.48, 0.16], p2: [0.48, 0.16], r: 0.06 },
      { p1: [0.60, 0.34], p2: [0.44, 0.62], r: 0.09 },
      { p1: [0.62, 0.40], p2: [0.52, 0.50], r: 0.08 },
      { p1: [0.56, 0.28], p2: [0.56, 0.28], r: 0.07 },
      { p1: [0.48, 0.54], p2: [0.48, 0.54], r: 0.07 },
      { p1: [0.70, 0.56], p2: [0.70, 0.56], r: 0.06 },
    ],
  },
  'bent-over-lateral-cable-raises': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.48, 0.18], p2: [0.48, 0.24], r: 0.06 },
      { p1: [0.90, 0.26], p2: [0.52, 0.48], r: 0.10 },
      { p1: [0.74, 0.28], p2: [0.58, 0.42], r: 0.08 },
      { p1: [0.58, 0.30], p2: [0.58, 0.34], r: 0.07 },
      { p1: [0.42, 0.52], p2: [0.42, 0.52], r: 0.07 },
      { p1: [0.36, 0.72], p2: [0.36, 0.72], r: 0.06 },
      { p1: [0.60, 0.70], p2: [0.60, 0.70], r: 0.06 },
    ],
  },
  'seated-rear-lateral-cable-raise': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.16], p2: [0.50, 0.16], r: 0.06 },
      { p1: [0.08, 0.36], p2: [0.30, 0.62], r: 0.09 },
      { p1: [0.92, 0.36], p2: [0.72, 0.62], r: 0.09 },
      { p1: [0.20, 0.34], p2: [0.30, 0.52], r: 0.08 },
      { p1: [0.80, 0.34], p2: [0.72, 0.52], r: 0.08 },
      { p1: [0.50, 0.58], p2: [0.50, 0.58], r: 0.07 },
      { p1: [0.40, 0.68], p2: [0.40, 0.68], r: 0.06 },
      { p1: [0.60, 0.68], p2: [0.60, 0.68], r: 0.06 },
    ],
  },
  'standing-calf-raises-using-machine': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.50, 0.20], p2: [0.50, 0.20], r: 0.06 },
      { p1: [0.50, 0.16], p2: [0.50, 0.17], r: 0.09 },
      { p1: [0.40, 0.66], p2: [0.40, 0.66], r: 0.07 },
      { p1: [0.60, 0.66], p2: [0.60, 0.66], r: 0.07 },
      { p1: [0.38, 0.92], p2: [0.38, 0.88], r: 0.07 },
      { p1: [0.58, 0.92], p2: [0.58, 0.88], r: 0.07 },
    ],
  },
  'seated-calf-raise-with-barbell': {
    bgWeight: () => 0,
    landmarks: [
      { p1: [0.72, 0.20], p2: [0.72, 0.20], r: 0.06 },
      { p1: [0.18, 0.44], p2: [0.18, 0.44], r: 0.11 },
      { p1: [0.62, 0.56], p2: [0.62, 0.58], r: 0.11 },
      { p1: [0.36, 0.56], p2: [0.36, 0.56], r: 0.07 },
      { p1: [0.22, 0.78], p2: [0.24, 0.84], r: 0.08 },
      { p1: [0.34, 0.80], p2: [0.36, 0.86], r: 0.08 },
    ],
  },
};

const ExerciseAnimation = {
  render(exercise) {
    const key = this.sceneFor(exercise);
    const label = EXA_LABELS[key] || 'Вправа';
    const isRealistic = EXA_REALISTIC.has(key);
    const hasMorph = Boolean(EXA_MORPH[key]);
    const ext = isRealistic ? 'jpg' : 'png';
    const plateClass = isRealistic ? 'exa-plate exa-plate-dark' : 'exa-plate';
    const canvasHtml = hasMorph
      ? `<canvas class="exa-frame exa-canvas" width="360" height="480" aria-hidden="true"></canvas>`
      : '';
    return `<div class="ex-anim" data-scene="${key}"${hasMorph ? ' data-morph="1"' : ''}>
      <div class="${plateClass}">
        <img class="exa-frame exa-f1" src="${EXA_IMG_BASE}${key}-1.${ext}" alt="${label}" loading="lazy" decoding="async">
        <img class="exa-frame exa-f2" src="${EXA_IMG_BASE}${key}-2.${ext}" alt="" aria-hidden="true" loading="lazy" decoding="async">
        ${canvasHtml}
      </div>
      <div class="ex-anim-label">${label}</div>
    </div>`;
  },

  patternLabel(key) { return EXA_LABELS[key] || 'Вправа'; },

  sceneFor(ex) {
    const id = ex && ex.id;
    if (id && EXA_BY_ID[id]) return EXA_BY_ID[id];
    const name = ((ex && ex.name) || '').toLowerCase();
    const hay = name + ' ' + ((ex && ex.equipment) || '').toLowerCase();
    for (const rule of EXA_RULES) {
      if (!rule[0].test(name)) continue;
      if (rule[1] && !rule[1].test(hay)) continue;
      return rule[2];
    }
    return EXA_GROUP[ex && ex.muscleGroup] || 'bench-press';
  },
};

// === SHARED 60 FPS WEBGL LAYERED MORPH ENGINE ===
// Uses 1 offscreen WebGL context across the entire app and blits only to
// visible cards so mobile browsers never hit WebGL context limits.
(function initExaMorphEngine() {
  if (typeof window === 'undefined' || !window.IntersectionObserver) return;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  const W = 360, H = 480, COLS = 120, ROWS = 160;
  let gl = null, glCanvas = null, prog = null, loc = null;
  let uvBuf = null, quadUV = null, quadZero = null, quadIdx = null, idxBuf = null, idxLen = 0;
  let fbo = null, fboTex = null;
  const sceneCache = new Map();
  const visibleTargets = new Set();
  let rafId = 0;

  function initGL() {
    if (gl !== null) return Boolean(gl);
    glCanvas = document.createElement('canvas');
    glCanvas.width = W;
    glCanvas.height = H;
    gl = glCanvas.getContext('webgl', { alpha: false, antialias: true, preserveDrawingBuffer: true });
    if (!gl) { gl = false; return false; }

    const vs = `
      attribute vec2 aUV;
      attribute vec2 aDisp;
      uniform float uScale;
      uniform float uFlipTexY;
      uniform float uInverse;
      varying vec2 vUV;
      void main() {
        // Forward mode: displace vertices (classic morph).
        // Inverse mode: vertices stay put and each fragment samples the
        // source texture at an offset position — per-pixel backward warp,
        // which cannot stretch triangles into streaks (used by layered
        // configs for GIF-like motion).
        vec2 p = aUV + aDisp * uScale;
        vec2 sampleUV = aUV;
        if (uInverse > 0.5) {
          p = aUV;
          sampleUV = aUV - aDisp * uScale;
        }
        vUV = vec2(sampleUV.x, uFlipTexY > 0.5 ? 1.0 - sampleUV.y : sampleUV.y);
        gl_Position = vec4(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
      }`;
    const fs = `
      precision mediump float;
      varying vec2 vUV;
      uniform sampler2D uTex;
      uniform float uWeight;
      uniform int uPremulOut;
      void main() {
        vec4 c = texture2D(uTex, vUV);
        if (uPremulOut == 1) {
          float a = c.a * uWeight;
          gl_FragColor = vec4(c.rgb * a, a);
        } else {
          gl_FragColor = vec4(c.rgb, c.a * uWeight);
        }
      }`;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    loc = {
      aUV: gl.getAttribLocation(prog, 'aUV'),
      aDisp: gl.getAttribLocation(prog, 'aDisp'),
      uScale: gl.getUniformLocation(prog, 'uScale'),
      uFlipTexY: gl.getUniformLocation(prog, 'uFlipTexY'),
      uInverse: gl.getUniformLocation(prog, 'uInverse'),
      uWeight: gl.getUniformLocation(prog, 'uWeight'),
      uPremulOut: gl.getUniformLocation(prog, 'uPremulOut'),
      uTex: gl.getUniformLocation(prog, 'uTex'),
    };

    const uvs = [], idx = [];
    for (let r = 0; r <= ROWS; r++) {
      for (let c = 0; c <= COLS; c++) uvs.push(c / COLS, r / ROWS);
    }
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i0 = r * (COLS + 1) + c, i1 = i0 + 1, i2 = i0 + COLS + 1, i3 = i2 + 1;
        idx.push(i0, i2, i1, i1, i2, i3);
      }
    }
    idxLen = idx.length;

    const makeBuf = (data, target = gl.ARRAY_BUFFER) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    };
    uvBuf = makeBuf(new Float32Array(uvs));
    uvBuf._raw = new Float32Array(uvs);
    idxBuf = makeBuf(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER);
    quadUV = makeBuf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    quadZero = makeBuf(new Float32Array([0, 0, 0, 0, 0, 0, 0, 0]));
    quadIdx = makeBuf(new Uint16Array([0, 2, 1, 1, 2, 3]), gl.ELEMENT_ARRAY_BUFFER);

    fboTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

    fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return true;
  }

  function buildField(uvArr, landmarks, isForward, decayK, power) {
    const n = uvArr.length / 2;
    const disp = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const u = uvArr[i * 2], v = uvArr[i * 2 + 1];
      let wSum = 0.02, dxSum = 0, dySum = 0;
      for (const lm of landmarks) {
        const ref = isForward ? lm.p1 : lm.p2;
        const du = u - ref[0], dv = v - ref[1];
        let w;
        if (power) {
          // Inverse-distance weighting: at a landmark the field equals its
          // delta almost exactly, so both morph layers travel the same
          // path and coincide at mid-transition (no doubled equipment).
          const d2 = du * du + dv * dv;
          w = 1 / Math.pow(d2 + 1e-9, power);
        } else {
          w = Math.exp(-(du * du + dv * dv) / (2 * lm.r * lm.r));
        }
        wSum += w;
        dxSum += w * (lm.p2[0] - lm.p1[0]);
        dySum += w * (lm.p2[1] - lm.p1[1]);
      }
      const conf = decayK ? wSum / (wSum + decayK) : 1;
      disp[i * 2] = (dxSum / wSum) * conf;
      disp[i * 2 + 1] = (dySum / wSum) * conf;
    }
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, disp, gl.STATIC_DRAW);
    b._raw = disp;
    return b;
  }

  function blurAlpha(alpha, w, h) {
    const out = new Uint8ClampedArray(alpha.length);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        out[i] = (
          alpha[i - w - 1] + alpha[i - w] + alpha[i - w + 1] +
          alpha[i - 1] + alpha[i] * 2 + alpha[i + 1] +
          alpha[i + w - 1] + alpha[i + w] + alpha[i + w + 1]
        ) / 10;
      }
    }
    return out;
  }

  function makeTex(imageData) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imageData);
    return t;
  }

  function loadScene(key) {
    if (sceneCache.has(key)) return sceneCache.get(key);
    const cfg = EXA_MORPH[key];
    if (!cfg || !initGL()) return null;

    const entry = { ready: false };
    sceneCache.set(key, entry);

    const ext = EXA_REALISTIC.has(key) ? 'jpg' : 'png';
    const im1 = new Image(), im2 = new Image();
    let count = 0;
    const onLoad = () => {
      if (++count < 2) return;
      const tmp = document.createElement('canvas');
      tmp.width = W; tmp.height = H;
      const ctx = tmp.getContext('2d');
      ctx.drawImage(im1, 0, 0, W, H);
      const p1 = ctx.getImageData(0, 0, W, H).data;
      ctx.drawImage(im2, 0, 0, W, H);
      const p2 = ctx.getImageData(0, 0, W, H).data;

      const bg = ctx.createImageData(W, H);
      const fg1 = ctx.createImageData(W, H);
      const fg2 = ctx.createImageData(W, H);
      const pb = bg.data, pf1 = fg1.data, pf2 = fg2.data;
      const rawA1 = new Uint8ClampedArray(W * H);
      const rawA2 = new Uint8ClampedArray(W * H);

      for (let y = 0; y < H; y++) {
        const v = y / H;
        for (let x = 0; x < W; x++) {
          const u = x / W;
          const pIdx = y * W + x;
          const i = pIdx * 4;

          let br, bgc, bb;
          if (cfg.solidSky && cfg.solidSky(u, v)) {
            br = 24; bgc = 24; bb = 27;
          } else {
            const w2 = cfg.bgWeight(u, v);
            br = p1[i] * (1 - w2) + p2[i] * w2;
            bgc = p1[i + 1] * (1 - w2) + p2[i + 1] * w2;
            bb = p1[i + 2] * (1 - w2) + p2[i + 2] * w2;
          }
          pb[i] = br; pb[i + 1] = bgc; pb[i + 2] = bb; pb[i + 3] = 255;

          const d1 = Math.abs(p1[i] - br) + Math.abs(p1[i + 1] - bgc) + Math.abs(p1[i + 2] - bb);
          const d2 = Math.abs(p2[i] - br) + Math.abs(p2[i + 1] - bgc) + Math.abs(p2[i + 2] - bb);
          let a1 = Math.max(0, Math.min(255, (d1 - 22) * 5));
          let a2 = Math.max(0, Math.min(255, (d2 - 22) * 5));
          if (cfg.lockRack && cfg.lockRack(u, v) && d2 < 90) a2 = 0;
          if (cfg.suppressChestNoise && cfg.suppressChestNoise(u, v) && d2 < 58) a2 = 0;

          rawA1[pIdx] = a1;
          rawA2[pIdx] = a2;
          pf1[i] = p1[i]; pf1[i + 1] = p1[i + 1]; pf1[i + 2] = p1[i + 2];
          pf2[i] = p2[i]; pf2[i + 1] = p2[i + 1]; pf2[i + 2] = p2[i + 2];
        }
      }

      const smA1 = blurAlpha(rawA1, W, H);
      const smA2 = blurAlpha(rawA2, W, H);
      for (let pIdx = 0; pIdx < W * H; pIdx++) {
        pf1[pIdx * 4 + 3] = smA1[pIdx];
        pf2[pIdx * 4 + 3] = smA2[pIdx];
      }

      let dispFwd = buildField(uvBuf._raw, cfg.landmarks, true, 0, cfg.fieldPower);
      let dispBwd = buildField(uvBuf._raw, cfg.landmarks, false, 0, cfg.fieldPower);

      // Layered mode: the base plate keeps the standard smooth bgWeight
      // blend (no subject-shaped patches, so no silhouette ghosts), while
      // only the parts that move between frames (dumbbells/barbell, arms)
      // become foreground layers. Their warp fields are built from the
      // moving landmarks only, so both layers travel the same path and
      // coincide at mid-transition instead of smearing past each other.
      if (cfg.layered) {
        const gc = COLS + 1;
        const fieldMag = (buf, u, v) => {
          const arr = buf._raw;
          const fx = Math.min(COLS - 0.001, Math.max(0, u * COLS));
          const fy = Math.min(ROWS - 0.001, Math.max(0, v * ROWS));
          const c0 = Math.floor(fx), r0 = Math.floor(fy);
          const tx = fx - c0, ty = fy - r0;
          const i00 = (r0 * gc + c0) * 2, i10 = i00 + 2;
          const i01 = i00 + gc * 2, i11 = i01 + 2;
          const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
          const dx = arr[i00] * w00 + arr[i10] * w10 + arr[i01] * w01 + arr[i11] * w11;
          const dy = arr[i00 + 1] * w00 + arr[i10 + 1] * w10 + arr[i01 + 1] * w01 + arr[i11 + 1] * w11;
          return Math.sqrt(dx * dx + dy * dy);
        };
        const sgn = (val, lo, hi) => Math.max(0, Math.min(1, (val - lo) / (hi - lo)));
        // Midpoint-referenced field for the backward warp, built from ALL
        // landmarks (statics included, so head/torso/legs stay at zero
        // displacement): frame 1 is sampled at dest - D*t and frame 2 at
        // dest + D*(1-t), meeting at the shared mid position.
        const midLandmarks = cfg.landmarks.map(lm => {
          const mx = (lm.p1[0] + lm.p2[0]) / 2;
          const my = (lm.p1[1] + lm.p2[1]) / 2;
          return { p1: [mx, my], p2: [mx + (lm.p2[0] - lm.p1[0]), my + (lm.p2[1] - lm.p1[1])], r: lm.r };
        });
        const midField = buildField(uvBuf._raw, midLandmarks, true, 0.08);
        const dLo = cfg.motionDiffLo != null ? cfg.motionDiffLo : 45;
        const dHi = dLo + (cfg.motionDiffSpan != null ? cfg.motionDiffSpan : 45);
        const mov1 = new Float32Array(W * H);
        const mov2 = new Float32Array(W * H);
        // Layered alpha: dark-on-dark objects (dumbbell faces vs studio
        // background) need a lower contrast threshold than the standard
        // (22,5) matte, otherwise their faces drop out of the FG layers.
        const rawL1 = new Uint8ClampedArray(W * H);
        const rawL2 = new Uint8ClampedArray(W * H);
        for (let pIdx = 0; pIdx < W * H; pIdx++) {
          const i = pIdx * 4;
          const dd1 = Math.abs(p1[i] - pb[i]) + Math.abs(p1[i + 1] - pb[i + 1]) + Math.abs(p1[i + 2] - pb[i + 2]);
          const dd2 = Math.abs(p2[i] - pb[i]) + Math.abs(p2[i + 1] - pb[i + 1]) + Math.abs(p2[i + 2] - pb[i + 2]);
          rawL1[pIdx] = Math.max(0, Math.min(255, (dd1 - 7) * 15));
          rawL2[pIdx] = Math.max(0, Math.min(255, (dd2 - 7) * 15));
        }
        const smL1 = blurAlpha(rawL1, W, H);
        const smL2 = blurAlpha(rawL2, W, H);
        for (let y = 0; y < H; y++) {
          const v = y / H;
          for (let x = 0; x < W; x++) {
            const u = x / W;
            const pIdx = y * W + x, i = pIdx * 4;
            const diff = (
              Math.abs(p1[i] - p2[i]) + Math.abs(p1[i + 1] - p2[i + 1]) + Math.abs(p1[i + 2] - p2[i + 2])
            ) / 3;
            const sD = sgn(diff, dLo, dHi);
            const sA1 = sgn(rawL1[pIdx], 40, 150);
            const sA2 = sgn(rawL2[pIdx], 40, 150);
            let own1 = sA1 * Math.max(sD, 1 - sA2);
            let own2 = sA2 * Math.max(sD, 1 - sA1);
            if (cfg.motionExclude && cfg.motionExclude(u, v, 1)) own1 = 0;
            if (cfg.motionExclude && cfg.motionExclude(u, v, 2)) own2 = 0;
            // Gate by the full field (with static anchors): head/torso/legs
            // have ~zero full-field displacement, so they stay out of the
            // moving layers and locked in the base plate.
            const f1 = sgn(fieldMag(dispFwd, u, v), 0.02, 0.10);
            const f2 = sgn(fieldMag(dispBwd, u, v), 0.02, 0.10);
            mov1[pIdx] = own1 * f1;
            mov2[pIdx] = own2 * f2;
          }
        }
        for (let pass = 0; pass < 2; pass++) {
          const s1 = mov1.slice(), s2 = mov2.slice();
          for (let y = 1; y < H - 1; y++) {
            for (let x = 1; x < W - 1; x++) {
              const i = y * W + x;
              mov1[i] = (
                s1[i - W - 1] + s1[i - W] + s1[i - W + 1] +
                s1[i - 1] + s1[i] * 2 + s1[i + 1] +
                s1[i + W - 1] + s1[i + W] + s1[i + W + 1]
              ) / 10;
              mov2[i] = (
                s2[i - W - 1] + s2[i - W] + s2[i - W + 1] +
                s2[i - 1] + s2[i] * 2 + s2[i + 1] +
                s2[i + W - 1] + s2[i + W] + s2[i + W + 1]
              ) / 10;
            }
          }
        }
        // Wide feather on the moving mask (downscale-upscale blur): the
        // alpha transition must be as wide as the warp field's transition
        // zone, otherwise stretched mesh triangles sample background
        // texels at partial alpha and leave dark streaks over the torso.
        {
          const feather = arr => {
            const srcC = document.createElement('canvas');
            srcC.width = W; srcC.height = H;
            const sctx = srcC.getContext('2d');
            const id = sctx.createImageData(W, H);
            for (let p = 0; p < W * H; p++) {
              const val = Math.round(Math.max(0, Math.min(1, arr[p])) * 255);
              id.data[p * 4] = val; id.data[p * 4 + 1] = val; id.data[p * 4 + 2] = val; id.data[p * 4 + 3] = 255;
            }
            sctx.putImageData(id, 0, 0);
            const small = document.createElement('canvas');
            small.width = 72; small.height = 96;
            const mctx = small.getContext('2d');
            mctx.drawImage(srcC, 0, 0, 72, 96);
            const big = document.createElement('canvas');
            big.width = W; big.height = H;
            const bctx = big.getContext('2d');
            bctx.imageSmoothingEnabled = true;
            bctx.drawImage(small, 0, 0, W, H);
            const out = bctx.getImageData(0, 0, W, H).data;
            const res = new Float32Array(W * H);
            for (let p = 0; p < W * H; p++) res[p] = out[p * 4] / 255;
            return res;
          };
          const fm1 = feather(mov1), fm2 = feather(mov2);
          const blendBack = (dst, blurred) => {
            for (let p = 0; p < W * H; p++) dst[p] = Math.max(dst[p], blurred[p]);
          };
          blendBack(mov1, fm1);
          blendBack(mov2, fm2);
        }
        for (let pIdx = 0; pIdx < W * H; pIdx++) {
          const i = pIdx * 4;
          // Even out the backdrop: where neither frame has moving content
          // and both pixels are dark neutral studio background, average the
          // two frames' backgrounds. The bgWeight rectangle edges would
          // otherwise leave a visible step (a dark rectangular spot)
          // between frame 1's and frame 2's slightly different vignettes.
          if (mov1[pIdx] < 0.05 && mov2[pIdx] < 0.05) {
            const n1 = Math.max(p1[i], p1[i + 1], p1[i + 2]) < 55 &&
              Math.max(p1[i], p1[i + 1], p1[i + 2]) - Math.min(p1[i], p1[i + 1], p1[i + 2]) < 12;
            const n2 = Math.max(p2[i], p2[i + 1], p2[i + 2]) < 55 &&
              Math.max(p2[i], p2[i + 1], p2[i + 2]) - Math.min(p2[i], p2[i + 1], p2[i + 2]) < 12;
            if (n1 && n2) {
              pb[i] = (p1[i] + p2[i]) / 2;
              pb[i + 1] = (p1[i + 1] + p2[i + 1]) / 2;
              pb[i + 2] = (p1[i + 2] + p2[i + 2]) / 2;
            }
          }
          // Gentle erosion of the mask fringe (see feather note above).
          const g1 = Math.max(0, Math.min(1, (mov1[pIdx] - 0.18) / 0.45));
          const g2 = Math.max(0, Math.min(1, (mov2[pIdx] - 0.18) / 0.45));
          pf1[i + 3] = Math.round(smL1[pIdx] * g1);
          pf2[i + 3] = Math.round(smL2[pIdx] * g2);
        }
        dispFwd = midField;
        dispBwd = midField;
      }


      entry.texBG = makeTex(bg);
      entry.texFG1 = makeTex(fg1);
      entry.texFG2 = makeTex(fg2);
      entry.dispFwd = dispFwd;
      entry.dispBwd = dispBwd;
      entry.ready = true;
      ensureLoop();
    };
    im1.onload = onLoad;
    im2.onload = onLoad;
    im1.src = `${EXA_IMG_BASE}${key}-1.${ext}`;
    im2.src = `${EXA_IMG_BASE}${key}-2.${ext}`;
    return entry;
  }

  function drawMesh(tex, uBuf, dBuf, iBuf, count, scale, weight, premulOut, flipY, inverse) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.bindBuffer(gl.ARRAY_BUFFER, uBuf);
    gl.vertexAttribPointer(loc.aUV, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(loc.aUV);
    gl.bindBuffer(gl.ARRAY_BUFFER, dBuf);
    gl.vertexAttribPointer(loc.aDisp, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(loc.aDisp);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, iBuf);
    gl.uniform1f(loc.uScale, scale);
    gl.uniform1f(loc.uFlipTexY, flipY);
    gl.uniform1f(loc.uInverse, inverse ? 1.0 : 0.0);
    window.__exaLastInverse = Math.max(window.__exaLastInverse || 0, inverse ? 1 : 0);
    gl.uniform1f(loc.uWeight, weight);
    gl.uniform1i(loc.uPremulOut, premulOut);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  }

  // Draw one scene at morph progress t (0..1) into the shared WebGL canvas.
  function renderPose(key, t) {
    const sc = loadScene(key);
    if (!sc || !sc.ready) return false;

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    let w1 = 1.0 - t, w2 = t;
    const mcfg = EXA_MORPH[key];
    if (mcfg && mcfg.sharpBlend) {
      // Quick appearance switch near mid-travel: the two layers coincide
      // there, so the swap reads as continuous motion rather than a
      // long double-exposed dissolve.
      const a = mcfg.sharpBlend[0], b = mcfg.sharpBlend[1];
      const p = Math.max(0, Math.min(1, (t - a) / (b - a)));
      w2 = p * p * (3 - 2 * p);
      w1 = 1.0 - w2;
    }
    if (mcfg && mcfg.layered) {
      // Backward warp through the midpoint field (stored in both disp
      // slots): each layer samples its source texture at an offset, so
      // the moving parts travel without triangle-stretch streaks and
      // the two poses coincide at mid-transition.
      drawMesh(sc.texFG1, uvBuf, sc.dispBwd, idxBuf, idxLen, t, w1, 1, 0.0, true);
      drawMesh(sc.texFG2, uvBuf, sc.dispFwd, idxBuf, idxLen, -(1.0 - t), w2, 1, 0.0, true);
    } else {
      drawMesh(sc.texFG1, uvBuf, sc.dispFwd, idxBuf, idxLen, t, w1, 1, 0.0);
      drawMesh(sc.texFG2, uvBuf, sc.dispBwd, idxBuf, idxLen, -(1.0 - t), w2, 1, 0.0);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.disable(gl.BLEND);
    drawMesh(sc.texBG, quadUV, quadZero, quadIdx, 6, 0.0, 1.0, 0, 0.0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    drawMesh(fboTex, quadUV, quadZero, quadIdx, 6, 0.0, 1.0, 0, 1.0);
    return true;
  }

  function blitTo(target) {
    const ctx = target.getContext('2d');
    ctx.drawImage(glCanvas, 0, 0, W, H);
    const plate = target.parentElement;
    if (plate && plate.dataset.ready !== '1') plate.dataset.ready = '1';
  }

  function tick(now) {
    rafId = 0;
    const active = [];
    for (const canvas of visibleTargets) {
      if (!canvas.isConnected) { visibleTargets.delete(canvas); continue; }
      if (canvas.offsetWidth > 0 && canvas.offsetHeight > 0) active.push(canvas);
    }
    if (active.length === 0) return;

    // Rep-like tempo with dwell at both extremes (like a real GIF loop):
    // hold start pose, move to peak, hold, return. Blended mid-frames
    // only exist briefly during the movement phases.
    const cyc = ((now / 1000) % 3.2) / 3.2;
    let t;
    if (cyc < 0.35) t = 0;
    else if (cyc < 0.50) { const p = (cyc - 0.35) / 0.15; t = p * p * (3 - 2 * p); }
    else if (cyc < 0.85) t = 1;
    else { const p = (cyc - 0.85) / 0.15; t = 1 - p * p * (3 - 2 * p); }

    let drewAny = false;
    const renderedKeys = new Map();
    for (const target of active) {
      const key = target.closest('.ex-anim').dataset.scene;
      if (!renderedKeys.has(key)) {
        if (!renderPose(key, t)) continue;
        renderedKeys.set(key, true);
      }
      blitTo(target);
      drewAny = true;
    }

    if (drewAny || visibleTargets.size > 0) {
      rafId = requestAnimationFrame(tick);
    }
  }

  // Deterministic single-frame render for visual checks (temporary test hook).
  window.__exaDebugRender = function (key, t) {
    if (!initGL()) return false;
    if (!renderPose(key, t)) return false;
    document.querySelectorAll(`.ex-anim[data-scene="${key}"] .exa-canvas`).forEach(blitTo);
    return true;
  };

  function ensureLoop() {
    if (!rafId && visibleTargets.size > 0) rafId = requestAnimationFrame(tick);
  }

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        visibleTargets.add(e.target);
        const anim = e.target.closest('.ex-anim');
        if (anim) loadScene(anim.dataset.scene);
      } else {
        visibleTargets.delete(e.target);
      }
    }
    ensureLoop();
  }, { threshold: 0.05 });

  function scan() {
    document.querySelectorAll('.ex-anim[data-morph="1"] .exa-canvas').forEach((c) => {
      if (!c.dataset.observed) {
        c.dataset.observed = '1';
        io.observe(c);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scan);
  } else {
    scan();
  }
  const mo = new MutationObserver(scan);
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();
