// The parts of a muscle, and which part an exercise puts the most emphasis on.
// `lit`: structures in assets/rig.json; ":top" and ":bottom" are the halves of one muscle (see HALVES).
const part = (label, ...lit) => ({ label, lit });
export const PARTS = {
  chest: { upper: part('Upper', 'pectoralis_major_clavicular'), middle: part('Middle', 'pectoralis_major_sternocostal'), lower: part('Lower', 'pectoralis_major_abdominal') },
  shoulders: { front: part('Front', 'deltoid_anterior'), side: part('Side', 'deltoid_lateral'), rear: { ...part('Rear', 'deltoid_posterior'), back: true }, cuff: { ...part('Rotator cuff', 'supraspinatus', 'infraspinatus', 'teres_minor', 'subscapularis'), back: true } },
  biceps: { outer: part('Outer', 'biceps_brachii_long'), inner: part('Inner', 'biceps_brachii_short'), under: part('Underneath', 'brachialis') },
  triceps: { long: part('Long head', 'triceps_long'), outer: part('Outer and deep', 'triceps_lateral', 'triceps_medial', 'anconeus') },
  forearms: { palm: part('Palm side', 'pronator_teres', 'flexor_carpi_radialis', 'palmaris_longus', 'flexor_carpi_ulnaris', 'flexor_digitorum_superficialis', 'flexor_digitorum_profundus', 'flexor_pollicis_longus', 'pronator_quadratus'), back: part('Back side', 'brachioradialis', 'extensor_carpi_radialis_longus', 'extensor_carpi_radialis_brevis', 'extensor_digitorum', 'extensor_carpi_ulnaris', 'supinator', 'thumb_extensors') },
  abdominals: { upper: part('Upper', 'rectus_abdominis:top'), lower: part('Lower', 'rectus_abdominis:bottom'), sides: part('Sides', 'external_oblique', 'internal_oblique'), deep: part('Deep core', 'transversus_abdominis') },
  lats: { upper: part('Upper', 'latissimus_dorsi:top', 'teres_major'), lower: part('Lower', 'latissimus_dorsi:bottom') },
  quadriceps: { centre: part('Centre', 'rectus_femoris'), sides: part('Outer and inner', 'vastus_lateralis', 'vastus_medialis', 'vastus_intermedius') },
  hamstrings: { upper: part('Upper', 'biceps_femoris_long:top', 'semitendinosus:top', 'semimembranosus:top'), lower: part('Lower', 'biceps_femoris_long:bottom', 'biceps_femoris_short', 'semitendinosus:bottom', 'semimembranosus:bottom') },
  calves: { upper: part('Upper', 'gastrocnemius_medial', 'gastrocnemius_lateral'), lower: part('Lower', 'soleus'), shin: part('Shin', 'tibialis_anterior') },
  neck: { front: part('Front', 'infrahyoid_muscles', 'suprahyoid_muscles', 'sternocleidomastoid'), sides: part('Sides', 'scalenes', 'levator_scapulae', 'sternocleidomastoid'), back: part('Back', 'splenius', 'semispinalis_capitis') },
};
export const HALVES = [...new Set(Object.values(PARTS).flatMap((p) => Object.values(p)).flatMap((p) => p.lit).filter((id) => id.includes(':')).map((id) => id.split(':')[0]))];

// First rule that fits the name wins; the last rule of each muscle takes the rest.
const RULES = {
  chest: [
    [/feet elevated|decline push-up|feet on an exercise ball/i, 'upper'], // feet up tilts the push toward the collarbone
    [/incline push-up|suspended push-up/i, 'lower'], // hands up tilts it the other way
    [/(?<!de)incline|low cable crossover|guillotine|neck press/i, 'upper'],
    [/decline|dips|cable crossover|cable iron cross|pullover|forward drag/i, 'lower'],
    [/./, 'middle'],
  ],
  shoulders: [
    [/flyes with external rotation/i, 'rear', 'cuff'],
    [/(internal|external) rotation|kneeling arm drill|cuban/i, 'cuff'],
    [/^(front|single dumbbell)/i, 'front'],
    [/lying one-arm lateral|rear|reverse (machine )?fly|back flyes|pull apart|face pull|bent over low-pulley|low pulley row/i, 'rear'],
    [/side laterals to front/i, 'front', 'side'],
    [/lateral|upright row|scaption|power partials|crucifix|iron cross|one-arm upright|upright barbell|dumbbell raise$|low-pulley deltoid/i, 'side'],
    [/alternating deltoid/i, 'front', 'side'],
    [/./, 'front'],
  ],
  biceps: [
    [/hammer|reverse|zottman/i, 'under'],
    [/preacher|concentration|spider|inner|wide-grip|high cable|overhead cable|high bench|prone incline|over incline bench|lying against an incline|high pulley/i, 'inner'],
    [/incline|close-grip|drag|lying supine/i, 'outer'],
    [/./, 'outer', 'inner'],
  ],
  triceps: [
    [/lying|skull|(decline|incline).*extension|low cable|pronated|supinated|chain handle/i, 'long', 'outer'], // elbows over the shoulders: both
    [/overhead|halo|kneeling cable|standing (dumbbell|one-arm|towel)|low-pulley|dumbbell one-arm|seated triceps press/i, 'long'],
    [/./, 'outer'],
  ],
  forearms: [
    [/palms-down|supination/i, 'back'],
    [/wrist roller|wrist rotations/i, 'palm', 'back'],
    [/./, 'palm'],
  ],
  abdominals: [
    [/crunch with side bends|alternating oblique/i, 'upper', 'sides'],
    [/oblique|side|twist|180|cross-body|elbow to knee|air bike|heel touch|wood chop|judo|windmill|cable lift|spell caster|bent press|figure 8|sledgehammer/i, 'sides'],
    [/plank|dead bug|pallof|rollout|roller|fallout|spider crawl|pass between/i, 'deep'],
    [/jackknife|tuck crunch|leg tucks|cocoons|gorilla/i, 'upper', 'lower'],
    [/leg raise|knee raise|hip raise|knee\/hip|reverse crunch|pull-in|butt-ups|bottoms up|pike/i, 'lower'],
    [/./, 'upper'],
  ],
  lats: [
    [/close-grip|v-bar|underhand|chin-up|sternum|straight-arm|pushdown|pullover|row|shotgun|overhead slam|catch/i, 'lower'],
    [/./, 'upper'],
  ],
  quadriceps: [
    [/leg extension|hip flexion|sissy|mountain climbers|fast skipping/i, 'centre'],
    [/./, 'sides'],
  ],
  hamstrings: [
    [/leg curl|hamstring curl|glute[- ]ham|slides|manual hamstring|claw/i, 'lower'],
    [/./, 'upper'],
  ],
  calves: [
    [/reverse calf/i, 'shin'], // lifts the toes, not the heels
    [/seated/i, 'lower'],
    [/balance board/i, 'upper', 'lower', 'shin'],
    [/./, 'upper'],
  ],
  neck: [
    [/front and back/i, 'front', 'back'],
    [/sides/i, 'sides'],
    [/face up/i, 'front'],
    [/./, 'back'],
  ],
};

/** The parts of `muscle` that this exercise emphasises; empty when the muscle is not split. */
export const partsFor = (e, muscle) => RULES[muscle]?.find(([name]) => name.test(e.name)).slice(1) ?? [];
