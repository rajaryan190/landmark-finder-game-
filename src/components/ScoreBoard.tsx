import React, { useState, useEffect } from 'react';
import { Trophy } from 'lucide-react';

interface ScoreBoardProps {
  scores: { player1: number; player2: number };
  totalQuestions: number;
  currentQuestion: number;
  level: number;
  availableHints: number;
  gameMode: 'singlePlayer' | 'twoPlayer';
  currentPlayer?: 1 | 2;
  gameScope?: 'worldwide' | 'continent';
  selectedContinent?: string | null;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = ({
  scores,
  totalQuestions,
  currentQuestion,
  level,
  gameMode,
  currentPlayer,
  gameScope,
  selectedContinent,
}) => {
  const [p1Animating, setP1Animating] = useState(false);
  const [p2Animating, setP2Animating] = useState(false);

  useEffect(() => {
    if (scores.player1 > 0) {
      setP1Animating(true);
      const timer = setTimeout(() => setP1Animating(false), 400);
      return () => clearTimeout(timer);
    }
  }, [scores.player1]);
  
  useEffect(() => {
    if (scores.player2 > 0) {
      setP2Animating(true);
      const timer = setTimeout(() => setP2Animating(false), 400);
      return () => clearTimeout(timer);
    }
  }, [scores.player2]);

  const progressPercentage = totalQuestions > 0 ? ((currentQuestion) / totalQuestions) * 100 : 0;

  return (
    <div className="bg-slate-800/20 text-white rounded-xl shadow-lg p-4 backdrop-blur-sm border border-slate-700/50 w-full space-y-4">
      {/* Top Section: Score Display */}
      <div className="flex justify-between items-center">
        {gameMode === 'singlePlayer' ? (
          <>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-yellow-400">
                {gameScope === 'continent' ? `${selectedContinent} Challenge` : 'Landmark Challenge'}
              </h1>
              {gameScope === 'worldwide' && (
                <p className="text-sm font-medium text-slate-300">Level {level}</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs uppercase font-semibold text-slate-400">Score</p>
              <p className={`text-2xl sm:text-3xl font-bold flex items-center justify-end gap-2 ${p1Animating ? 'animate-pop' : ''}`}>
                <Trophy size={20} className="text-yellow-400" />
                <span>{scores.player1}</span>
              </p>
            </div>
          </>
        ) : (
          <div className="w-full flex justify-around items-center">
            <div className={`p-2 rounded-lg transition-all ${currentPlayer === 1 ? 'bg-blue-500/30' : ''}`}>
              <p className="text-sm font-bold text-blue-300 text-center">Player 1</p>
              <p className={`text-2xl sm:text-3xl font-bold flex items-center justify-center gap-2 ${p1Animating ? 'animate-pop' : ''}`}>
                <Trophy size={20} className="text-yellow-400" />
                <span>{scores.player1}</span>
              </p>
            </div>
            <div className={`p-2 rounded-lg transition-all ${currentPlayer === 2 ? 'bg-green-500/30' : ''}`}>
              <p className="text-sm font-bold text-green-300 text-center">Player 2</p>
              <p className={`text-2xl sm:text-3xl font-bold flex items-center justify-center gap-2 ${p2Animating ? 'animate-pop' : ''}`}>
                <Trophy size={20} className="text-yellow-400" />
                <span>{scores.player2}</span>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Middle Section: Progress Bar */}
      <div>
        <div className="flex justify-between items-center mb-1 text-xs sm:text-sm">
          <span className="font-semibold text-slate-300">Question Progress</span>
          <span className="font-bold">{currentQuestion} / {totalQuestions}</span>
        </div>
        <div className="w-full bg-slate-600 rounded-full h-2.5">
          <div className="bg-green-500 h-2.5 rounded-full transition-all duration-500 ease-out" style={{ width: `${progressPercentage}%` }}></div>
        </div>
      </div>

      {/* Bottom Section: Turn Indicator and Hints */}
      <div className="flex justify-between items-center text-center pt-2">
         {gameMode === 'twoPlayer' && (
           <p className={`font-bold text-base sm:text-lg ${currentPlayer === 1 ? 'text-blue-300' : 'text-green-300'}`}>
             Player {currentPlayer}'s Turn
           </p>
         )}
         <div className={`flex items-center gap-2 ${gameMode === 'twoPlayer' ? '' : 'mx-auto'}`}>
         </div>
      </div>
    </div>
  );
};