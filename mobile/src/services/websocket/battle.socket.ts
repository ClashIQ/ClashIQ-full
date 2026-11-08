import { API_CONFIG } from '@/constants/config';
import { TokenStorage } from '@/services/api/storage';
import type {
  WSClientAction,
  WSServerEvent,
  WSFrame,
  WSQuestionPayload,
  WSOpponentProgressPayload,
  WSQuestionResultPayload,
  WSBattleCompletedPayload,
} from '@/types/api';

export type SocketStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

type EventCallback<T = any> = (payload: T) => void;

export class BattleSocketService {
  private ws: WebSocket | null = null;
  private status: SocketStatus = 'disconnected';
  private battleId: string | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private statusListeners: Set<(status: SocketStatus) => void> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeoutId: any = null;
  private serverClockOffsetMs = 0;

  constructor() {}

  public getStatus(): SocketStatus {
    return this.status;
  }

  public onStatusChange(callback: (status: SocketStatus) => void): () => void {
    this.statusListeners.add(callback);
    callback(this.status);
    return () => this.statusListeners.delete(callback);
  }

  private setStatus(newStatus: SocketStatus) {
    this.status = newStatus;
    this.statusListeners.forEach((cb) => cb(newStatus));
  }

  public async connect(battleId: string, customWsUrl?: string): Promise<void> {
    this.battleId = battleId;
    this.reconnectAttempts = 0;
    await this.initSocket(customWsUrl);
  }

  private async initSocket(customWsUrl?: string): Promise<void> {
    if (this.ws) {
      this.cleanup();
    }

    this.setStatus('connecting');

    const token = await TokenStorage.getAccessToken();
    const baseWsUrl = customWsUrl || API_CONFIG.WS_URL;
    const wsUrl = `${baseWsUrl}?token=${encodeURIComponent(token || '')}&battle_id=${encodeURIComponent(this.battleId || '')}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.setStatus('connected');
        this.reconnectAttempts = 0;
        // Join the battle room immediately on open
        if (this.battleId) {
          this.send('join_battle', { battleId: this.battleId });
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const frame: WSFrame = JSON.parse(event.data);
          this.dispatch(frame.type, frame.payload);
        } catch {
          // Non-JSON frame ignored
        }
      };

      this.ws.onerror = () => {
        this.setStatus('error');
      };

      this.ws.onclose = () => {
        if (this.status !== 'disconnected') {
          this.handleReconnect(customWsUrl);
        }
      };
    } catch {
      this.setStatus('error');
    }
  }

  private handleReconnect(customWsUrl?: string) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.setStatus('disconnected');
      return;
    }

    this.setStatus('reconnecting');
    this.reconnectAttempts += 1;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 10000);

    this.reconnectTimeoutId = setTimeout(() => {
      this.initSocket(customWsUrl);
    }, delay);
  }

  public send(action: WSClientAction | string, payload: any = {}): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    const frame: WSFrame = {
      type: action,
      payload,
    };
    this.ws.send(JSON.stringify(frame));
  }

  // Authoritative action helpers
  public sendPlayerReady(): void {
    this.send('player_ready', { battleId: this.battleId });
  }

  public submitAnswer(questionId: string, optionId: string, timeSpentMs: number): void {
    this.send('submit_answer', {
      battleId: this.battleId,
      questionId,
      optionId,
      timeSpentMs,
    });
  }

  // Subscribe to authoritative backend events
  public on<T = any>(event: WSServerEvent | string, callback: EventCallback<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  private dispatch(event: string, payload: any) {
    // If server provides deadline or timestamp, track clock offset
    if (payload?.serverTimeEpochMs) {
      this.serverClockOffsetMs = payload.serverTimeEpochMs - Date.now();
    }

    const cbs = this.listeners.get(event);
    if (cbs) {
      cbs.forEach((cb) => {
        try {
          cb(payload);
        } catch {
          // Listener error guarded
        }
      });
    }
  }

  public getServerNowEpochMs(): number {
    return Date.now() + this.serverClockOffsetMs;
  }

  public disconnect(): void {
    this.cleanup();
    this.setStatus('disconnected');
  }

  private cleanup(): void {
    if (this.reconnectTimeoutId) {
      clearTimeout(this.reconnectTimeoutId);
      this.reconnectTimeoutId = null;
    }
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }
}

// Export singleton instance
export const battleSocket = new BattleSocketService();

