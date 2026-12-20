import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceTutorial, createTutorialProgress, replayTutorial, skipTutorial, TUTORIAL_STEPS } from './tutorial';

test('tutorial advances only when the current action is completed', () => {
  const start = createTutorialProgress();
  assert.equal(advanceTutorial(start, 'jump'), start);
  const moved = advanceTutorial(start, 'move');
  assert.equal(moved.step, 1);
  const camera = advanceTutorial(moved, 'camera');
  assert.equal(camera.step, 2);
});

test('tutorial completes on the final step, can be skipped and replayed', () => {
  let progress = createTutorialProgress();
  for (const step of TUTORIAL_STEPS) progress = advanceTutorial(progress, step.id);
  assert.equal(progress.completed, true);
  assert.equal(skipTutorial().completed, true);
  assert.deepEqual(replayTutorial(), createTutorialProgress());
});
