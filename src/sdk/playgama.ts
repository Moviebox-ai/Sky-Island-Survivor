// Playgama Bridge HTML5 SDK compatibility adapter.
// Integrates cleanly when window.bridge is injected by the Playgama hosting shell,
// and gracefully no-ops in standalone browser / local environments.

interface PlaygamaBridgeLike {
  initialize?: () => Promise<void>;
  platform?: {
    sendMessage?: (message: string) => void;
    id?: string;
  };
  advertisement?: {
    showInterstitial?: () => Promise<void>;
  };
  storage?: {
    get?: (keys: string[]) => Promise<Record<string, unknown>>;
    set?: (data: Record<string, unknown>) => Promise<void>;
  };
}

declare global {
  interface Window {
    bridge?: PlaygamaBridgeLike;
  }
}

class PlaygamaAdapter {
  private initialized = false;

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    const bridge = window.bridge;
    if (!bridge || typeof bridge.initialize !== 'function') return;
    try {
      await bridge.initialize();
      bridge.platform?.sendMessage?.('game_ready');
    } catch {
      // Ignore outside Playgama host
    }
  }

  public notifyGameReady(): void {
    try {
      window.bridge?.platform?.sendMessage?.('game_ready');
    } catch {
      // Ignore
    }
  }

  public notifyGameplayStart(): void {
    try {
      window.bridge?.platform?.sendMessage?.('gameplay_started');
    } catch {
      // Ignore
    }
  }

  public notifyGameplayStop(): void {
    try {
      window.bridge?.platform?.sendMessage?.('gameplay_stopped');
    } catch {
      // Ignore
    }
  }
}

export const playgama = new PlaygamaAdapter();
