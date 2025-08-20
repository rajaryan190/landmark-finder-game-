import React, { useState, useEffect, useCallback } from 'react';
import { GameMap } from './Map';
import { Landmark } from './Landmark';
import { ScoreBoard } from './ScoreBoard';
import { StartScreen } from './StartScreen';
import { gameData as allGameData } from '../data/gameData';
import { shuffle, calculateDistance, calculateBearing, getDirection } from '../utils/helpers';
import { preloadSounds, playSound, toggleMute } from '../utils/sound';
import { LandmarkData } from '../types';
import { Trophy, HelpCircle, Volume2, VolumeX, Star, Award, Users, ShieldX } from 'lucide-react';

type GameState = 'start' | 'playing' | 'levelComplete' | 'gameOver';
type GameMode = 'singlePlayer' | 'twoPlayer';
type GameScope = 'worldwide' | 'continent';
type GameOverReason = 'questions_end' | 'level_fail';

// --- DEFINE A TYPE FOR GAME OPTIONS FOR REUSABILITY ---
type GameOptions = {
  mode: GameMode;
  scope: GameScope;
  continent?: string;
};

const LEVEL_CONFIG = [
  { count: 10, name: 'Level 1', passScore: 8 },
  { count: 25, name: 'Level 2', passScore: 20 },
];
const cumulativeQuestions = LEVEL_CONFIG.reduce((acc, level, i) => { acc.push((i > 0 ? acc[i - 1] : 0) + level.count); return acc; }, [] as number[]);
export type HintCategory = 'flag' | 'continent' | 'neighbors' | 'language';
export interface ActiveHint { category: HintCategory; text: string; imageUrl?: string; }

const HINTS_SINGLE_PLAYER = 5;
const HINTS_TWO_PLAYER = 8;

export const Game: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('start');
  const [gameMode, setGameMode] = useState<GameMode>('singlePlayer');
  const [gameScope, setGameScope] = useState<GameScope>('worldwide');
  const [selectedContinent, setSelectedContinent] = useState<string | null>(null);
  const [shuffledGameData, setShuffledGameData] = useState<LandmarkData[]>(() => shuffle([...allGameData]));
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [scores, setScores] = useState({ player1: 0, player2: 0 });
  const [currentPlayer, setCurrentPlayer] = useState<1 | 2>(1);
  const [revealedCountries, setRevealedCountries] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ status: 'correct' | 'incorrect' | null, message: string }>({ status: null, message: '' });
  const [availableHints, setAvailableHints] = useState(HINTS_SINGLE_PLAYER);
  const [activeHint, setActiveHint] = useState<ActiveHint | null>(null);
  const [shownHintsForCurrentQuestion, setShownHintsForCurrentQuestion] = useState<HintCategory[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [justRevealedCountry, setJustRevealedCountry] = useState<string | null>(null);
  const [highScore, setHighScore] = useState(0);
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [correctAnswersThisLevel, setCorrectAnswersThisLevel] = useState(0);
  const [gameOverReason, setGameOverReason] = useState<GameOverReason>('questions_end');

  useEffect(() => {
    const savedHighScore = localStorage.getItem('landmarkChallengeHighScore');
    if (savedHighScore) setHighScore(parseInt(savedHighScore, 10));
    preloadSounds();
  }, []);

  const currentLandmark = shuffledGameData[currentQuestionIndex];
  
  // --- CHANGE 1: RESTARTGAME NOW ACCEPTS OPTIONS DIRECTLY ---
  // This makes it a pure setup function and removes dependency on async state updates.
  const restartGame = (options: GameOptions) => {
    // Set the game state based on the provided options
    setGameMode(options.mode);
    setGameScope(options.scope);
    setSelectedContinent(options.continent || null);

    // Filter questions based on the provided options, NOT the component state
    let questions = [...allGameData];
    if (options.scope === 'continent' && options.continent) {
      questions = allGameData.filter(q => q.continent === options.continent);
    }

    if (questions.length === 0) {
      console.error(`No landmarks found for scope: ${options.scope}, continent: ${options.continent}`);
      setGameState('start'); // Go back to start screen if no questions found
      return;
    }

    // Reset all game variables
    setShuffledGameData(shuffle(questions));
    setCurrentQuestionIndex(0);
    setCurrentLevel(0);
    setScores({ player1: 0, player2: 0 });
    setCurrentPlayer(1);
    setRevealedCountries([]);
    setFeedback({ status: null, message: '' });
    setGameState('playing');
    setAvailableHints(options.mode === 'singlePlayer' ? HINTS_SINGLE_PLAYER : HINTS_TWO_PLAYER);
    setActiveHint(null);
    setShownHintsForCurrentQuestion([]);
    setIsNewHighScore(false);
    setCorrectAnswersThisLevel(0);
  };

  // --- CHANGE 2: HANDLESTARTGAME IS NOW SIMPLER ---
  // It just calls restartGame with the options from the start screen. No more setTimeout trick.
  const handleStartGame = (options: GameOptions) => {
    playSound('click');
    restartGame(options);
  };

  const handleGameOver = useCallback((reason: GameOverReason = 'questions_end') => {
    setGameOverReason(reason);
    if (gameMode === 'singlePlayer' && scores.player1 > highScore) {
      setIsNewHighScore(true);
      setHighScore(scores.player1);
      localStorage.setItem('landmarkChallengeHighScore', scores.player1.toString());
    } else {
      setIsNewHighScore(false);
    }
    setGameState('gameOver');
  }, [scores.player1, highScore, gameMode]);

  const advanceQuestion = useCallback(() => {
    setActiveHint(null);
    setShownHintsForCurrentQuestion([]);
    setJustRevealedCountry(null);
    if (gameMode === 'twoPlayer') setRevealedCountries([]);
    if (currentQuestionIndex + 1 < shuffledGameData.length) {
      setCurrentQuestionIndex(prevIndex => prevIndex + 1);
    } else {
      handleGameOver('questions_end');
    }
  }, [currentQuestionIndex, shuffledGameData.length, handleGameOver, gameMode]);

  const goToLevelComplete = () => {
    setGameState('levelComplete');
    const hintsToAdd = gameMode === 'singlePlayer' ? HINTS_SINGLE_PLAYER : HINTS_TWO_PLAYER;
    setAvailableHints(prev => prev + hintsToAdd);
    setCurrentLevel(prevLevel => prevLevel + 1);
    setCorrectAnswersThisLevel(0);
    setTimeout(() => {
      setGameState('playing');
      advanceQuestion();
    }, 3000);
  };

  const endTurn = (wasCorrect: boolean) => {
    setTimeout(() => {
      setFeedback({ status: null, message: '' });
      const isEndOfLevel = (currentQuestionIndex + 1) === cumulativeQuestions[currentLevel];
      
      if (gameMode === 'singlePlayer') {
        if (gameScope === 'worldwide' && isEndOfLevel) {
          const passScore = LEVEL_CONFIG[currentLevel].passScore;
          if (correctAnswersThisLevel >= passScore) {
            goToLevelComplete();
          } else {
            handleGameOver('level_fail');
          }
        } else {
          advanceQuestion();
        }
        return;
      }

      if (wasCorrect) {
        setCurrentPlayer(prev => (prev === 1 ? 2 : 1));
        advanceQuestion();
      } else {
        if (currentPlayer === 1) {
          setCurrentPlayer(2);
        } else {
          setCurrentPlayer(1);
          advanceQuestion();
        }
      }
    }, 2000);
  };

  const handleCountryClick = (countryName: string, clickedCountryCentroid: [number, number] | null) => {
    if (gameState !== 'playing' || feedback.status !== null || !currentLandmark) return;
    if (countryName === currentLandmark.country) {
      playSound('correct');
      setJustRevealedCountry(countryName);
      setScores(prev => ({ ...prev, [`player${currentPlayer}`]: prev[`player${currentPlayer}`] + 1 }));
      if (gameMode === 'singlePlayer') {
        setCorrectAnswersThisLevel(prev => prev + 1);
        setRevealedCountries(prev => [...prev, currentLandmark.country]);
      } else {
        setRevealedCountries([currentLandmark.country]);
      }
      setFeedback({ status: 'correct', message: `Correct! Well done Player ${currentPlayer}!` });
      endTurn(true);
    } else {
      playSound('incorrect');
      let incorrectMessage = `Incorrect, Player ${currentPlayer}. That's ${countryName}.`;
      const targetLat = currentLandmark.latitude;
      const targetLon = currentLandmark.longitude;
      if (typeof targetLat === 'number' && typeof targetLon === 'number' && clickedCountryCentroid) {
        const [clickedLon, clickedLat] = clickedCountryCentroid;
        const distance = calculateDistance(clickedLat, clickedLon, targetLat, targetLon);
        const bearing = calculateBearing(clickedLat, clickedLon, targetLat, targetLon);
        const direction = getDirection(bearing);
        incorrectMessage = `That's ${countryName}. You are approx. ${distance} km ${direction} from the target.`;
      }
      setFeedback({ status: 'incorrect', message: incorrectMessage });
      endTurn(false);
    }
  };

  const handleHintRequest = () => {
    if (availableHints <= 0 || !currentLandmark || activeHint) { return; }
    playSound('click');
    const possibleHints: HintCategory[] = [];
    if (currentLandmark.countryCode && !shownHintsForCurrentQuestion.includes('flag')) possibleHints.push('flag');
    if (currentLandmark.continent && !shownHintsForCurrentQuestion.includes('continent')) possibleHints.push('continent');
    if (currentLandmark.neighbors && currentLandmark.neighbors.length > 0 && !shownHintsForCurrentQuestion.includes('neighbors')) possibleHints.push('neighbors');
    if (currentLandmark.languages && currentLandmark.languages.length > 0 && !shownHintsForCurrentQuestion.includes('language')) possibleHints.push('language');
    if (possibleHints.length === 0) {
      setFeedback({ status: 'incorrect', message: 'No more unique hints available for this landmark!' });
      setTimeout(() => setFeedback({ status: null, message: '' }), 2000);
      return; 
    }
    const selectedCategory = possibleHints[Math.floor(Math.random() * possibleHints.length)];
    let hintText = '';
    let hintImageUrl: string | undefined = undefined;
    switch (selectedCategory) {
        case 'flag':
            hintText = `This is the flag of the country.`;
            hintImageUrl = `https://flagsapi.com/${currentLandmark.countryCode}/flat/64.png`;
            break;
        case 'continent':
            hintText = `This landmark is in a country on the continent of ${currentLandmark.continent}.`;
            break;
        case 'neighbors':
            const neighbors = currentLandmark.neighbors || [];
            hintText = neighbors.length > 0 ? `This country borders ${neighbors.slice(0, 2).join(', ')}${neighbors.length > 2 ? ' and others' : ''}.` : `This country is an island nation.`;
            break;
        case 'language':
            const languages = currentLandmark.languages || [];
            hintText = languages.length > 0 ? `A primary language spoken here is ${languages.join(', ')}.` : `Language information is not available.`;
            break;
    }
    setActiveHint({ category: selectedCategory, text: hintText, imageUrl: hintImageUrl });
    setAvailableHints(prev => prev - 1);
    setShownHintsForCurrentQuestion(prev => [...prev, selectedCategory]);
  };

  const handleToggleMute = () => { playSound('click'); setIsMuted(toggleMute()); };

  if (gameState === 'start') { return <StartScreen onStartGame={handleStartGame} />; }

  if (gameState === 'gameOver') {
    const playAgainOptions = {
        mode: gameMode,
        scope: gameScope,
        continent: selectedContinent || undefined
    };
    if (gameMode === 'twoPlayer') {
        let winnerMessage;
        if (scores.player1 > scores.player2) winnerMessage = "Player 1 Wins!";
        else if (scores.player2 > scores.player1) winnerMessage = "Player 2 Wins!";
        else winnerMessage = "It's a Tie!";
        return (
            <div className="w-full max-w-4xl bg-slate-800/80 rounded-2xl shadow-xl p-8 text-center text-white animate-fade-in border border-slate-700/50">
                <Users size={80} className="text-yellow-400 mx-auto mb-6" />
                <h1 className="text-4xl md:text-5xl font-bold text-yellow-400 mb-4">{winnerMessage}</h1>
                <div className="flex justify-around items-center my-8">
                    <div><p className="text-lg font-bold text-blue-300">Player 1</p><p className="text-5xl md:text-6xl font-bold">{scores.player1}</p></div>
                    <div><p className="text-lg font-bold text-green-300">Player 2</p><p className="text-5xl md:text-6xl font-bold">{scores.player2}</p></div>
                </div>
                {/* --- CHANGE 3: "PLAY AGAIN" BUTTON NOW USES THE NEW LOGIC --- */}
                <button onClick={() => { playSound('click'); restartGame(playAgainOptions); }} className="mt-8 px-10 py-4 bg-green-600 text-white text-xl md:text-2xl font-bold rounded-xl shadow-lg hover:bg-green-700 transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400">Play Again</button>
            </div>
        );
    }
    const currentPassScore = LEVEL_CONFIG[currentLevel].passScore;
    const levelName = LEVEL_CONFIG[currentLevel].name;
    return (
        <div className="w-full max-w-4xl bg-slate-800/80 rounded-2xl shadow-xl p-8 text-center text-white animate-fade-in border border-slate-700/50">
            {gameOverReason === 'level_fail' ? (
                <>
                    <ShieldX size={80} className="text-red-400 mx-auto mb-6" />
                    <h1 className="text-4xl md:text-5xl font-bold text-red-400 mb-4">Level Failed</h1>
                    <p className="text-lg md:text-xl text-slate-300 mb-8">You needed <span className="font-bold text-white">{currentPassScore}</span> correct answers to pass {levelName}, but you only got <span className="font-bold text-white">{correctAnswersThisLevel}</span>.</p>
                </>
            ) : (
                <>
                    <Trophy size={80} className="text-yellow-400 mx-auto mb-6" />
                    <h1 className="text-4xl md:text-5xl font-bold text-yellow-400 mb-4">Game Over!</h1>
                    <p className="text-lg md:text-xl text-slate-300 mb-8">You finished with a final score of:</p>
                    <p className="text-6xl md:text-7xl font-bold mb-8">{scores.player1}</p>
                    {isNewHighScore && <div className="bg-yellow-500/20 border border-yellow-500 text-yellow-300 p-4 rounded-lg mb-8 flex items-center justify-center gap-3"><Star size={24} /> <span className="font-bold text-xl">New High Score!</span></div>}
                    <p className="text-sm uppercase text-slate-400">High Score: <span className="text-2xl font-bold text-white">{highScore}</span></p>
                </>
            )}
            {/* --- CHANGE 3: "TRY AGAIN" BUTTON NOW USES THE NEW LOGIC --- */}
            <button onClick={() => { playSound('click'); restartGame(playAgainOptions); }} className="mt-8 px-10 py-4 bg-green-600 text-white text-xl md:text-2xl font-bold rounded-xl shadow-lg hover:bg-green-700 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400">Try Again</button>
        </div>
    );
  }

  if (gameState === 'levelComplete') {
    return (
        <div className="w-full max-w-4xl bg-slate-800/80 rounded-2xl shadow-xl p-8 text-center text-white animate-fade-in border border-slate-700/50">
            <div className="mb-6 flex justify-center"><Award size={80} className="text-green-400" /></div>
            <h1 className="text-4xl md:text-5xl font-bold text-green-400 mb-4">Level {currentLevel} Complete!</h1>
            <p className="text-lg md:text-xl text-slate-300 mb-2">Your current score is <span className="font-bold text-white">{scores.player1}</span>.</p>
            <p className="text-lg md:text-xl text-slate-300">You've earned <span className="font-bold text-white">{gameMode === 'singlePlayer' ? HINTS_SINGLE_PLAYER : HINTS_TWO_PLAYER}</span> new hints!</p>
            <p className="mt-10 text-xl md:text-2xl text-slate-400 animate-pulse">Get ready for {LEVEL_CONFIG[currentLevel]?.name}...</p>
        </div>
    );
  }

  return (
    <div className="w-full max-w-7xl bg-slate-800/80 rounded-2xl shadow-xl transition-all duration-500 backdrop-blur-sm border border-slate-700/50 flex flex-col lg:grid lg:grid-cols-3 lg:gap-6 lg:h-[90vh] lg:max-h-[850px] p-2 sm:p-4 lg:p-6 gap-4">
      <div className="absolute top-4 right-4 z-20">
          <button onClick={handleToggleMute} className="p-3 bg-slate-800/80 rounded-full shadow-md hover:bg-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-yellow-400" title={isMuted ? "Unmute" : "Mute"}>
              {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
      </div>
      
      <div className="aspect-square sm:aspect-video lg:aspect-auto lg:col-span-2 w-full h-full lg:rounded-xl overflow-hidden">
        <div className="w-full h-full rounded-xl overflow-hidden">
            <GameMap 
              onCountryClick={handleCountryClick} 
              revealedCountries={revealedCountries} 
              correctCountry={currentLandmark?.country || ''} 
              justRevealedCountry={justRevealedCountry}
              gameScope={gameScope}
              selectedContinent={selectedContinent}
            />
        </div>
      </div>

      <div className="lg:col-span-1 w-full h-full flex flex-col gap-6 overflow-y-auto lg:pr-2">
        {currentLandmark && <Landmark landmark={currentLandmark} feedback={feedback} activeHint={activeHint} />}
        
        <div className="flex flex-col space-y-6">
          <ScoreBoard 
            scores={scores} 
            currentQuestion={currentQuestionIndex + 1} 
            totalQuestions={shuffledGameData.length} 
            level={currentLevel + 1} 
            availableHints={availableHints} 
            gameMode={gameMode} 
            currentPlayer={currentPlayer} 
            gameScope={gameScope}
            selectedContinent={selectedContinent}
          />
          {currentLandmark && (
            <button 
              onClick={handleHintRequest} 
              disabled={availableHints <= 0 || !!activeHint || !currentLandmark} 
              className="w-full flex items-center justify-center px-6 py-3 bg-yellow-500 text-slate-900 font-bold rounded-lg shadow-md hover:bg-yellow-400 disabled:bg-gray-500 disabled:text-gray-300 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400"
            >
              <HelpCircle size={20} className="mr-2" /> 
              Get a Hint ({availableHints} left)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};