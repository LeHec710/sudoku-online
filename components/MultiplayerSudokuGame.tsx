import React, { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { SudokuBoard } from './SudokuBoard';
import { CellUpdate, MESSAGE_TYPES, Player, webSocketService } from '../services/socketService';
import { SudokuGenerator, SudokuGrid } from '../utils/sudoku';

interface MultiplayerSudokuGameProps {
  roomData: {
    roomCode: string;
    grid: SudokuGrid;
    players: Player[];
  };
  sendMessage: (message: string) => void;
  lastMessage: MessageEvent<string> | null;
  onLeaveRoom: () => void;
}

export const MultiplayerSudokuGame: React.FC<MultiplayerSudokuGameProps> = ({ 
  roomData, 
  sendMessage,
  lastMessage,
  onLeaveRoom 
}) => {
  const [currentGrid, setCurrentGrid] = useState<SudokuGrid>(roomData.grid);
  const [players, setPlayers] = useState<Player[]>(roomData.players);

  // Écouter les messages WebSocket
  useEffect(() => {
    if (lastMessage !== null) {
      try {
        const message = JSON.parse(lastMessage.data);
        const result = webSocketService.handleMessage(message);
        
        if (result?.shouldPropagate) {
          handleWebSocketMessage(result.type, result.data);
        }
      } catch (error) {
        console.error('Erreur parsing message WebSocket:', error);
      }
    }
  }, [lastMessage]);

  // Gestionnaire des messages WebSocket spécifiques au jeu
  const handleWebSocketMessage = useCallback((type: string, data: any) => {
    switch (type) {
      case MESSAGE_TYPES.CELL_UPDATED:
        handleCellUpdate(data);
        break;
      
      case MESSAGE_TYPES.PLAYER_JOINED:
        handlePlayerJoined(data);
        break;
      
      case MESSAGE_TYPES.PLAYER_LEFT:
        handlePlayerLeft(data);
        break;
      
      case MESSAGE_TYPES.ERROR:
        Alert.alert('Erreur', data?.message || 'Une erreur est survenue');
        break;
    }
  }, []);

  const handleCellUpdate = useCallback((update: CellUpdate) => {
    // Mettre à jour la grille avec les changements des autres joueurs
    setCurrentGrid(update.grid);

    // Vérifier si le jeu est terminé
    if (SudokuGenerator.isGridComplete(update.grid) && 
        SudokuGenerator.isGridValid(update.grid)) {
      setTimeout(() => {
        Alert.alert('🎉 Partie terminée!', 'La grille a été résolue avec succès!');
      }, 100);
    }
  }, []);

  const handlePlayerJoined = useCallback((data: { playerName: string; players: Player[] }) => {
    setPlayers(data.players);
    Alert.alert('🎯 Nouveau joueur', `${data.playerName} a rejoint la partie!`);
  }, []);

  const handlePlayerLeft = useCallback((data: { players: Player[] }) => {
    setPlayers(data.players);
    Alert.alert('👋 Joueur parti', 'Un joueur a quitté la partie');
  }, []);

  const handleCellUpdate2 = useCallback((row: number, col: number, value: number | null) => {
    // Envoyer la mise à jour au serveur
    webSocketService.updateCell(row, col, value, sendMessage);
  }, [sendMessage]);

  const handleLeaveRoom = useCallback(() => {
    Alert.alert(
      'Quitter la salle',
      'Êtes-vous sûr de vouloir quitter la partie?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Quitter', 
          style: 'destructive',
          onPress: () => {
            webSocketService.cleanup();
            onLeaveRoom();
          }
        }
      ]
    );
  }, [onLeaveRoom]);

  // Nettoyage lors du démontage du composant
  useEffect(() => {
    return () => {
      webSocketService.cleanup();
    };
  }, []);

  return (
    <SudokuBoard
      initialGrid={currentGrid}
      isMultiplayer={true}
      onCellUpdate={handleCellUpdate2}
      roomCode={roomData.roomCode}
      players={players}
      customActions={[
        {
          label: 'Quitter',
          onPress: handleLeaveRoom,
          style: 'danger'
        }
      ]}
    />
  );
};