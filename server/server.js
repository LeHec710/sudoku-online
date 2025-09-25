const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Configuration CORS
app.use(cors());
app.use(express.json());

// Serveur WebSocket
const wss = new WebSocket.Server({ server });

// Stockage en mémoire des salles et des connexions
const rooms = new Map();
const connections = new Map(); // Map clientId -> {ws, roomCode, playerName}

// Génère un ID unique pour les connexions
function generateClientId() {
  return Math.random().toString(36).substr(2, 9);
}

// Génère un code de salle aléatoire
function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Génère une grille de Sudoku (fonction simplifiée pour le serveur)
function generateSudokuGrid() {
  // Grille d'exemple simple pour les tests
  return [
    [5, 3, null, null, 7, null, null, null, null],
    [6, null, null, 1, 9, 5, null, null, null],
    [null, 9, 8, null, null, null, null, 6, null],
    [8, null, null, null, 6, null, null, null, 3],
    [4, null, null, 8, null, 3, null, null, 1],
    [7, null, null, null, 2, null, null, null, 6],
    [null, 6, null, null, null, null, 2, 8, null],
    [null, null, null, 4, 1, 9, null, null, 5],
    [null, null, null, null, 8, null, null, 7, 9]
  ];
}

// Structure d'une salle
class Room {
  constructor(code, creatorName) {
    this.code = code;
    this.players = [{
      id: null, // sera défini quand le créateur se connecte
      name: creatorName,
      isCreator: true
    }];
    this.grid = generateSudokuGrid();
    this.gameStarted = false;
    this.createdAt = new Date();
  }

  addPlayer(playerId, playerName) {
    // Vérifier si le joueur existe déjà
    const existingPlayer = this.players.find(p => p.name === playerName);
    if (existingPlayer) {
      existingPlayer.id = playerId;
      return true;
    }

    // Limiter à 4 joueurs max
    if (this.players.length >= 4) {
      return false;
    }

    this.players.push({
      id: playerId,
      name: playerName,
      isCreator: false
    });
    return true;
  }

  removePlayer(playerId) {
    this.players = this.players.filter(p => p.id !== playerId);
  }

  updateGrid(row, col, value, playerId) {
    // Vérifier que le joueur est dans la salle
    const player = this.players.find(p => p.id === playerId);
    if (!player) return false;

    this.grid[row][col] = value;
    return true;
  }

  getPlayerCount() {
    return this.players.filter(p => p.id !== null).length;
  }
}

// Fonction pour envoyer un message à tous les clients d'une salle
function broadcastToRoom(roomCode, message, excludeClientId = null) {
  console.log(`📡 Broadcast vers salle ${roomCode}:`, message.type, 'excluant:', excludeClientId);
  let sentCount = 0;
  
  connections.forEach((client, clientId) => {
    if (client.roomCode === roomCode && 
        clientId !== excludeClientId && 
        client.ws.readyState === WebSocket.OPEN) {
      console.log(`📤 Envoi broadcast à ${clientId}`);
      client.ws.send(JSON.stringify(message));
      sentCount++;
    }
  });
  
  console.log(`📡 Broadcast envoyé à ${sentCount} clients`);
}

// Fonction pour envoyer un message à un client spécifique
// Utilitaire pour envoyer un message à un client
function sendToClient(clientId, message) {
  const connection = connections.get(clientId);
  if (connection && connection.ws.readyState === WebSocket.OPEN) {
    try {
      const messageStr = JSON.stringify(message);
      console.log(`📤 Envoi message à ${clientId}:`, messageStr);
      connection.ws.send(messageStr);
    } catch (error) {
      console.error(`❌ Erreur envoi message à ${clientId}:`, error);
    }
  } else {
    console.warn(`⚠️  Impossible d'envoyer message à ${clientId}: connection fermée`);
  }
}

// Gestion des connexions WebSocket
wss.on('connection', (ws, request) => {
  const clientId = generateClientId();
  console.log('Nouvelle connexion WebSocket:', clientId, 'de', request.socket.remoteAddress);

  // Stocker la connexion
  connections.set(clientId, { ws, roomCode: null, playerName: null });

  ws.on('message', (data) => {
    try {
      console.log('📨 Message reçu de', clientId, ':', data.toString());
      const message = JSON.parse(data);
      handleMessage(clientId, message);
    } catch (error) {
      console.error('Erreur parsing message:', error);
      sendToClient(clientId, { type: 'error', message: 'Format de message invalide' });
    }
  });

  ws.on('close', (code, reason) => {
    console.log('Déconnexion WebSocket:', clientId, 'Code:', code, 'Raison:', reason.toString());
    handleDisconnect(clientId);
  });

  ws.on('error', (error) => {
    console.error('Erreur WebSocket pour', clientId, ':', error);
  });

  // Envoyer confirmation de connexion
  console.log('📤 Envoi confirmation connexion à', clientId);
  sendToClient(clientId, { type: 'connected', clientId });
});

// Gestionnaire des messages
function handleMessage(clientId, message) {
  console.log('🔄 Traitement message de', clientId, ':', message);
  const { type, data } = message;

  switch (type) {
    case 'create-room':
      console.log('🎯 Demande création salle par', clientId);
      handleCreateRoom(clientId, data);
      break;
    case 'join-room':
      console.log('🚪 Demande rejoindre salle par', clientId);
      handleJoinRoom(clientId, data);
      break;
    case 'update-cell':
      console.log('📝 Mise à jour cellule par', clientId);
      handleUpdateCell(clientId, data);
      break;
    case 'get-room-info':
      console.log('📋 Demande info salle par', clientId);
      handleGetRoomInfo(clientId, data);
      break;
    default:
      console.warn('⚠️ Type de message inconnu de', clientId, ':', type);
      sendToClient(clientId, { type: 'error', message: 'Type de message inconnu' });
  }
}

// Créer une nouvelle salle
function handleCreateRoom(clientId, data) {
  console.log('🏗️ Création salle - clientId:', clientId, 'data:', data);
  const { playerName } = data;
  let roomCode;
  
  // Générer un code unique
  do {
    roomCode = generateRoomCode();
  } while (rooms.has(roomCode));

  const room = new Room(roomCode, playerName);
  rooms.set(roomCode, room);

  // Mettre à jour la connexion
  const connection = connections.get(clientId);
  if (connection) {
    connection.roomCode = roomCode;
    connection.playerName = playerName;
    
    // Assigner l'ID au créateur
    const creator = room.players.find(p => p.isCreator);
    if (creator) {
      creator.id = clientId;
    }
  }

  console.log(`✅ Salle créée: ${roomCode} par ${playerName} (${clientId})`);

  const response = {
    type: 'room-created',
    data: {
      roomCode,
      grid: room.grid,
      players: room.players
    }
  };
  
  console.log('📤 Envoi réponse création salle:', response);
  sendToClient(clientId, response);
}

// Rejoindre une salle existante
function handleJoinRoom(clientId, data) {
  const { roomCode, playerName } = data;
  const room = rooms.get(roomCode);

  if (!room) {
    sendToClient(clientId, { type: 'join-error', data: { message: 'Salle introuvable' } });
    return;
  }

  if (!room.addPlayer(clientId, playerName)) {
    sendToClient(clientId, { type: 'join-error', data: { message: 'Salle pleine (maximum 4 joueurs)' } });
    return;
  }

  // Mettre à jour la connexion
  const connection = connections.get(clientId);
  if (connection) {
    connection.roomCode = roomCode;
    connection.playerName = playerName;
  }

  console.log(`${playerName} a rejoint la salle ${roomCode}`);

  // Notifier le nouveau joueur
  sendToClient(clientId, {
    type: 'room-joined',
    data: {
      roomCode,
      grid: room.grid,
      players: room.players
    }
  });

  // Notifier les autres joueurs
  broadcastToRoom(roomCode, {
    type: 'player-joined',
    data: {
      playerName,
      players: room.players
    }
  }, clientId);
}

// Mise à jour de la grille
function handleUpdateCell(clientId, data) {
  const { roomCode, row, col, value } = data;
  console.log(`📝 Mise à jour cellule [${row},${col}] = ${value} par ${clientId} dans salle ${roomCode}`);
  const room = rooms.get(roomCode);

  if (!room) {
    console.log(`❌ Salle ${roomCode} introuvable`);
    sendToClient(clientId, { type: 'error', data: { message: 'Salle introuvable' } });
    return;
  }

  console.log(`🎯 Tentative mise à jour grille dans salle ${roomCode}...`);
  if (room.updateGrid(row, col, value, clientId)) {
    console.log(`✅ Mise à jour grille acceptée, diffusion...`);
    // Diffuser la mise à jour à tous les joueurs de la salle
    broadcastToRoom(roomCode, {
      type: 'cell-updated',
      data: {
        row,
        col,
        value,
        playerId: clientId,
        grid: room.grid
      }
    });
  } else {
    console.log(`❌ Mise à jour grille rejetée`);
  }
}

// Obtenir les informations d'une salle
function handleGetRoomInfo(clientId, data) {
  const { roomCode } = data;
  const room = rooms.get(roomCode);
  
  if (room) {
    sendToClient(clientId, {
      type: 'room-info',
      data: {
        roomCode,
        players: room.players,
        grid: room.grid,
        gameStarted: room.gameStarted
      }
    });
  } else {
    sendToClient(clientId, { type: 'room-not-found' });
  }
}

// Gestion des déconnexions
function handleDisconnect(clientId) {
  const connection = connections.get(clientId);
  if (!connection) return;

  const { roomCode, playerName } = connection;
  
  // Retirer le joueur de la salle
  if (roomCode && rooms.has(roomCode)) {
    const room = rooms.get(roomCode);
    room.removePlayer(clientId);
    
    // Notifier les autres joueurs
    broadcastToRoom(roomCode, {
      type: 'player-left',
      data: {
        playerName,
        players: room.players
      }
    });

    // Supprimer la salle si elle est vide
    if (room.getPlayerCount() === 0) {
      rooms.delete(roomCode);
      console.log(`Salle ${roomCode} supprimée (vide)`);
    }
  }

  // Supprimer la connexion
  connections.delete(clientId);
}

// Route de test
app.get('/', (req, res) => {
  res.json({ 
    message: 'Serveur Sudoku multijoueur actif',
    rooms: rooms.size,
    connections: connections.size,
    timestamp: new Date().toISOString()
  });
});

// Nettoyage périodique des salles vides (toutes les 5 minutes)
setInterval(() => {
  rooms.forEach((room, roomCode) => {
    // Supprimer les salles vides depuis plus de 5 minutes
    if (room.getPlayerCount() === 0 && 
        (Date.now() - room.createdAt.getTime()) > 5 * 60 * 1000) {
      rooms.delete(roomCode);
      console.log(`Salle ${roomCode} nettoyée (inactive)`);
    }
  });
}, 5 * 60 * 1000);

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Serveur Sudoku WebSocket démarré sur le port ${PORT}`);
  console.log(`📱 Accessible depuis l'IP locale pour les tests mobiles`);
  console.log(`🔗 WebSocket URL: ws://localhost:${PORT}`);
});