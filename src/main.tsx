import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { playgama } from './sdk/playgama';

async function bootstrap(): Promise<void> {
  // Bridge initialization happens before the game mounts; standalone mode continues when unavailable.
  await playgama.init();
  createRoot(document.getElementById('root')!).render(<App />);
}

void bootstrap();
