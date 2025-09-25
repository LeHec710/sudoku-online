import React, { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SudokuGenerator, SudokuGrid } from '../utils/sudoku';

export interface SudokuBoardProps {
  // Configuration initiale
  initialGrid?: SudokuGrid;
  isMultiplayer?: boolean;
  
  // Callbacks
  onCellUpdate?: (row: number, col: number, value: number | null) => void;
  onGameComplete?: () => void;
  onGridUpdate?: (grid: SudokuGrid) => void;
  
  // Données multijoueur
  roomCode?: string;
  players?: Array<{ name: string; isCreator: boolean }>;
  
  // Actions personnalisées
  customActions?: Array<{
    label: string;
    onPress: () => void;
    style?: 'primary' | 'warning' | 'danger';
  }>;
}

interface GameState {
  currentGrid: SudokuGrid;
  originalPuzzle: SudokuGrid;
  selectedCell: [number, number] | null;
}

export const SudokuBoard: React.FC<SudokuBoardProps> = ({
  initialGrid,
  isMultiplayer = false,
  onCellUpdate,
  onGameComplete,
  onGridUpdate,
  roomCode,
  players = [],
  customActions = []
}) => {
  const [gameState, setGameState] = useState<GameState>(() => {
    if (initialGrid) {
      return {
        currentGrid: initialGrid,
        originalPuzzle: initialGrid.map(row => [...row]),
        selectedCell: null,
      };
    } else {
      const { puzzle } = SudokuGenerator.generatePuzzle('easy');
      return {
        currentGrid: puzzle,
        originalPuzzle: puzzle.map(row => [...row]),
        selectedCell: null,
      };
    }
  });

  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);

  // Mettre à jour la grille si elle change de l'extérieur (mode multijoueur)
  useEffect(() => {
    if (initialGrid && isMultiplayer) {
      setGameState(prev => ({
        ...prev,
        currentGrid: initialGrid
      }));
    }
  }, [initialGrid, isMultiplayer]);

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

    // Mettre à jour localement
    setGameState(prev => {
      const newGrid = prev.currentGrid.map(gridRow => [...gridRow]);
      newGrid[row][col] = number;

      // Vérifier si le jeu est terminé (mode solo uniquement)
      if (!isMultiplayer && SudokuGenerator.isGridComplete(newGrid)) {
        if (SudokuGenerator.isGridValid(newGrid)) {
          setTimeout(() => {
            Alert.alert('Félicitations!', 'Vous avez résolu le sudoku!', [
              { text: 'OK', onPress: onGameComplete }
            ]);
          }, 100);
        }
      }

      // Notifier le parent du changement
      onGridUpdate?.(newGrid);

      return {
        ...prev,
        currentGrid: newGrid,
        selectedCell: null
      };
    });

    // Notifier le parent de la mise à jour de cellule
    onCellUpdate?.(row, col, number);
    setSelectedNumber(null);
  }, [gameState.selectedCell, gameState.originalPuzzle, gameState.currentGrid, isMultiplayer, onCellUpdate, onGameComplete, onGridUpdate]);

  const handleClearCell = useCallback(() => {
    if (!gameState.selectedCell) return;

    const [row, col] = gameState.selectedCell;
    
    // Ne pas permettre de vider les cases pré-remplies
    if (gameState.originalPuzzle[row][col] !== null) {
      return;
    }

    // Mettre à jour localement
    setGameState(prev => {
      const newGrid = prev.currentGrid.map(gridRow => [...gridRow]);
      newGrid[row][col] = null;

      // Notifier le parent du changement
      onGridUpdate?.(newGrid);

      return {
        ...prev,
        currentGrid: newGrid,
        selectedCell: null
      };
    });

    // Notifier le parent de la mise à jour de cellule
    onCellUpdate?.(row, col, null);
  }, [gameState.selectedCell, gameState.originalPuzzle, onCellUpdate, onGridUpdate]);

  const generateNewGame = useCallback(() => {
    if (isMultiplayer) return; // Pas de nouvelle partie en mode multijoueur
    
    const { puzzle } = SudokuGenerator.generatePuzzle('easy');
    setGameState({
      currentGrid: puzzle,
      originalPuzzle: puzzle.map(row => [...row]),
      selectedCell: null,
    });
    setSelectedNumber(null);
  }, [isMultiplayer]);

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

  const getActionButtonStyle = (style: 'primary' | 'warning' | 'danger' | undefined) => {
    switch (style) {
      case 'warning':
        return styles.warningButton;
      case 'danger':
        return styles.dangerButton;
      default:
        return styles.primaryButton;
    }
  };

  const filledCells = gameState.currentGrid.flat().filter(cell => cell !== null).length;
  const progress = Math.round((filledCells / 81) * 100);

  return (
    <View style={styles.container}>
      {/* En-tête multijoueur */}
      {isMultiplayer && roomCode && (
        <View style={styles.header}>
          <Text style={styles.roomCode}>Salle: {roomCode}</Text>
          <Text style={styles.progress}>Progression: {progress}%</Text>
        </View>
      )}

      {/* Liste des joueurs (mode multijoueur) */}
      {isMultiplayer && players.length > 0 && (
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
      )}

      {/* Titre (mode solo) */}
      {!isMultiplayer && (
        <Text style={styles.title}>Sudoku</Text>
      )}
      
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
        {!isMultiplayer && (
          <Text style={styles.numberPadTitle}>Choisir un nombre :</Text>
        )}
        <View style={styles.numberRow}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => (
            <TouchableOpacity
              key={number}
              style={[
                styles.numberButton,
                isMultiplayer && styles.numberButtonMultiplayer,
                selectedNumber === number && styles.selectedNumber
              ]}
              onPress={() => handleNumberSelect(number)}
            >
              <Text style={[
                styles.numberButtonText,
                isMultiplayer && styles.numberButtonTextMultiplayer
              ]}>
                {number}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Boutons d'action */}
      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.warningButton]} 
          onPress={handleClearCell}
        >
          <Text style={styles.actionButtonText}>Effacer</Text>
        </TouchableOpacity>
        
        {/* Bouton nouvelle partie (mode solo uniquement) */}
        {!isMultiplayer && (
          <TouchableOpacity 
            style={[styles.actionButton, styles.primaryButton]} 
            onPress={generateNewGame}
          >
            <Text style={styles.actionButtonText}>Nouvelle partie</Text>
          </TouchableOpacity>
        )}
        
        {/* Boutons personnalisés */}
        {customActions.map((action, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.actionButton, getActionButtonStyle(action.style)]}
            onPress={action.onPress}
          >
            <Text style={styles.actionButtonText}>{action.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f0f0f0',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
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
    marginBottom: 30,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    width: 35,
    height: 35,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  preFilledText: {
    color: '#000',
    fontWeight: '900',
  },
  numberPad: {
    alignItems: 'center',
    marginBottom: 20,
  },
  numberPadTitle: {
    fontSize: 16,
    marginBottom: 10,
    color: '#666',
  },
  numberRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 3,
  },
  numberButton: {
    width: 45,
    height: 45,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  numberButtonMultiplayer: {
    width: 35,
    height: 35,
    margin: 2,
    borderRadius: 6,
  },
  selectedNumber: {
    backgroundColor: '#2196f3',
  },
  numberButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  numberButtonTextMultiplayer: {
    fontSize: 16,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 15,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  actionButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#2196f3',
  },
  warningButton: {
    backgroundColor: '#ff9800',
  },
  dangerButton: {
    backgroundColor: '#f44336',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});