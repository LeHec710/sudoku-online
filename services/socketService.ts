import { SudokuGrid } from '../utils/sudoku';

// Configuration du serveur - changez l'IP selon votre configuration
const getServerURL = () => {
  if (__DEV__) {
    // Utiliser l'IP locale pour que les téléphones physiques puissent se connecter
    // Changez cette IP par la vôtre si nécessaire
    return 'ws://192.168.1.154:3001';
  }
  return 'ws://your-server-url:3001';
};

export interface Player {
  id: string;
  name: string;
  isCreator: boolean;
}

export interface RoomData {
  roomCode: string;
  grid: SudokuGrid;
  players: Player[];
  gameStarted?: boolean;
}

export interface CellUpdate {
  row: number;
  col: number;
  value: number | null;
  playerId: string;
  grid: SudokuGrid;
}

export interface WebSocketMessage {
  type: string;
  data?: any;
}

// Types de messages WebSocket
export const MESSAGE_TYPES = {
  // Client to Server
  CREATE_ROOM: 'create-room',
  JOIN_ROOM: 'join-room',
  UPDATE_CELL: 'update-cell',
  GET_ROOM_INFO: 'get-room-info',
  
  // Server to Client
  CONNECTED: 'connected',
  ROOM_CREATED: 'room-created',
  ROOM_JOINED: 'room-joined',
  JOIN_ERROR: 'join-error',
  PLAYER_JOINED: 'player-joined',
  PLAYER_LEFT: 'player-left',
  CELL_UPDATED: 'cell-updated',
  ROOM_INFO: 'room-info',
  ROOM_NOT_FOUND: 'room-not-found',
  ERROR: 'error'
};

// Classe pour gérer les promesses en attente
class PendingPromises {
  private promises = new Map<string, { resolve: Function; reject: Function; timeout: any }>();

  add(key: string, resolve: Function, reject: Function, timeoutMs = 5000) {
    // Nettoyer une éventuelle promesse existante
    this.remove(key);
    
    const timeout = setTimeout(() => {
      this.reject(key, new Error(`Timeout: ${key}`));
    }, timeoutMs);

    this.promises.set(key, { resolve, reject, timeout });
  }

  resolve(key: string, data: any) {
    const promise = this.promises.get(key);
    if (promise) {
      clearTimeout(promise.timeout);
      promise.resolve(data);
      this.promises.delete(key);
    }
  }

  reject(key: string, error: Error) {
    const promise = this.promises.get(key);
    if (promise) {
      clearTimeout(promise.timeout);
      promise.reject(error);
      this.promises.delete(key);
    }
  }

  remove(key: string) {
    const promise = this.promises.get(key);
    if (promise) {
      clearTimeout(promise.timeout);
      this.promises.delete(key);
    }
  }

  clear() {
    this.promises.forEach(promise => clearTimeout(promise.timeout));
    this.promises.clear();
  }
}

class WebSocketService {
  private pendingPromises = new PendingPromises();
  private currentRoom: string | null = null;
  private clientId: string | null = null;

  constructor() {
    // Pas de window.addEventListener dans React Native
  }

  getServerURL() {
    return getServerURL();
  }

  setClientId(clientId: string) {
    this.clientId = clientId;
  }

  getCurrentRoom() {
    return this.currentRoom;
  }

  setCurrentRoom(roomCode: string | null) {
    this.currentRoom = roomCode;
  }

  // Créer une nouvelle salle
  createRoom(playerName: string, sendMessage: (message: any) => void): Promise<RoomData> {
    return new Promise((resolve, reject) => {
      const promiseKey = 'create-room';
      
      // Ajouter la promesse en attente
      this.pendingPromises.add(promiseKey, resolve, reject, 10000); // Timeout 10s
      
      // Envoyer le message (react-use-websocket attend une chaîne JSON)
      sendMessage(JSON.stringify({
        type: MESSAGE_TYPES.CREATE_ROOM,
        data: { playerName }
      }));
    });
  }

  // Rejoindre une salle existante
  joinRoom(roomCode: string, playerName: string, sendMessage: (message: any) => void): Promise<RoomData> {
    return new Promise((resolve, reject) => {
      const promiseKey = 'join-room';
      
      // Ajouter la promesse en attente
      this.pendingPromises.add(promiseKey, resolve, reject, 10000); // Timeout 10s
      
      // Envoyer le message (react-use-websocket attend une chaîne JSON)
      sendMessage(JSON.stringify({
        type: MESSAGE_TYPES.JOIN_ROOM,
        data: { roomCode, playerName }
      }));
    });
  }

  // Mettre à jour une cellule
  updateCell(row: number, col: number, value: number | null, sendMessage: (message: any) => void) {
    if (!this.currentRoom) {
      console.error('❌ Pas de salle active');
      return;
    }

    sendMessage(JSON.stringify({
      type: MESSAGE_TYPES.UPDATE_CELL,
      data: {
        roomCode: this.currentRoom,
        row,
        col,
        value
      }
    }));
  }

  // Gérer les messages entrants
  handleMessage(message: WebSocketMessage): {
    type: string;
    data?: any;
    shouldPropagate?: boolean;
  } | null {
    const { type, data } = message;
    console.log('📩 Message WebSocket reçu:', type, data);

    switch (type) {
      case MESSAGE_TYPES.CONNECTED:
        console.log('✅ Connecté au serveur WebSocket:', data?.clientId);
        if (data?.clientId) {
          this.setClientId(data.clientId);
        }
        return { type, data, shouldPropagate: true };

      case MESSAGE_TYPES.ROOM_CREATED:
        console.log('🎯 Salle créée:', data?.roomCode);
        if (data?.roomCode) {
          this.setCurrentRoom(data.roomCode);
        }
        this.pendingPromises.resolve('create-room', data);
        return { type, data, shouldPropagate: true };

      case MESSAGE_TYPES.ROOM_JOINED:
        console.log('🚪 Rejoint la salle:', data?.roomCode);
        if (data?.roomCode) {
          this.setCurrentRoom(data.roomCode);
        }
        this.pendingPromises.resolve('join-room', data);
        return { type, data, shouldPropagate: true };

      case MESSAGE_TYPES.JOIN_ERROR:
        console.error('❌ Erreur lors du join:', data?.message);
        this.pendingPromises.reject('join-room', new Error(data?.message || 'Erreur inconnue'));
        return { type, data, shouldPropagate: true };

      case MESSAGE_TYPES.PLAYER_JOINED:
      case MESSAGE_TYPES.PLAYER_LEFT:
      case MESSAGE_TYPES.CELL_UPDATED:
        console.log('📡 Événement de jeu:', type);
        // Ces messages doivent être propagés aux composants
        return { type, data, shouldPropagate: true };

      case MESSAGE_TYPES.ERROR:
        console.error('❌ Erreur serveur:', data?.message);
        return { type, data, shouldPropagate: true };

      default:
        console.warn('⚠️ Type de message inconnu:', type);
        return null;
    }
  }

  // Nettoyer les ressources
  cleanup() {
    this.pendingPromises.clear();
    this.currentRoom = null;
    this.clientId = null;
  }
}

// Instance singleton
export const webSocketService = new WebSocketService();