import type { ControlCustomization } from './types';

export interface ComputedControlLayout {
  joySize: number;
  joyRadius: number;
  joyLeft: number;
  joyBottom: number;
  jumpSize: number;
  jumpRight: number;
  jumpBottom: number;
  sprintSize: number;
  sprintRight: number;
  sprintBottom: number;
  grappleSize: number;
  grappleRight: number;
  grappleBottom: number;
  dodgeSize: number;
  dodgeRight: number;
  dodgeBottom: number;
  hudButtonSize: number;
  opacity: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeControlLayout(
  controls: ControlCustomization,
  stageWidth: number,
  stageHeight: number,
  compact: boolean,
): ComputedControlLayout {
  const safeW = Math.max(320, stageWidth);
  const safeH = Math.max(280, stageHeight);

  const btnScale = clamp(controls.buttonScale, 0.8, 1.65);
  const joyScale = clamp(controls.joystickScale, 0.8, 1.55);
  const hudScale = clamp(controls.hudButtonScale, 0.85, 1.45);
  const opacity = clamp(controls.buttonOpacity, 0.45, 1.0);

  const joySize = Math.round((compact ? 104 : 114) * joyScale);
  const jumpSize = Math.round((compact ? 74 : 84) * btnScale);
  const sprintSize = Math.round((compact ? 58 : 66) * btnScale);
  const grappleSize = Math.round(jumpSize * 0.82);
  const dodgeSize = Math.round(jumpSize * 0.82);
  const hudButtonSize = Math.round((compact ? 42 : 44) * hudScale);

  const marginX = compact ? 20 : 28;
  const marginY = compact ? 16 : 26;

  const joyLeft = clamp(
    marginX + controls.joyOffset.x,
    8,
    Math.max(8, safeW - joySize - 8),
  );
  const joyBottom = clamp(
    marginY + controls.joyOffset.y,
    8,
    Math.max(8, safeH - joySize - 8),
  );

  const jumpRight = clamp(
    marginX + controls.jumpOffset.x,
    8,
    Math.max(8, safeW - jumpSize - 8),
  );
  const jumpBottom = clamp(
    marginY + controls.jumpOffset.y,
    8,
    Math.max(8, safeH - jumpSize - 8),
  );

  const sprintGap = Math.round(14 * btnScale);
  const sprintRight = clamp(
    marginX + jumpSize + sprintGap + controls.sprintOffset.x,
    8,
    Math.max(8, safeW - sprintSize - 8),
  );
  const sprintBottom = clamp(
    marginY + Math.round(4 * btnScale) + controls.sprintOffset.y,
    8,
    Math.max(8, safeH - sprintSize - 8),
  );

  const grappleRight = clamp(marginX + jumpSize + 18 + controls.grappleOffset.x, 8, Math.max(8, safeW - grappleSize - 8));
  const grappleBottom = clamp(marginY + jumpSize + 12 + controls.grappleOffset.y, 8, Math.max(8, safeH - grappleSize - 8));
  const dodgeRight = clamp(marginX + jumpSize + 18 + controls.dodgeOffset.x, 8, Math.max(8, safeW - dodgeSize - 8));
  const dodgeBottom = clamp(marginY + controls.dodgeOffset.y, 8, Math.max(8, safeH - dodgeSize - 8));

  return {
    joySize,
    joyRadius: Math.round(joySize * 0.37),
    joyLeft,
    joyBottom,
    jumpSize,
    jumpRight,
    jumpBottom,
    sprintSize,
    sprintRight,
    sprintBottom,
    grappleSize,
    grappleRight,
    grappleBottom,
    dodgeSize,
    dodgeRight,
    dodgeBottom,
    hudButtonSize,
    opacity,
  };
}
