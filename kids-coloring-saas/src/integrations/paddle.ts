export interface PaddleCheckoutEvent {
  name: string;
}

export interface PaddleV2 {
  Environment: {
    set: (environment: 'sandbox') => void;
  };
  Initialize: (options: {
    token: string;
    eventCallback: (event: PaddleCheckoutEvent) => void;
  }) => void;
  Checkout: {
    open: (options: {
      items: Array<{ priceId: string; quantity: number }>;
      customer: { email: string };
      customData: { userId: string };
    }) => void;
  };
}

declare global {
  interface Window {
    Paddle?: PaddleV2;
  }
}

const PADDLE_SCRIPT_URL = 'https://cdn.paddle.com/paddle/v2/paddle.js';

let scriptPromise: Promise<PaddleV2> | null = null;
let initializedToken: string | null = null;
let activeEventCallback: ((event: PaddleCheckoutEvent) => void) | null = null;

function loadPaddleScript(): Promise<PaddleV2> {
  if (window.Paddle) return Promise.resolve(window.Paddle);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<PaddleV2>((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>('script[data-colorjoy-paddle-v2]');
    if (!script) {
      script = document.createElement('script');
      script.src = PADDLE_SCRIPT_URL;
      script.async = true;
      script.dataset.colorjoyPaddleV2 = 'true';
    }

    const handleLoad = () => {
      if (window.Paddle) resolve(window.Paddle);
      else reject(new Error('Paddle.js loaded without initializing its API.'));
    };
    const handleError = () => reject(new Error('Unable to load Paddle.js.'));

    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });
    if (!script.isConnected) document.head.appendChild(script);
  }).catch((error: unknown) => {
    scriptPromise = null;
    throw error;
  });

  return scriptPromise;
}

export async function initializePaddleV2(
  token: string,
  eventCallback: (event: PaddleCheckoutEvent) => void,
): Promise<PaddleV2> {
  if (!token || token === 'YOUR_PADDLE_CLIENT_TOKEN') {
    throw new Error('Paddle client token is not configured.');
  }

  const paddle = await loadPaddleScript();
  activeEventCallback = eventCallback;

  if (initializedToken && initializedToken !== token) {
    throw new Error('Paddle.js is already initialized with a different token.');
  }
  if (!initializedToken) {
    if (token.startsWith('test_')) paddle.Environment.set('sandbox');
    paddle.Initialize({
      token,
      eventCallback: (event) => activeEventCallback?.(event),
    });
    initializedToken = token;
  }

  return paddle;
}
