export interface GoogleCredentialResponse { credential?: string }
export interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    auto_select: boolean;
    ux_mode: 'popup';
  }): void;
  renderButton(parent: HTMLElement, options: {
    type: 'standard'; theme: 'filled_black' | 'outline'; size: 'large';
    text: 'signin_with' | 'continue_with'; width: number;
  }): void;
  disableAutoSelect(): void;
}

type GoogleWindow = Window & { google?: { accounts?: { id?: GoogleIdentity } } };
let loading: Promise<GoogleIdentity> | undefined;

export function loadGoogleIdentity(): Promise<GoogleIdentity> {
  const existing = (window as GoogleWindow).google?.accounts?.id;
  if (existing) return Promise.resolve(existing);
  if (loading) return loading;
  loading = new Promise<GoogleIdentity>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    const timeout = window.setTimeout(() => fail(), 15000);
    const fail = () => {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error('Could not load Google sign-in. Check your connection and try again.'));
    };
    script.onerror = fail;
    script.onload = () => {
      const identity = (window as GoogleWindow).google?.accounts?.id;
      if (!identity) { fail(); return; }
      window.clearTimeout(timeout);
      resolve(identity);
    };
    document.head.appendChild(script);
  }).catch((error: unknown) => { loading = undefined; throw error; });
  return loading;
}

export async function clearGoogleSession(): Promise<void> {
  (window as GoogleWindow).google?.accounts?.id?.disableAutoSelect();
}
