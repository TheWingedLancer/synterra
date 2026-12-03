// @ts-check
// System-wide constants and choice lists. Framework-free, so the rules helpers and the Node tests can import it.
// Labels live in lang/en.json under SYNTERRA.<Group>.<key>; these lists hold keys and numbers only.

export const SYSTEM_ID = 'synterra';

/** Schema version of world data. Raise it when a world migration is added (see module/migrations/). */
export const SCHEMA_VERSION = 1;

export const ATTRIBUTES = /** @type {const} */ (['str', 'agi', 'tou', 'per', 'int', 'wil', 'pre', 'res']);

/** Eras an Earth, a Background or a piece of gear can belong to. */
export const ERAS = /** @type {const} */ (['iron', 'signal', 'lattice']);

/** Skill Eras add Universal, which every Earth teaches. */
export const SKILL_ERAS = /** @type {const} */ (['universal', ...ERAS]);

/** Item Eras add "any", for gear found on every kind of Earth. */
export const ITEM_ERAS = /** @type {const} */ (['any', ...ERAS]);

/** Position of each Era on the technology ladder, for Tech Gap and unlock costs. */
export const ERA_STEP = Object.freeze({ iron: 0, signal: 1, lattice: 2 });

export const CURRENCIES = /** @type {const} */ (['marks', 'dollars', 'credits']);

export const SKILL_CATEGORIES = /** @type {const} */ (['general', 'tradition', 'discipline', 'language']);

/** Highest training a skill can reach (Chapter 13). */
export const MAX_TRAINING = 70;

/** Highest attribute advances over the starting value (Chapter 13). */
export const MAX_ATTRIBUTE_ADVANCES = 10;

export const SIZES = /** @type {const} */ (['tiny', 'small', 'medium', 'large', 'enormous', 'colossal']);

/**
 * Size effects from the Bestiary, Chapter 1.
 * toHit applies to attacks against the creature; stealth to its own Stealth tests; grapple to grapple and knockdown.
 */
export const SIZE_MODIFIERS = Object.freeze({
  tiny: { toHit: -20, stealth: 20, grapple: -40, reach: 0 },
  small: { toHit: -10, stealth: 10, grapple: -20, reach: 1 },
  medium: { toHit: 0, stealth: 0, grapple: 0, reach: 1 },
  large: { toHit: 10, stealth: -10, grapple: 20, reach: 2 },
  enormous: { toHit: 20, stealth: -20, grapple: 40, reach: 3 },
  colossal: { toHit: 30, stealth: -30, grapple: 60, reach: 4 },
});

/** Largest size that fits through a Seam (Chapter 12). */
export const SEAM_MAX_SIZE = 'large';

export const DAMAGE_TYPES = /** @type {const} */ (['kinetic', 'ballistic', 'energy', 'psychic']);

/** Armor types; Psychic damage is resisted by WIL instead of armor. */
export const ARMOR_TYPES = /** @type {const} */ (['kinetic', 'ballistic', 'energy']);

export const BODY_PLANS = /** @type {const} */ ([
  'humanoid',
  'quadruped',
  'winged',
  'serpentine',
  'manyLimbed',
  'machine',
]);

/**
 * Hit location tables. Each entry is [highest roll, location key], read after reversing the attack roll's digits.
 * A roll of 00 counts as 100.
 */
export const HIT_LOCATIONS = Object.freeze({
  humanoid: [
    [10, 'head'],
    [25, 'rightArm'],
    [40, 'leftArm'],
    [80, 'torso'],
    [90, 'rightLeg'],
    [100, 'leftLeg'],
  ],
  quadruped: [
    [10, 'head'],
    [20, 'rightForeleg'],
    [30, 'leftForeleg'],
    [70, 'body'],
    [80, 'rightHindLeg'],
    [90, 'leftHindLeg'],
    [100, 'tail'],
  ],
  winged: [
    [10, 'head'],
    [20, 'rightWing'],
    [30, 'leftWing'],
    [70, 'body'],
    [80, 'rightLeg'],
    [90, 'leftLeg'],
    [100, 'tail'],
  ],
  serpentine: [
    [15, 'head'],
    [85, 'body'],
    [100, 'tail'],
  ],
  manyLimbed: [
    [10, 'head'],
    [50, 'body'],
    [100, 'limb'],
  ],
  machine: [
    [10, 'sensors'],
    [30, 'propulsion'],
    [80, 'hull'],
    [100, 'systems'],
  ],
});

/** Vehicle hit locations (Chapter 16). */
export const VEHICLE_LOCATIONS = Object.freeze([
  [15, 'occupant'],
  [50, 'hull'],
  [70, 'propulsion'],
  [85, 'controls'],
  [100, 'systems'],
]);

export const LOCAL_LAW_RATINGS = /** @type {const} */ (['null', 'faint', 'present', 'rich', 'wild']);

/** Casting modifiers by mana rating (Chapter 9). Null mana blocks casting unless a Mana Reserve pays for it. */
export const MANA_MODIFIERS = Object.freeze({ null: null, faint: -30, present: 0, rich: 20, wild: 20 });

/** Power modifiers by Psi Field rating (Chapter 9). Null Psi Fields also double Strain. */
export const PSI_MODIFIERS = Object.freeze({ null: -40, faint: -20, present: 0, rich: 10, wild: 20 });

/** Minimum training and XP cost for each Tier of spell or power (Chapter 11). Index 0 is Tier 1. */
export const TIER_TRAINING = Object.freeze([0, 15, 30, 45]);
export const TIER_XP = Object.freeze([5, 10, 15, 20]);

export const THREATS = /** @type {const} */ (['minor', 'seasoned', 'veteran', 'elite', 'legendary']);

/** Default XP budget for each NPC threat (Game Master's Guide, Chapter 12). */
export const THREAT_XP = Object.freeze({ minor: 0, seasoned: 100, veteran: 250, elite: 500, legendary: 1000 });

export const WOUND_SEVERITIES = /** @type {const} */ (['minor', 'serious', 'grave', 'maiming', 'mortal']);

/** Status conditions shown on the token HUD (Chapter 15, plus the Bestiary's Swallowed). */
export const STATUS_IDS = /** @type {const} */ ([
  'prone',
  'stunned',
  'bleeding',
  'blinded',
  'deafened',
  'unconscious',
  'down',
  'bloodied',
  'breathless',
  'burning',
  'drenched',
  'restrained',
  'chilled',
  'corroding',
  'swallowed',
]);

/** Statuses the system sets and clears from Health; players never toggle them by hand. */
export const AUTOMATIC_STATUSES = Object.freeze(['down', 'bloodied']);

export const ELEMENTAL_CELLS = /** @type {const} */ (['incendiary', 'cryo', 'corrosive', 'shock', 'concussive']);

export const ECHO_TYPES = /** @type {const} */ (['alternateSelf', 'driftScar', 'record', 'homeRelic', 'rivalDrifter']);

/** Echoes needed for a Signature (Chapter 12). */
export const ECHOES_FOR_SIGNATURE = 5;

/** Kinds of ammunition. Loose ammo (arrows, bolts, shells, powder and shot) loads one round at a time; the rest load
 * as a whole magazine, power pack or elemental cell. Labelled as SYNTERRA.AmmoKind.<key>. */
export const AMMO_KINDS = /** @type {const} */ ([
  'arrows',
  'bolts',
  'shells',
  'powderAndShot',
  'magazine',
  'powerPack',
  'elementalCell',
]);

export const LOOSE_AMMO = /** @type {const} */ (['arrows', 'bolts', 'shells', 'powderAndShot']);

export const ITEM_CARRIED_STATES = /** @type {const} */ (['worn', 'equipped', 'carried', 'stored']);

export const POWER_TYPES = /** @type {const} */ (['none', 'battery', 'cell', 'network']);

export const CYBERWARE_POWER = /** @type {const} */ (['bio', 'cell', 'network']);

export const VEHICLE_POWER = /** @type {const} */ (['animal', 'fuel', 'cell', 'none']);
