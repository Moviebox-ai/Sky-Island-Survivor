import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { SettingsModal } from './components/SettingsModal';
import { OutcomeModal, PauseModal } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { TouchControls } from './components/TouchControls';
import { AudioManager } from './engine/audio';
import { SkyWorldEngine } from './engine/SkyWorldEngine';
import { loadBestScore, loadSettings, saveSettings } from './game/storage';
import type { GamePhase, GameSettings, HudSnapshot, RunSummary } from './game/types';
import { TOTAL_CRYSTALS, TOTAL_ISLANDS } from './game/worldData';
import { playgama } from './sdk/playgama';

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia('(pointer: coarse)').matches
  );
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  hp: 100,
  maxHp: 100,
  crystalsCollected: [false, false, false, false, false],
  crystalCount: 0,
  totalCrystals: TOTAL_CRYSTALS,
  score: 0,
  bestScore: loadBestScore(),
  islandId: 1,
  islandName: 'Dawn Meadow Haven',
  totalIslands: TOTAL_ISLANDS,
  portalUnlocked: false,
  elapsedSeconds: 0,
  checkpointId: 1,
  damageTaken: 0,
  bannerText: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SkyWorldEngine | null>(null);
  const audioRef = useRef<AudioManager | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchCapable, setIsTouchCapable] = useState(() => detectTouchDevice());

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const updateTouch = () => setIsTouchCapable(detectTouchDevice());
    mq.addEventListener?.('change', updateTouch);
    return () => mq.removeEventListener?.('change', updateTouch);
  }, []);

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
        playgama.notifyGameplayStop();
      },
      onPhaseChange: (nextPhase) => {
        setPhase(nextPhase);
      },
      onContextLost: (lost) => setContextLost(lost),
      onReady: () => {
        setIsReady(true);
        void playgama.init();
      },
    });
    engineRef.current = engine;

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
    setRunSummary(null);
    setSettingsOpen(false);
    engineRef.current?.startNewGame();
    playgama.notifyGameplayStart();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
    playgama.notifyGameplayStop();
  }, []);

  const handleResume = useCallback(() => {
    setSettingsOpen(false);
    engineRef.current?.resumeGame();
    playgama.notifyGameplayStart();
  }, []);

  const handleTitle = useCallback(() => {
    setRunSummary(null);
    setSettingsOpen(false);
    engineRef.current?.returnToTitle();
    playgama.notifyGameplayStop();
  }, []);

  const handleTouchInput = useCallback(
    (joyX: number, joyY: number, jumpHeld: boolean, sprintHeld: boolean) => {
      engineRef.current?.setTouchInput(joyX, joyY, jumpHeld, sprintHeld);
    },
    [],
  );

  const handleCameraDrag = useCallback((dx: number, dy: number) => {
    engineRef.current?.rotateCameraByDelta(dx, dy);
  }, []);

  const showTouchControls =
    phase === 'playing' &&
    !settingsOpen &&
    (settings.touchControls === 'on' ||
      (settings.touchControls === 'auto' && isTouchCapable));

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0b1628]">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        data-testid="game-viewport"
        className="absolute inset-0 w-full h-full"
      />

      {/* Initial Loading Overlay */}
      {!isReady && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0b1628] text-slate-100 p-6">
          <div className="font-display text-2xl sm:text-3xl font-bold mb-2">
            Sky Island Survivor
          </div>
          <div className="text-sm text-sky-200/80">Preparing floating sanctuaries...</div>
        </div>
      )}

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-center">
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
          onStart={handleStart}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Active Playing HUD */}
      {isReady && phase === 'playing' && (
        <GameHud
          hud={hud}
          muted={settings.muted}
          onToggleMute={toggleMute}
          onPause={handlePause}
          onRestart={handleStart}
          onOpenSettings={() => {
            engineRef.current?.pauseGame();
            setSettingsOpen(true);
          }}
        />
      )}

      {/* Mobile Touch Controls */}
      {showTouchControls && (
        <TouchControls
          onTouchInput={handleTouchInput}
          onCameraDrag={handleCameraDrag}
        />
      )}

      {/* Pause Modal */}
      {isReady && phase === 'paused' && !settingsOpen && (
        <PauseModal
          hud={hud}
          onResume={handleResume}
          onRestart={handleStart}
          onOpenSettings={() => setSettingsOpen(true)}
          onTitle={handleTitle}
        />
      )}

      {/* Victory / Defeat Modal */}
      {isReady && (phase === 'victory' || phase === 'defeat') && runSummary && (
        <OutcomeModal
          summary={runSummary}
          onPlayAgain={handleStart}
          onTitle={handleTitle}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onChange={handleSettingsChange}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
