import React, { useCallback, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SudokuGenerator } from '../utils/sudoku';

interface SudokuGameProps {
  onGameComplete?: () => void;
}

export const SudokuGame: React.FC<SudokuGameProps> = ({ onGameComplete }) => {
  const [gameState, setGameState] = useState(() => {
    const { puzzle, solution } = SudokuGenerator.generatePuzzle('easy');
    return {
      currentGrid: puzzle,
      originalPuzzle: puzzle.map(row => [...row]), // Grille initiale (immutable)
      solution: solution,
      selectedCell: null as [number, number] | null,
    };
  });

  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);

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

    setGameState(prev => {
      const newGrid = prev.currentGrid.map(row => [...row]);
      newGrid[row][col] = number;

      // Vérifier si le jeu est terminé
      if (SudokuGenerator.isGridComplete(newGrid)) {
        if (SudokuGenerator.isGridValid(newGrid)) {
          setTimeout(() => {
            Alert.alert('Félicitations!', 'Vous avez résolu le sudoku!', [
              { text: 'OK', onPress: onGameComplete }
            ]);
          }, 100);
        }
      }

      return {
        ...prev,
        currentGrid: newGrid,
        selectedCell: null
      };
    });

    setSelectedNumber(null);
  }, [gameState.selectedCell, gameState.originalPuzzle, onGameComplete]);

  const handleClearCell = useCallback(() => {
    if (!gameState.selectedCell) return;

    const [row, col] = gameState.selectedCell;
    
    // Ne pas permettre de vider les cases pré-remplies
    if (gameState.originalPuzzle[row][col] !== null) {
      return;
    }

    setGameState(prev => {
      const newGrid = prev.currentGrid.map(row => [...row]);
      newGrid[row][col] = null;

      return {
        ...prev,
        currentGrid: newGrid,
        selectedCell: null
      };
    });
  }, [gameState.selectedCell, gameState.originalPuzzle]);

  const generateNewGame = useCallback(() => {
    const { puzzle, solution } = SudokuGenerator.generatePuzzle('easy');
    setGameState({
      currentGrid: puzzle,
      originalPuzzle: puzzle.map(row => [...row]),
      solution: solution,
      selectedCell: null,
    });
    setSelectedNumber(null);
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

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sudoku</Text>
      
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
        <Text style={styles.numberPadTitle}>Choisir un nombre :</Text>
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
        <TouchableOpacity style={styles.actionButton} onPress={handleClearCell}>
          <Text style={styles.actionButtonText}>Effacer</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={generateNewGame}>
          <Text style={styles.actionButtonText}>Nouvelle partie</Text>
        </TouchableOpacity>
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
  selectedNumber: {
    backgroundColor: '#2196f3',
  },
  numberButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 15,
  },
  actionButton: {
    backgroundColor: '#2196f3',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});