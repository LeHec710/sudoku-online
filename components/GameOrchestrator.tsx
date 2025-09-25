import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import useWebSocket, { ReadyState } from 'react-use-websocket';
import { MESSAGE_TYPES, RoomData, webSocketService } from '../services/socketService';
import { GameMenu } from './GameMenu';
import { MultiplayerSudokuGame } from './MultiplayerSudokuGame';
import { SudokuGame } from './SudokuGame';
import { ThemedView } from './themed-view';

type GameMode = 'menu' | 'solo' | 'connecting' | 'multiplayer';

export const GameOrchestrator: React.FC = () => {
  const [gameMode, setGameMode] = useState<GameMode>('menu');
  const [roomData, setRoomData] = useState<RoomData | null>(null);
  const [connectingMessage, setConnectingMessage] = useState('');
  const [isWebSocketEnabled, setIsWebSocketEnabled] = useState(false);

  // Configuration WebSocket conditionnelle
  const { sendMessage, lastMessage, readyState } = useWebSocket(
    isWebSocketEnabled ? webSocketService.getServerURL() : null,
    {
      shouldReconnect: () => false, // Désactiver la reconnexion automatique
      reconnectAttempts: 0,
      reconnectInterval: 0,
      onOpen: () => {
        console.log('🔗 WebSocket connecté, readyState:', ReadyState.OPEN);
      },
      onClose: (event) => {
        console.log('❌ WebSocket fermé, code:', event.code, 'raison:', event.reason);
      },
    }
  );

  // Écouter les messages WebSocket pour les opérations d'orchestration
  React.useEffect(() => {
    if (lastMessage !== null && isWebSocketEnabled) {
      try {
        const message = JSON.parse(lastMessage.data);
        const result = webSocketService.handleMessage(message);
        
        if (result?.shouldPropagate && result.type === MESSAGE_TYPES.ROOM_CREATED) {
          setRoomData(result.data);
          setGameMode('multiplayer');
          Alert.alert(
            '🎯 Salle créée!', 
            `Code de la salle: ${result.data?.roomCode}\n\nPartagez ce code avec vos amis pour qu'ils puissent vous rejoindre!`
          );
        } else if (result?.shouldPropagate && result.type === MESSAGE_TYPES.ROOM_JOINED) {
          setRoomData(result.data);
          setGameMode('multiplayer');
          Alert.alert('🚪 Salle rejointe!', `Bienvenue dans la salle ${result.data?.roomCode}!`);
        }
      } catch (error) {
        console.error('Erreur parsing message WebSocket:', error);
      }
    }
  }, [lastMessage, isWebSocketEnabled]);

  const handlePlaySolo = useCallback(() => {
    setGameMode('solo');
  }, []);

  const handleCreateRoom = useCallback(async (playerName: string) => {
    setGameMode('connecting');
    setConnectingMessage('Connexion au serveur...');
    setIsWebSocketEnabled(true);

    // Attendre que la connexion soit établie - on utilisera le message 'connected'
    try {
      // Attendre un délai fixe pour que la connexion s'établisse
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setConnectingMessage('Création de la salle...');

      // Créer la salle via WebSocket
      await webSocketService.createRoom(playerName, sendMessage);
      
    } catch (error) {
      console.error('Erreur lors de la création de la salle:', error);
      Alert.alert(
        'Erreur', 
        'Impossible de créer la salle. Vérifiez que le serveur est démarré.',
        [{ text: 'OK', onPress: () => {
          setGameMode('menu');
          setIsWebSocketEnabled(false);
        }}]
      );
    }
  }, [sendMessage, readyState]);

    const handleJoinRoom = useCallback(async (roomCode: string, playerName: string) => {
    console.log('🚪 handleJoinRoom appelé avec:', roomCode, playerName);
    setGameMode('connecting');
    setConnectingMessage('Connexion au serveur...');
    setIsWebSocketEnabled(true);

    // Attendre que la connexion soit établie
    try {
      // Attendre un délai fixe pour que la connexion s'établisse
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setConnectingMessage(`Rejoindre la salle ${roomCode}...`);

      // Rejoindre la salle via WebSocket
      await webSocketService.joinRoom(roomCode, playerName, sendMessage);
      
    } catch (error) {
      console.error('Erreur lors du join:', error);
      Alert.alert(
        'Erreur', 
        error instanceof Error ? error.message : 'Impossible de rejoindre la salle',
        [{ text: 'OK', onPress: () => {
          setGameMode('menu');
          setIsWebSocketEnabled(false);
        }}]
      );
    }
  }, [sendMessage, readyState]);

  const handleBackToMenu = useCallback(() => {
    setGameMode('menu');
    setRoomData(null);
    setIsWebSocketEnabled(false);
    webSocketService.cleanup();
  }, []);

  const renderConnecting = () => (
    <View style={styles.connectingContainer}>
      <ActivityIndicator size="large" color="#2196f3" />
      <Text style={styles.connectingText}>{connectingMessage}</Text>
      <Text style={styles.connectionStatus}>
        État: {readyState === ReadyState.CONNECTING ? 'Connexion...' : 
               readyState === ReadyState.OPEN ? 'Connecté' :
               readyState === ReadyState.CLOSING ? 'Fermeture...' :
               readyState === ReadyState.CLOSED ? 'Fermé' : 'Inconnu'}
      </Text>
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      {gameMode === 'menu' && (
        <GameMenu 
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onPlaySolo={handlePlaySolo}
        />
      )}
      
      {gameMode === 'solo' && (
        <SudokuGame onGameComplete={handleBackToMenu} />
      )}
      
      {gameMode === 'connecting' && renderConnecting()}
      
      {gameMode === 'multiplayer' && roomData && (
        <MultiplayerSudokuGame 
          roomData={roomData}
          sendMessage={sendMessage}
          lastMessage={lastMessage}
          onLeaveRoom={handleBackToMenu}
        />
      )}
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  connectingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  connectingText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  connectionStatus: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});