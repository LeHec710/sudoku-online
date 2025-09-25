import React from 'react';
import { SudokuBoard } from './SudokuBoard';

interface SudokuGameProps {
  onGameComplete?: () => void;
}

export const SudokuGame: React.FC<SudokuGameProps> = ({ onGameComplete }) => {
  return (
    <SudokuBoard
      isMultiplayer={false}
      onGameComplete={onGameComplete}
    />
  );
};