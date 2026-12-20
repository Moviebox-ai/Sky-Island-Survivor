import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlCustomizerModal } from './components/ControlCustomizerModal';
import { GameHud } from './components/GameHud';
import { InventoryModal } from './components/InventoryModal';
import { SkillTreeModal } from './components/SkillTreeModal';
import { WorldMapModal } from './components/WorldMapModal';
import { TutorialOverlay } from './components/TutorialOverlay';
import { LeaderboardModal } from './components/LeaderboardModal';
import { SettingsModal } from './components/SettingsModal';
import { OutcomeModal, PauseModal } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { AudioManager } from './engine/audio';
import { SkyWorldEngine } from './engine/SkyWorldEngine';
import {
  loadBestScore,
  loadProgressionState,
  loadSavedJourney,
  loadSettings,
  loadUnlockedLands,
  saveSettings,
} from './game/storage';
import type { GamePhase, GameSettings, HudSnapshot, RunSummary, SavedJourney } from './game/types';
import type { ProgressionState, SkillId } from './game/skills';
import { TUTORIAL_STEPS } from './game/tutorial';
import { TOTAL_CRYSTALS, TOTAL_ISLANDS, TOTAL_RELICS } from './game/worldData';
import { playgama } from './sdk/playgama';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

async function tryLockLandscapeOrientation(): Promise<void> {
  try {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };
    if (!document.fullscreenElement) {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        await docEl.webkitRequestFullscreen();
      }
    }
  } catch {
    // Fullscreen may be blocked inside embedded iframes; CSS landscape fallback handles it.
  }
  try {
    const ori = screen.orientation as ScreenOrientation & {
      lock?: (orientation: string) => Promise<void>;
    };
    if (ori && typeof ori.lock === 'function') {
      await ori.lock('landscape');
    }
  } catch {
    // Orientation lock unsupported or restricted in current context.
  }
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  hp: 100,
  maxHp: 100,
  stamina: 100,
  playerLevel: 1,
  experience: 0,
  experienceToNextLevel: 145,
  skillPoints: 0,
  comboCount: 0,
  bossName: 'The Sky Warden',
  bossHp: 900,
  bossMaxHp: 900,
  bossActive: false,
  tutorialStep: 0,
  tutorialCompleted: false,
  objectiveLabel: 'Gather Sky Crystals',
  objectiveDistance: 0,
  objectiveBearing: 0,
  crystalsCollected: Array.from({ length: TOTAL_CRYSTALS }, () => false),
  crystalCount: 0,
  totalCrystals: TOTAL_CRYSTALS,
  relicCount: 0,
  totalRelics: TOTAL_RELICS,
  isGliding: false,
  score: 0,
  bestScore: loadBestScore(),
  islandId: 1,
  islandName: 'Dawn Meadow Haven',
  totalIslands: TOTAL_ISLANDS,
  level: 1,
  environmentName: 'Sky Islands',
  portalUnlocked: false,
  elapsedSeconds: 0,
  checkpointId: 1,
  damageTaken: 0,
  bannerText: null,
  healingPotions: 2,
  weaponName: 'Wayfarer Blade',
  skyShards: 0,
  emberCores: 0,
  frostOre: 0,
  unlockedWeapons: ['starter_blade'],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkyWorldEngine | null>(null);
  const audioRef = useRef<AudioManager | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [savedJourney, setSavedJourney] = useState<SavedJourney | null>(() => loadSavedJourney());
  const [unlockedLands, setUnlockedLands] = useState<number>(() => loadUnlockedLands());
  const [progression, setProgression] = useState<ProgressionState>(() => loadProgressionState());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [rewardedAvailable, setRewardedAvailable] = useState(false);
  const [canReviveWithAd, setCanReviveWithAd] = useState(false);
  const [canDoubleRewardWithAd, setCanDoubleRewardWithAd] = useState(false);
  const leaderboardReturnPhase = useRef<GamePhase>('title');
  const [isReady, setIsReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchCapable, setIsTouchCapable] = useState(() => detectTouchDevice());
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const isRotatedLandscape = viewport.height > viewport.width;
  const stageWidth = isRotatedLandscape ? viewport.height : viewport.width;
  const stageHeight = isRotatedLandscape ? viewport.width : viewport.height;
  const isWideStage = stageWidth >= 640;
  const isCompactLandscape = stageHeight < 500;

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const updateTouch = () => setIsTouchCapable(detectTouchDevice());
    mq.addEventListener?.('change', updateTouch);
    return () => mq.removeEventListener?.('change', updateTouch);
  }, []);

  useEffect(() => {
    const updateViewport = () => {
      const visualViewport = window.visualViewport;
      setViewport({
        width: Math.round(visualViewport?.width ?? window.innerWidth),
        height: Math.round(visualViewport?.height ?? window.innerHeight),
      });
    };

    updateViewport();
    window.addEventListener('resize', updateViewport);
    window.addEventListener('orientationchange', updateViewport);
    window.visualViewport?.addEventListener('resize', updateViewport);
    window.visualViewport?.addEventListener('scroll', updateViewport);

    return () => {
      window.removeEventListener('resize', updateViewport);
      window.removeEventListener('orientationchange', updateViewport);
      window.visualViewport?.removeEventListener('resize', updateViewport);
      window.visualViewport?.removeEventListener('scroll', updateViewport);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setRotatedLandscape(isRotatedLandscape);
  }, [isRotatedLandscape]);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const initialSettings = loadSettings();
    const audio = new AudioManager(initialSettings);
    audioRef.current = audio;

    const engine = new SkyWorldEngine(mountEl, initialSettings, audio, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onRunComplete: (summary) => {
        setRunSummary(summary);
        playgama.notifyGameplayStop(summary.outcome, summary.level);
        void playgama.submitRunScores(summary);
        setCanReviveWithAd(summary.outcome === 'defeat' && (engineRef.current?.canRewardedRevive() ?? false));
        setCanDoubleRewardWithAd(summary.outcome === 'victory' && (engineRef.current?.canDoubleRewardWithAd() ?? false));
      },
      onAchievementUnlocked: (id) => { void playgama.unlockAchievement(id); },
      onLevelComplete: (level) => {
        if (level === 1) {
          playgama.notifyGameplayStop('victory', 1);
          playgama.notifyGameplayStart(2);
        }
        const currentEngine = engineRef.current;
        currentEngine?.pauseForAd();
        void playgama.showInterstitial('level_completed').finally(() => currentEngine?.resumeAfterAd());
      },
      onPhaseChange: (nextPhase) => {
        setPhase(nextPhase);
      },
      onContextLost: (lost) => setContextLost(lost),
      onReady: () => {
        setIsReady(true);
        setRewardedAvailable(playgama.isRewardedSupported());
        playgama.notifyGameReady();
      },
      onProgressUpdated: () => {
        setSavedJourney(loadSavedJourney());
        setUnlockedLands(loadUnlockedLands());
        setProgression(loadProgressionState());
      },
    });
    engineRef.current = engine;
    playgama.setLifecycleHandlers({
      onPause: (paused) => engineRef.current?.setPlatformPaused(paused),
      onAudioEnabled: (enabled) => engineRef.current?.setPlatformAudioEnabled(enabled),
    });
    engine.setRotatedLandscape(window.innerHeight > window.innerWidth);

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startNewGame(false);
      playgama.notifyGameplayStart();
    } else {
      document.body.dataset.state = 'title';
    }

    return () => {
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, []);

  const handleSettingsChange = useCallback((next: GameSettings) => {
    setSettings(next);
    saveSettings(next);
    engineRef.current?.updateSettings(next);
  }, []);

  const toggleMute = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveSettings(next);
      engineRef.current?.updateSettings(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMute]);

  const handleStart = useCallback(() => {
    if (isTouchCapable) {
      void tryLockLandscapeOrientation();
    }
    setRunSummary(null);
    setCanReviveWithAd(false);
    setCanDoubleRewardWithAd(false);
    setSettingsOpen(false);
    engineRef.current?.startNewGame();
    playgama.notifyGameplayStart(1);
  }, [isTouchCapable]);

  const handleRestart = useCallback(() => {
    const currentEngine = engineRef.current;
    setRunSummary(null);
    setCanReviveWithAd(false);
    setCanDoubleRewardWithAd(false);
    setSettingsOpen(false);
    currentEngine?.pauseForAd();
    void playgama.showInterstitial('game_restart').finally(() => {
      currentEngine?.resumeAfterAd();
      currentEngine?.startNewGame();
      playgama.notifyGameplayStart(1);
    });
  }, []);

  const handleContinueSaved = useCallback(() => {
    if (!savedJourney) {
      handleStart();
      return;
    }
    if (isTouchCapable) {
      void tryLockLandscapeOrientation();
    }
    setRunSummary(null);
    setSettingsOpen(false);
    engineRef.current?.startFromSavedJourney(savedJourney);
    playgama.notifyGameplayStart(savedJourney.level ?? 1);
  }, [isTouchCapable, savedJourney, handleStart]);

  const handleContinueAfterDefeat = useCallback(() => {
    setRunSummary(null);
    setSettingsOpen(false);
    engineRef.current?.continueFromCheckpoint();
    playgama.notifyGameplayStart(hud.level);
  }, [hud.level]);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  useEffect(() => {
    const pauseWhenBackgrounded = () => {
      if (document.visibilityState === 'hidden' && phase === 'playing') {
        handlePause();
      }
    };
    document.addEventListener('visibilitychange', pauseWhenBackgrounded);
    window.addEventListener('pagehide', pauseWhenBackgrounded);
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenBackgrounded);
      window.removeEventListener('pagehide', pauseWhenBackgrounded);
    };
  }, [phase, handlePause]);

  const handleResume = useCallback(() => {
    setSettingsOpen(false);
    engineRef.current?.resumeGame();
  }, []);

  const handleTitle = useCallback(() => {
    setRunSummary(null);
    setSettingsOpen(false);
    engineRef.current?.returnToTitle();
  }, []);

  const handleOpenLeaderboards = useCallback(() => {
    leaderboardReturnPhase.current = phase;
    if (phase === 'playing') engineRef.current?.pauseGame();
    setLeaderboardOpen(true);
  }, [phase]);

  const handleCloseLeaderboards = useCallback(() => {
    setLeaderboardOpen(false);
    if (leaderboardReturnPhase.current === 'playing') engineRef.current?.resumeGame();
  }, []);

  const handleRewardedPotion = useCallback(async () => {
    const currentEngine = engineRef.current;
    currentEngine?.pauseForAd();
    const rewarded = await playgama.showRewarded('free_healing_potion');
    currentEngine?.resumeAfterAd();
    if (rewarded) currentEngine?.grantRewardedPotion();
  }, []);

  const handleRewardedRevive = useCallback(async () => {
    const currentEngine = engineRef.current;
    if (!currentEngine || !canReviveWithAd) return;
    currentEngine.pauseForAd();
    const rewarded = await playgama.showRewarded('revive_after_death');
    currentEngine.resumeAfterAd();
    if (rewarded && currentEngine.reviveAfterRewardedAd()) {
      setRunSummary(null);
      setCanReviveWithAd(false);
      playgama.notifyGameplayStart(hud.level);
    }
  }, [canReviveWithAd, hud.level]);

  const handleDoubleReward = useCallback(async () => {
    const currentEngine = engineRef.current;
    if (!currentEngine || !canDoubleRewardWithAd) return;
    currentEngine.pauseForAd();
    const rewarded = await playgama.showRewarded('double_level_reward');
    currentEngine.resumeAfterAd();
    if (rewarded && currentEngine.doubleLevelRewardAfterAd()) setCanDoubleRewardWithAd(false);
  }, [canDoubleRewardWithAd]);

  const handleTouchInput = useCallback(
    (joyX: number, joyY: number, jumpHeld: boolean, sprintHeld: boolean) => {
      engineRef.current?.setTouchInput(joyX, joyY, jumpHeld, sprintHeld);
    },
    [],
  );

  const handleCameraDrag = useCallback((dx: number, dy: number) => {
    engineRef.current?.rotateCameraByDelta(dx, dy);
  }, []);

  const handleTouchAttack = useCallback(() => {
    engineRef.current?.attack();
  }, []);

  const handleTouchGrapple = useCallback(() => { engineRef.current?.grapple(); }, []);
  const handleTouchDodge = useCallback(() => { engineRef.current?.dodge(); }, []);

  const handleCraftWeapon = useCallback((weapon: 'storm_sabre' | 'frost_axe') => {
    engineRef.current?.craftWeaponUpgrade(weapon);
  }, []);

  const handleEquipWeapon = useCallback((weapon: 'starter_blade' | 'storm_sabre' | 'frost_axe') => {
    engineRef.current?.equipWeapon(weapon);
  }, []);

  useEffect(() => {
    const action = phase === 'playing' && !hud.tutorialCompleted
      ? TUTORIAL_STEPS[hud.tutorialStep]?.id
      : undefined;
    if (action) document.body.dataset.tutorialAction = action;
    else delete document.body.dataset.tutorialAction;
    return () => { delete document.body.dataset.tutorialAction; };
  }, [phase, hud.tutorialStep, hud.tutorialCompleted]);

  const showTouchControls =
    phase === 'playing' &&
    !settingsOpen &&
    !inventoryOpen &&
    !customizerOpen &&
    !skillsOpen &&
    !mapOpen &&
    !leaderboardOpen &&
    (settings.touchControls === 'on' ||
      (settings.touchControls === 'auto' && isTouchCapable));

  return (
    <main
      className={
        isRotatedLandscape
          ? 'overflow-hidden bg-[#0b1628]'
          : 'relative w-full h-full overflow-hidden bg-[#0b1628]'
      }
      style={
        isRotatedLandscape
          ? {
              position: 'fixed',
              top: 0,
              left: `${viewport.width}px`,
              width: `${viewport.height}px`,
              height: `${viewport.width}px`,
              transformOrigin: 'top left',
              transform: 'rotate(90deg)',
            }
          : undefined
      }
    >
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        data-testid="game-viewport"
        className="absolute inset-0 w-full h-full"
      />

      {/* Initial Loading Overlay */}
      {!isReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#0b1628] text-slate-100 p-6">
          <div className="font-display text-2xl sm:text-3xl font-bold mb-2">
            Sky Island Survivor
          </div>
          <div className="text-sm text-sky-200/80">Preparing floating sanctuaries...</div>
        </div>
      )}

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-center">
          <div className="hud-panel rounded-xl p-6 max-w-sm">
            <h2 className="font-display text-xl font-bold text-white mb-2">
              Graphics Context Interrupted
            </h2>
            <p className="text-sm text-slate-300 mb-4">
              Your device temporarily paused 3D rendering. Reload or tap below to resume.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {isReady && phase === 'title' && (
        <TitleScreen
          bestScore={hud.bestScore}
          savedJourney={savedJourney}
          unlockedLands={unlockedLands}
          onStart={handleStart}
          onContinue={handleContinueSaved}
          onOpenSettings={() => setSettingsOpen(true)}
          progression={progression}
          onClaimDailyReward={() => engineRef.current?.claimDailyReward()}
          onOpenLeaderboards={handleOpenLeaderboards}
          rewardedAvailable={rewardedAvailable}
          onWatchPotionAd={handleRewardedPotion}
          compact={isCompactLandscape}
        />
      )}

      {/* Active Playing HUD */}
      {isReady && phase === 'playing' && !customizerOpen && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          onToggleMute={toggleMute}
          onPause={handlePause}
          onRestart={handleRestart}
          onOpenInventory={() => { engineRef.current?.recordTutorialAction('inventory'); setInventoryOpen(true); }}
          onUsePotion={() => engineRef.current?.usePotion()}
          onOpenSkills={() => { engineRef.current?.pauseGame(); setSkillsOpen(true); }}
          onOpenSettings={() => {
            engineRef.current?.pauseGame();
            setSettingsOpen(true);
          }}
          onOpenMap={() => { engineRef.current?.pauseGame(); setMapOpen(true); }}
          miniMapEnabled={settings.miniMapEnabled}
          isWideStage={isWideStage}
          compact={isCompactLandscape}
          hudButtonScale={settings.controls.hudButtonScale}
        
          hudScale={settings.hudScale ?? 1}
          hudStyle={settings.hudStyle ?? 'minimal'}
          miniMapSize={settings.miniMapSize ?? 'small'}/>
      )}

      {inventoryOpen && phase === 'playing' && (
        <InventoryModal
          hud={hud}
          onCraft={handleCraftWeapon}
          onEquip={handleEquipWeapon}
          onClose={() => setInventoryOpen(false)}
        />
      )}

      {/* Mobile Touch Controls */}
      {showTouchControls && (
        <TouchControls
          onTouchInput={handleTouchInput}
          onCameraDrag={handleCameraDrag}
          onAttack={handleTouchAttack}
          onGrapple={handleTouchGrapple}
          onDodge={handleTouchDodge}
          controls={settings.controls}
          rotatedLandscape={isRotatedLandscape}
          stageWidth={stageWidth}
          stageHeight={stageHeight}
          compact={isCompactLandscape}
        
          hapticsEnabled={settings.hapticsEnabled ?? true}
          leftHandedMode={settings.leftHandedMode ?? false}
          floatingJoystick={settings.floatingJoystick ?? false}
          grappleAvailable={hud.grappleAvailable ?? false}
          dodgeCooldown={hud.dodgeCooldown ?? 0}
          weaponName={hud.weaponName}
          comboCount={hud.comboCount}/>
      )}

      {/* Pause Modal */}
      {isReady && phase === 'paused' && !settingsOpen && !customizerOpen && !skillsOpen && !mapOpen && !leaderboardOpen && (
        <PauseModal
          hud={hud}
          onResume={handleResume}
          onRestart={handleStart}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenCustomizer={() => setCustomizerOpen(true)}
          onTitle={handleTitle}
          compact={isCompactLandscape}
        />
      )}

      {leaderboardOpen && <LeaderboardModal onClose={handleCloseLeaderboards} />}

      {mapOpen && hud.mapData && (
        <WorldMapModal snapshot={hud.mapData} onClose={() => { setMapOpen(false); engineRef.current?.resumeGame(); }} />
      )}

      {phase === 'playing' && !hud.tutorialCompleted && !settingsOpen && !inventoryOpen && !skillsOpen && !mapOpen && !customizerOpen && (
        <TutorialOverlay step={hud.tutorialStep} onSkip={() => engineRef.current?.skipTutorial()} />
      )}

      {skillsOpen && (
        <SkillTreeModal
          progression={progression}
          skyShards={hud.skyShards}
          onUnlock={(id: SkillId) => {
            engineRef.current?.purchaseSkill(id);
            setProgression(loadProgressionState());
          }}
          onRespec={() => {
            engineRef.current?.respecSkills();
            setProgression(loadProgressionState());
          }}
          onClose={() => {
            setSkillsOpen(false);
            engineRef.current?.resumeGame();
          }}
        />
      )}

      {/* Victory / Defeat Modal */}
      {isReady && (phase === 'victory' || phase === 'defeat') && runSummary && (
        <OutcomeModal
          summary={runSummary}
          onPlayAgain={handleRestart}
          onContinueCheckpoint={
            phase === 'defeat' ? handleContinueAfterDefeat : undefined
          }
          onTitle={handleTitle}
          canReviveWithAd={rewardedAvailable && canReviveWithAd}
          onReviveWithAd={handleRewardedRevive}
          canDoubleRewardWithAd={rewardedAvailable && canDoubleRewardWithAd}
          onDoubleRewardWithAd={handleDoubleReward}
          onOpenLeaderboards={handleOpenLeaderboards}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && !customizerOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
          onReplayTutorial={() => {
            engineRef.current?.replayTutorial();
            setSettingsOpen(false);
            if (phase === 'paused') engineRef.current?.resumeGame();
          }}
          onOpenCustomizer={() => {
            setSettingsOpen(false);
            setCustomizerOpen(true);
          }}
        />
      )}

      {/* Interactive Button Size & Position Customizer */}
      {customizerOpen && (
        <ControlCustomizerModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setCustomizerOpen(false)}
          rotatedLandscape={isRotatedLandscape}
          stageWidth={stageWidth}
          stageHeight={stageHeight}
          compact={isCompactLandscape}
        />
      )}
    </main>
  );
}
