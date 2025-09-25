import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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
  const [gameState, setGameState] = useState(() => ({
    currentGrid: roomData.grid,
    originalPuzzle: roomData.grid.map(row => [...row]), // Grille initiale (immutable)
    selectedCell: null as [number, number] | null,
  }));

  const [players, setPlayers] = useState<Player[]>(roomData.players);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);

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
    setGameState(prev => ({
      ...prev,
      currentGrid: update.grid,
      selectedCell: null
    }));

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

  const handleCellPress = useCallback((row: number, col: number) => {
    // Ne pas permettre de modifier les cases pré-remplies
    if (gameState.originalPuzzle[row][col] !== null) {
      return;
    }

    setGameState(prev => ({
      ...prev,
      selectedCell: [row, col]
    }));
  }, [gameState.originalPuzzle]);

  const handleNumberSelect = useCallback((number: number) => {
    if (!gameState.selectedCell) return;

    const [row, col] = gameState.selectedCell;
    
    // Ne pas permettre de modifier les cases pré-remplies
    if (gameState.originalPuzzle[row][col] !== null) {
      return;
    }

    // Vérifier si le mouvement est valide
    const testGrid = gameState.currentGrid.map(r => [...r]);
    testGrid[row][col] = null; // Retirer temporairement pour tester
    
    if (!SudokuGenerator.isValidMove(testGrid, row, col, number)) {
      Alert.alert('⚠️ Mouvement invalide', 'Ce nombre entre en conflit avec les règles du Sudoku');
      return;
    }

    // Mettre à jour localement d'abord pour une meilleure réactivité
    setGameState(prev => {
      const newGrid = prev.currentGrid.map(row => [...row]);
      newGrid[row][col] = number;

      return {
        ...prev,
        currentGrid: newGrid,
        selectedCell: null
      };
    });

    // Envoyer la mise à jour au serveur
    webSocketService.updateCell(row, col, number, sendMessage);
    setSelectedNumber(null);
  }, [gameState.selectedCell, gameState.originalPuzzle, gameState.currentGrid, sendMessage]);

  const handleClearCell = useCallback(() => {
    if (!gameState.selectedCell) return;

    const [row, col] = gameState.selectedCell;
    
    // Ne pas permettre de vider les cases pré-remplies
    if (gameState.originalPuzzle[row][col] !== null) {
      return;
    }

    // Mettre à jour localement
    setGameState(prev => {
      const newGrid = prev.currentGrid.map(row => [...row]);
      newGrid[row][col] = null;

      return {
        ...prev,
        currentGrid: newGrid,
        selectedCell: null
      };
    });

    // Envoyer la mise à jour au serveur
    webSocketService.updateCell(row, col, null, sendMessage);
  }, [gameState.selectedCell, gameState.originalPuzzle, sendMessage]);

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

  const getCellStyle = (row: number, col: number) => {
    const isSelected = gameState.selectedCell && 
                      gameState.selectedCell[0] === row && 
                      gameState.selectedCell[1] === col;
    const isPreFilled = gameState.originalPuzzle[row][col] !== null;
    const currentValue = gameState.currentGrid[row][col];
    const isInvalid = currentValue !== null && 
                     !SudokuGenerator.isValidMove(
                       gameState.currentGrid.map((r, i) => 
                         r.map((c, j) => i === row && j === col ? null : c)
                       ), 
                       row, 
                       col, 
                       currentValue
                     );

    return [
      styles.cell,
      isSelected && styles.selectedCell,
      isPreFilled && styles.preFilledCell,
      isInvalid && styles.invalidCell,
      // Bordures pour les carrés 3x3
      row % 3 === 0 && styles.topBorder,
      col % 3 === 0 && styles.leftBorder,
      row % 3 === 2 && styles.bottomBorder,
      col % 3 === 2 && styles.rightBorder,
    ];
  };

  const filledCells = gameState.currentGrid.flat().filter(cell => cell !== null).length;
  const progress = Math.round((filledCells / 81) * 100);

  return (
    <View style={styles.container}>
      {/* En-tête avec informations de la salle */}
      <View style={styles.header}>
        <Text style={styles.roomCode}>Salle: {roomData.roomCode}</Text>
        <Text style={styles.progress}>Progression: {progress}%</Text>
      </View>

      {/* Liste des joueurs */}
      <View style={styles.playersContainer}>
        <Text style={styles.playersTitle}>Joueurs connectés ({players.length}):</Text>
        <View style={styles.playersList}>
          {players.map((player, index) => (
            <View key={index} style={styles.playerTag}>
              <Text style={styles.playerName}>
                {player.isCreator ? '👑' : '👤'} {player.name}
              </Text>
            </View>
          ))}
        </View>
      </View>
      
      {/* Grille de jeu */}
      <View style={styles.grid}>
        {gameState.currentGrid.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((cell, colIndex) => (
              <TouchableOpacity
                key={`${rowIndex}-${colIndex}`}
                style={getCellStyle(rowIndex, colIndex)}
                onPress={() => handleCellPress(rowIndex, colIndex)}
              >
                <Text style={[
                  styles.cellText,
                  gameState.originalPuzzle[rowIndex][colIndex] !== null && styles.preFilledText
                ]}>
                  {cell || ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {/* Sélection de nombres */}
      <View style={styles.numberPad}>
        <View style={styles.numberRow}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => (
            <TouchableOpacity
              key={number}
              style={[
                styles.numberButton,
                selectedNumber === number && styles.selectedNumber
              ]}
              onPress={() => handleNumberSelect(number)}
            >
              <Text style={styles.numberButtonText}>{number}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Boutons d'action */}
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.clearButton} onPress={handleClearCell}>
          <Text style={styles.actionButtonText}>Effacer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.leaveButton} onPress={handleLeaveRoom}>
          <Text style={styles.actionButtonText}>Quitter</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#f0f0f0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  roomCode: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2196f3',
  },
  progress: {
    fontSize: 16,
    color: '#666',
  },
  playersContainer: {
    width: '100%',
    marginBottom: 15,
  },
  playersTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  playersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  playerTag: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  playerName: {
    fontSize: 12,
    color: '#1976d2',
    fontWeight: '600',
  },
  grid: {
    backgroundColor: '#000',
    padding: 2,
    marginBottom: 15,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    width: 32,
    height: 32,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 1,
    borderWidth: 0.5,
    borderColor: '#ccc',
  },
  selectedCell: {
    backgroundColor: '#e3f2fd',
  },
  preFilledCell: {
    backgroundColor: '#f5f5f5',
  },
  invalidCell: {
    backgroundColor: '#ffebee',
  },
  topBorder: {
    borderTopWidth: 2,
    borderTopColor: '#000',
  },
  leftBorder: {
    borderLeftWidth: 2,
    borderLeftColor: '#000',
  },
  bottomBorder: {
    borderBottomWidth: 2,
    borderBottomColor: '#000',
  },
  rightBorder: {
    borderRightWidth: 2,
    borderRightColor: '#000',
  },
  cellText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  preFilledText: {
    color: '#000',
    fontWeight: '900',
  },
  numberPad: {
    alignItems: 'center',
    marginBottom: 15,
  },
  numberRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 3,
  },
  numberButton: {
    width: 35,
    height: 35,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  selectedNumber: {
    backgroundColor: '#2196f3',
  },
  numberButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  clearButton: {
    backgroundColor: '#ff9800',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  leaveButton: {
    backgroundColor: '#f44336',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});