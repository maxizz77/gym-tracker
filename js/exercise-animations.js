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

const ExerciseAnimation = {
  render(exercise) {
    const key = this.sceneFor(exercise);
    const label = EXA_LABELS[key] || 'Вправа';
    const isRealistic = EXA_REALISTIC.has(key);
    const ext = isRealistic ? 'jpg' : 'png';
    const plateClass = isRealistic ? 'exa-plate exa-plate-dark' : 'exa-plate';
    return `<div class="ex-anim" data-scene="${key}">
      <div class="${plateClass}">
        <img class="exa-frame exa-f1" src="${EXA_IMG_BASE}${key}-1.${ext}" alt="${label}" loading="lazy" decoding="async">
        <img class="exa-frame exa-f2" src="${EXA_IMG_BASE}${key}-2.${ext}" alt="" aria-hidden="true" loading="lazy" decoding="async">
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
