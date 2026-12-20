export type SkillBranch = 'warrior' | 'explorer' | 'survivor';
export type SkillId =
  | 'warrior_edge' | 'warrior_tempo' | 'warrior_heavy' | 'warrior_airborne' | 'warrior_focus' | 'warrior_mastery'
  | 'explorer_vigor' | 'explorer_recovery' | 'explorer_glider' | 'explorer_hook_range' | 'explorer_hook_efficiency' | 'explorer_skybound'
  | 'survivor_hardy' | 'survivor_medic' | 'survivor_guard' | 'survivor_second_wind' | 'survivor_resilience' | 'survivor_instinct';

export interface SkillDefinition {
  id: SkillId;
  branch: SkillBranch;
  name: string;
  description: string;
  prerequisites: SkillId[];
}

export interface SkillBonuses {
  damageMultiplier: number;
  attackSpeedMultiplier: number;
  airborneDamageMultiplier: number;
  comboWindowBonus: number;
  staminaMaxBonus: number;
  staminaRegenMultiplier: number;
  glideFallMultiplier: number;
  grappleRangeMultiplier: number;
  grappleCooldownMultiplier: number;
  maxHpBonus: number;
  potionHealMultiplier: number;
  damageReduction: number;
}

export interface DailyRewardState {
  lastClaimUtcDate: string | null;
  streakDay: number;
}

export interface DailyReward {
  day: number;
  skyShards: number;
  potions: number;
  xp: number;
  xpBoosts: number;
}

export interface ProgressionState {
  version: 1;
  level: number;
  xp: number;
  skillPoints: number;
  unlockedSkills: SkillId[];
  xpBoosts: number;
  daily: DailyRewardState;
  tutorialCompleted: boolean;
  tutorialStep: number;
}

export const MAX_PLAYER_LEVEL = 30;
export const SKILL_RESPEC_COST = 10;

export const XP_REWARDS = {
  enemy: 35,
  crystal: 65,
  relic: 100,
  boss: 500,
  quest: 150,
  levelComplete: 220,
} as const;

export const DAILY_REWARDS: readonly DailyReward[] = [
  { day: 1, skyShards: 1, potions: 0, xp: 40, xpBoosts: 0 },
  { day: 2, skyShards: 1, potions: 1, xp: 0, xpBoosts: 0 },
  { day: 3, skyShards: 2, potions: 0, xp: 80, xpBoosts: 0 },
  { day: 4, skyShards: 2, potions: 1, xp: 0, xpBoosts: 0 },
  { day: 5, skyShards: 3, potions: 0, xp: 120, xpBoosts: 0 },
  { day: 6, skyShards: 3, potions: 0, xp: 0, xpBoosts: 1 },
  { day: 7, skyShards: 5, potions: 2, xp: 180, xpBoosts: 1 },
];

export const SKILL_TREE: readonly SkillDefinition[] = [
  { id: 'warrior_edge', branch: 'warrior', name: 'Tempered Edge', description: '+4% melee damage.', prerequisites: [] },
  { id: 'warrior_tempo', branch: 'warrior', name: 'Quick Tempo', description: 'Attack cooldowns are 3% shorter and combo timing is more forgiving.', prerequisites: ['warrior_edge'] },
  { id: 'warrior_heavy', branch: 'warrior', name: 'Heavy Impact', description: '+5% melee damage.', prerequisites: ['warrior_edge'] },
  { id: 'warrior_airborne', branch: 'warrior', name: 'Aerial Assault', description: '+4% damage while airborne.', prerequisites: ['warrior_tempo'] },
  { id: 'warrior_focus', branch: 'warrior', name: 'Battle Focus', description: 'Attack cooldowns are 4% shorter.', prerequisites: ['warrior_heavy'] },
  { id: 'warrior_mastery', branch: 'warrior', name: 'Wayfarer Mastery', description: '+6% melee damage.', prerequisites: ['warrior_airborne', 'warrior_focus'] },

  { id: 'explorer_vigor', branch: 'explorer', name: 'Trailblazer Vigor', description: '+8 maximum stamina.', prerequisites: [] },
  { id: 'explorer_recovery', branch: 'explorer', name: 'Wind Recovery', description: '+6% stamina regeneration.', prerequisites: ['explorer_vigor'] },
  { id: 'explorer_glider', branch: 'explorer', name: 'Glider Craft', description: 'Gliding descends 5% more slowly.', prerequisites: ['explorer_vigor'] },
  { id: 'explorer_hook_range', branch: 'explorer', name: 'Far Reach', description: '+6% grapple range.', prerequisites: ['explorer_recovery'] },
  { id: 'explorer_hook_efficiency', branch: 'explorer', name: 'Hook Efficiency', description: 'Grapple cooldown is 5% shorter.', prerequisites: ['explorer_glider'] },
  { id: 'explorer_skybound', branch: 'explorer', name: 'Skybound Reserve', description: '+8 maximum stamina.', prerequisites: ['explorer_hook_range', 'explorer_hook_efficiency'] },

  { id: 'survivor_hardy', branch: 'survivor', name: 'Hardy Frame', description: '+6 maximum health.', prerequisites: [] },
  { id: 'survivor_medic', branch: 'survivor', name: 'Field Medic', description: 'Healing potions restore 6% more health.', prerequisites: ['survivor_hardy'] },
  { id: 'survivor_guard', branch: 'survivor', name: 'Guarded Stance', description: 'Take 3% less damage.', prerequisites: ['survivor_hardy'] },
  { id: 'survivor_second_wind', branch: 'survivor', name: 'Second Wind', description: 'Healing potions restore 6% more health.', prerequisites: ['survivor_medic'] },
  { id: 'survivor_resilience', branch: 'survivor', name: 'Resilience', description: 'Take 3% less damage.', prerequisites: ['survivor_guard'] },
  { id: 'survivor_instinct', branch: 'survivor', name: 'Survivor Instinct', description: '+6 maximum health.', prerequisites: ['survivor_second_wind', 'survivor_resilience'] },
];

export const EMPTY_SKILL_BONUSES: SkillBonuses = {
  damageMultiplier: 1,
  attackSpeedMultiplier: 1,
  airborneDamageMultiplier: 1,
  comboWindowBonus: 0,
  staminaMaxBonus: 0,
  staminaRegenMultiplier: 1,
  glideFallMultiplier: 1,
  grappleRangeMultiplier: 1,
  grappleCooldownMultiplier: 1,
  maxHpBonus: 0,
  potionHealMultiplier: 1,
  damageReduction: 0,
};

export function createProgressionState(): ProgressionState {
  return {
    version: 1,
    level: 1,
    xp: 0,
    skillPoints: 0,
    unlockedSkills: [],
    xpBoosts: 0,
    daily: { lastClaimUtcDate: null, streakDay: 0 },
    tutorialCompleted: false,
    tutorialStep: 0,
  };
}

export function xpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(Number.isFinite(level) ? level : 1)));
  return 100 + safeLevel * 45;
}

export function normalizeProgressionState(value: unknown): ProgressionState {
  const fallback = createProgressionState();
  if (!value || typeof value !== 'object') return fallback;
  const raw = value as Partial<ProgressionState>;
  const validIds = new Set(SKILL_TREE.map((skill) => skill.id));
  const level = typeof raw.level === 'number' && Number.isFinite(raw.level)
    ? Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.floor(raw.level)))
    : 1;
  const unlockedSkills = Array.isArray(raw.unlockedSkills)
    ? [...new Set(raw.unlockedSkills.filter((id): id is SkillId => typeof id === 'string' && validIds.has(id as SkillId)))]
    : [];
  const daily = raw.daily && typeof raw.daily === 'object' ? raw.daily : fallback.daily;
  const lastClaimUtcDate = typeof daily.lastClaimUtcDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(daily.lastClaimUtcDate)
    ? daily.lastClaimUtcDate
    : null;
  const xp = typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, Math.floor(raw.xp)) : 0;
  return {
    version: 1,
    level,
    xp: level >= MAX_PLAYER_LEVEL ? 0 : xp % xpForNextLevel(level),
    skillPoints: typeof raw.skillPoints === 'number' && Number.isFinite(raw.skillPoints)
      ? Math.max(0, Math.min(99, Math.floor(raw.skillPoints)))
      : Math.max(0, level - 1 - unlockedSkills.length),
    unlockedSkills,
    xpBoosts: typeof raw.xpBoosts === 'number' && Number.isFinite(raw.xpBoosts)
      ? Math.max(0, Math.min(99, Math.floor(raw.xpBoosts)))
      : 0,
    daily: {
      lastClaimUtcDate,
      streakDay: typeof daily.streakDay === 'number' && Number.isFinite(daily.streakDay)
        ? Math.max(0, Math.min(7, Math.floor(daily.streakDay)))
        : 0,
    },
    tutorialCompleted: raw.tutorialCompleted === true,
    tutorialStep: raw.tutorialCompleted === true
      ? 8
      : typeof raw.tutorialStep === 'number' && Number.isFinite(raw.tutorialStep)
        ? Math.max(0, Math.min(7, Math.floor(raw.tutorialStep)))
        : 0,
  };
}

export function awardExperience(state: ProgressionState, baseAmount: number): { state: ProgressionState; gained: number; levelsGained: number } {
  const safeBase = Number.isFinite(baseAmount) ? Math.max(0, Math.floor(baseAmount)) : 0;
  if (safeBase === 0 || state.level >= MAX_PLAYER_LEVEL) return { state: { ...state }, gained: 0, levelsGained: 0 };
  const boosted = state.xpBoosts > 0;
  const gained = safeBase * (boosted ? 2 : 1);
  const next: ProgressionState = { ...state, xpBoosts: Math.max(0, state.xpBoosts - (boosted ? 1 : 0)) };
  next.xp += gained;
  let levelsGained = 0;
  while (next.level < MAX_PLAYER_LEVEL && next.xp >= xpForNextLevel(next.level)) {
    next.xp -= xpForNextLevel(next.level);
    next.level += 1;
    next.skillPoints = Math.min(99, next.skillPoints + 1);
    levelsGained += 1;
  }
  if (next.level >= MAX_PLAYER_LEVEL) next.xp = 0;
  return { state: next, gained, levelsGained };
}

export function purchaseSkill(state: ProgressionState, skillId: SkillId): { state: ProgressionState; purchased: boolean; reason: 'purchased' | 'unknown' | 'owned' | 'points' | 'prerequisite' } {
  const skill = SKILL_TREE.find((entry) => entry.id === skillId);
  if (!skill) return { state, purchased: false, reason: 'unknown' };
  if (state.unlockedSkills.includes(skillId)) return { state, purchased: false, reason: 'owned' };
  if (state.skillPoints <= 0) return { state, purchased: false, reason: 'points' };
  if (!skill.prerequisites.every((id) => state.unlockedSkills.includes(id))) {
    return { state, purchased: false, reason: 'prerequisite' };
  }
  return {
    state: { ...state, skillPoints: state.skillPoints - 1, unlockedSkills: [...state.unlockedSkills, skillId] },
    purchased: true,
    reason: 'purchased',
  };
}

export function respecSkills(state: ProgressionState, availableSkyShards: number, cost = SKILL_RESPEC_COST): { state: ProgressionState; remainingSkyShards: number; respeced: boolean } {
  const safeCost = Math.max(0, Math.floor(cost));
  if (availableSkyShards < safeCost) return { state, remainingSkyShards: availableSkyShards, respeced: false };
  return {
    state: { ...state, skillPoints: Math.min(99, state.skillPoints + state.unlockedSkills.length), unlockedSkills: [] },
    remainingSkyShards: availableSkyShards - safeCost,
    respeced: true,
  };
}

export function getSkillBonuses(state: ProgressionState): SkillBonuses {
  const bonuses = { ...EMPTY_SKILL_BONUSES };
  for (const id of state.unlockedSkills) {
    switch (id) {
      case 'warrior_edge': bonuses.damageMultiplier += 0.04; break;
      case 'warrior_tempo': bonuses.attackSpeedMultiplier *= 0.97; bonuses.comboWindowBonus += 0.18; break;
      case 'warrior_heavy': bonuses.damageMultiplier += 0.05; break;
      case 'warrior_airborne': bonuses.airborneDamageMultiplier += 0.04; break;
      case 'warrior_focus': bonuses.attackSpeedMultiplier *= 0.96; break;
      case 'warrior_mastery': bonuses.damageMultiplier += 0.06; break;
      case 'explorer_vigor': bonuses.staminaMaxBonus += 8; break;
      case 'explorer_recovery': bonuses.staminaRegenMultiplier += 0.06; break;
      case 'explorer_glider': bonuses.glideFallMultiplier *= 0.95; break;
      case 'explorer_hook_range': bonuses.grappleRangeMultiplier += 0.06; break;
      case 'explorer_hook_efficiency': bonuses.grappleCooldownMultiplier *= 0.95; break;
      case 'explorer_skybound': bonuses.staminaMaxBonus += 8; break;
      case 'survivor_hardy': bonuses.maxHpBonus += 6; break;
      case 'survivor_medic': bonuses.potionHealMultiplier += 0.06; break;
      case 'survivor_guard': bonuses.damageReduction += 0.03; break;
      case 'survivor_second_wind': bonuses.potionHealMultiplier += 0.06; break;
      case 'survivor_resilience': bonuses.damageReduction += 0.03; break;
      case 'survivor_instinct': bonuses.maxHpBonus += 6; break;
    }
  }
  bonuses.damageReduction = Math.min(0.12, bonuses.damageReduction);
  return bonuses;
}

function utcDateKey(now: number | Date): string {
  const date = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(date.getTime())) return '1970-01-01';
  return date.toISOString().slice(0, 10);
}

function daysBetweenUtc(a: string, b: string): number {
  const first = Date.parse(`${a}T00:00:00.000Z`);
  const second = Date.parse(`${b}T00:00:00.000Z`);
  return Math.round((second - first) / 86_400_000);
}

export function getDailyRewardStatus(state: ProgressionState, now: number | Date = Date.now()): 'claimable' | 'claimed' {
  return state.daily.lastClaimUtcDate === utcDateKey(now) ? 'claimed' : 'claimable';
}

export function claimDailyReward(state: ProgressionState, now: number | Date = Date.now()): { state: ProgressionState; reward: DailyReward | null; reason: 'claimed' | 'already_claimed' } {
  const today = utcDateKey(now);
  if (state.daily.lastClaimUtcDate === today) return { state, reward: null, reason: 'already_claimed' };
  const consecutive = state.daily.lastClaimUtcDate !== null && daysBetweenUtc(state.daily.lastClaimUtcDate, today) === 1;
  const day = consecutive ? (state.daily.streakDay % 7) + 1 : 1;
  const reward = DAILY_REWARDS[day - 1];
  let next: ProgressionState = {
    ...state,
    xpBoosts: Math.min(99, state.xpBoosts + reward.xpBoosts),
    daily: { lastClaimUtcDate: today, streakDay: day },
  };
  if (reward.xp > 0) next = awardExperience(next, reward.xp).state;
  return { state: next, reward, reason: 'claimed' };
}
