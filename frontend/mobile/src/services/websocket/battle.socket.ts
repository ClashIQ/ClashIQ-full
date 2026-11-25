import { API_CONFIG } from '@/constants/config';
import { TokenStorage } from '@/services/api/storage';
import type { WSServerEvent } from '@/types/api';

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
  private readyBattleId: string | null = null;
  private listeners: Map<string, Set<EventCallback>> = new Map();
  private statusListeners: Set<(status: SocketStatus) => void> = new Set();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectTimeoutId: any = null;
  private serverClockOffsetMs = 0;
  private connectionAttempt = 0;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private lastMessageAt = 0;

  constructor() {}

  public getStatus(): SocketStatus {
    return this.status;
  }

  public getBattleId(): string | null {
    return this.battleId;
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
    if (this.battleId !== battleId) this.readyBattleId = null;
    this.battleId = battleId;
    this.reconnectAttempts = 0;
    await this.initSocket(customWsUrl);
  }

  public async switchBattle(battleId: string): Promise<void> {
    if (this.ws?.readyState !== WebSocket.OPEN) {
      await this.connect(battleId);
      return;
    }
    this.battleId = battleId;
    this.readyBattleId = null;
    this.send('join_battle', { battle_id: battleId });
  }

  private async initSocket(customWsUrl?: string): Promise<void> {
    if (this.ws) {
      this.cleanup();
    }

    this.setStatus('connecting');
    const attempt = ++this.connectionAttempt;
    const token = await TokenStorage.getAccessToken();
    if (attempt !== this.connectionAttempt || !this.battleId) return;
    const baseWsUrl = customWsUrl || API_CONFIG.WS_URL;
    // Step 1: Open WebSocket Connection: ws://<HOST>/ws?token=<ACCESS_TOKEN>
    const wsUrl = `${baseWsUrl}?token=${encodeURIComponent(token || '')}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.setStatus('connected');
        this.reconnectAttempts = 0;
        this.lastMessageAt = Date.now();
        this.heartbeatInterval = setInterval(() => {
          if (Date.now() - this.lastMessageAt > 45000) {
            this.ws?.close();
            return;
          }
          this.send('heartbeat');
        }, 15000);

        // Step 2: Join Battle Room immediately on open
        if (this.battleId) {
          this.send('join_battle', { battle_id: this.battleId });
          if (this.readyBattleId === this.battleId) {
            this.sendPlayerReady(this.battleId);
            this.requestBattleState();
          }
        }
      };

      this.ws.onmessage = (event) => {
        if (attempt !== this.connectionAttempt) return;
        this.lastMessageAt = Date.now();
        try {
          const data = JSON.parse(event.data);
          const eventType = data.event_type || data.type;
          if (eventType) {
            this.dispatch(eventType, data.payload && typeof data.payload === 'object'
              ? { ...data, ...data.payload }
              : data);
          }
        } catch {
          // Ignore non-JSON frames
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
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 8000);

    this.reconnectTimeoutId = setTimeout(() => {
      this.initSocket(customWsUrl);
    }, delay);
  }

  public send(eventType: string, data: Record<string, any> = {}): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }

    // Server contract: payload must have event_type at root
    const payload = {
      event_type: eventType,
      battle_id: data.battle_id || this.battleId,
      ...data,
    };

    try {
      this.ws.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  // Step 3: Send Player Ready
  public sendPlayerReady(battleId?: string): void {
    const id = battleId || this.battleId;
    if (!id) return;
    if (id === this.battleId) this.readyBattleId = id;
    this.send('player_ready', { battle_id: id });
  }

  public requestBattleState(): boolean {
    return this.send('sync_battle');
  }

  // Step 6: Submit Answer
  public submitAnswer(questionId: string, selectedOptionId: string, responseTimeMs: number): boolean {
    if (!this.battleId) return false;

    return this.send('submit_answer', {
      battle_id: this.battleId,
      payload: {
        question_id: questionId,
        selected_option_id: selectedOptionId,
        response_time_ms: responseTimeMs,
      },
    });
  }

  // Rematch controls
  public requestRematch(battleId?: string): void {
    const id = battleId || this.battleId;
    if (!id) return;
    this.send('request_rematch', { battle_id: id });
  }

  public acceptRematch(battleId?: string): void {
    const id = battleId || this.battleId;
    if (!id) return;
    this.send('accept_rematch', { battle_id: id });
  }

  public declineRematch(battleId?: string): void {
    const id = battleId || this.battleId;
    if (!id) return;
    this.send('decline_rematch', { battle_id: id });
  }

  // Subscribe to backend events
  public on<T = any>(event: WSServerEvent | string, callback: EventCallback<T>): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  private dispatch(event: string, data: any) {
    const serverTime = Date.parse(data?.timestamp);
    if (Number.isFinite(serverTime)) this.serverClockOffsetMs = serverTime - Date.now();

    const cbs = this.listeners.get(event);
    if (cbs) {
      cbs.forEach((cb) => {
        try {
          cb(data.payload && typeof data.payload === 'object'
            ? { ...data, ...data.payload }
            : data);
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
    this.connectionAttempt++;
    this.cleanup();
    this.battleId = null;
    this.readyBattleId = null;
    this.setStatus('disconnected');
  }

  private cleanup(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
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
