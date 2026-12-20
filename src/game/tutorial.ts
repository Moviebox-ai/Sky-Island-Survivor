export type TutorialAction = 'move' | 'camera' | 'jump' | 'attack' | 'heal' | 'grapple' | 'dodge' | 'inventory';

export interface TutorialStep {
  id: TutorialAction;
  title: string;
  description: string;
  hint: string;
}

export interface TutorialProgress {
  step: number;
  completed: boolean;
}

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  { id: 'move', title: 'Move around', description: 'Explore the island and approach the glowing Sky Crystals.', hint: 'WASD / Arrow Keys · Left joystick' },
  { id: 'camera', title: 'Look around', description: 'Rotate the camera to inspect platforms and distant islands.', hint: 'Drag the view · Right mouse drag · Touch camera area' },
  { id: 'jump', title: 'Jump and glide', description: 'Jump, then keep holding Jump while descending to deploy your glider.', hint: 'Space · Jump touch button' },
  { id: 'attack', title: 'Fight back', description: 'Face a nearby enemy and use your equipped weapon.', hint: 'F · Attack touch button' },
  { id: 'heal', title: 'Recover health', description: 'Use a healing potion when your health is below maximum.', hint: 'H · Heal from the HUD' },
  { id: 'grapple', title: 'Use the grappling hook', description: 'Aim at a glowing anchor and pull yourself across the gap.', hint: 'G / Right-click · Hook touch button' },
  { id: 'dodge', title: 'Dodge danger', description: 'Roll in a direction to evade attacks. The opening part grants brief invulnerability.', hint: 'Ctrl / Alt · Roll touch button' },
  { id: 'inventory', title: 'Check your inventory', description: 'Review materials, craft upgrades and equip a stronger weapon.', hint: 'Backpack button in the HUD' },
];

export function createTutorialProgress(): TutorialProgress {
  return { step: 0, completed: false };
}

export function advanceTutorial(progress: TutorialProgress, action: TutorialAction): TutorialProgress {
  if (progress.completed || TUTORIAL_STEPS[progress.step]?.id !== action) return progress;
  const nextStep = progress.step + 1;
  return nextStep >= TUTORIAL_STEPS.length
    ? { step: TUTORIAL_STEPS.length, completed: true }
    : { step: nextStep, completed: false };
}

export function skipTutorial(): TutorialProgress {
  return { step: TUTORIAL_STEPS.length, completed: true };
}

export function replayTutorial(): TutorialProgress {
  return createTutorialProgress();
}

import type { ProgressionState } from './skills';

export function readTutorialProgress(state: ProgressionState): TutorialProgress {
  return { step: state.tutorialCompleted ? TUTORIAL_STEPS.length : state.tutorialStep, completed: state.tutorialCompleted };
}

export function saveTutorialProgress(state: ProgressionState, progress: TutorialProgress): ProgressionState {
  return {
    ...state,
    tutorialStep: Math.min(TUTORIAL_STEPS.length, Math.max(0, progress.step)),
    tutorialCompleted: progress.completed,
  };
}
