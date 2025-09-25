export type SudokuGrid = (number | null)[][];

export class SudokuGenerator {
  private static isValid(grid: SudokuGrid, row: number, col: number, num: number): boolean {
    // Vérifier la ligne
    for (let x = 0; x < 9; x++) {
      if (grid[row][x] === num) return false;
    }

    // Vérifier la colonne
    for (let x = 0; x < 9; x++) {
      if (grid[x][col] === num) return false;
    }

    // Vérifier le carré 3x3
    const startRow = row - (row % 3);
    const startCol = col - (col % 3);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        if (grid[i + startRow][j + startCol] === num) return false;
      }
    }

    return true;
  }

  private static solveSudoku(grid: SudokuGrid): boolean {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (grid[row][col] === null) {
          for (let num = 1; num <= 9; num++) {
            if (this.isValid(grid, row, col, num)) {
              grid[row][col] = num;

              if (this.solveSudoku(grid)) {
                return true;
              }

              grid[row][col] = null;
            }
          }
          return false;
        }
      }
    }
    return true;
  }

  private static fillDiagonalBoxes(grid: SudokuGrid): void {
    // Remplir les 3 boîtes diagonales (0,0), (3,3), (6,6)
    for (let box = 0; box < 9; box += 3) {
      this.fillBox(grid, box, box);
    }
  }

  private static fillBox(grid: SudokuGrid, row: number, col: number): void {
    const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    this.shuffleArray(nums);
    
    let index = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        grid[row + i][col + j] = nums[index++];
      }
    }
  }

  private static shuffleArray(array: number[]): void {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

  private static createEmptyGrid(): SudokuGrid {
    return Array(9).fill(null).map(() => Array(9).fill(null));
  }

  private static copyGrid(grid: SudokuGrid): SudokuGrid {
    return grid.map(row => [...row]);
  }

  public static generateCompleteGrid(): SudokuGrid {
    const grid = this.createEmptyGrid();
    
    // Remplir les boîtes diagonales
    this.fillDiagonalBoxes(grid);
    
    // Résoudre le reste de la grille
    this.solveSudoku(grid);
    
    return grid;
  }

  public static generatePuzzle(difficulty: 'easy' | 'medium' | 'hard' = 'easy'): {
    puzzle: SudokuGrid;
    solution: SudokuGrid;
  } {
    const solution = this.generateCompleteGrid();
    const puzzle = this.copyGrid(solution);

    // Définir le nombre de cases à vider selon la difficulté
    const cellsToRemove = {
      easy: 40,    // ~45% de cases vides
      medium: 50,  // ~55% de cases vides  
      hard: 60     // ~65% de cases vides
    }[difficulty];

    // Supprimer des nombres aléatoirement
    const positions: [number, number][] = [];
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        positions.push([row, col]);
      }
    }
    this.shuffleArray(positions as any);

    for (let i = 0; i < cellsToRemove && i < positions.length; i++) {
      const [row, col] = positions[i];
      puzzle[row][col] = null;
    }

    return { puzzle, solution };
  }

  public static isValidMove(grid: SudokuGrid, row: number, col: number, num: number): boolean {
    return this.isValid(grid, row, col, num);
  }

  public static isGridComplete(grid: SudokuGrid): boolean {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        if (grid[row][col] === null) {
          return false;
        }
      }
    }
    return true;
  }

  public static isGridValid(grid: SudokuGrid): boolean {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        const num = grid[row][col];
        if (num !== null) {
          // Temporairement retirer le nombre pour tester la validité
          grid[row][col] = null;
          const valid = this.isValid(grid, row, col, num);
          grid[row][col] = num;
          if (!valid) {
            return false;
          }
        }
      }
    }
    return true;
  }
}