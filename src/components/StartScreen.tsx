import React, { useState } from 'react';
import { User, Users, HelpCircle, X, MapPin, MousePointerClick, Trophy, Globe, Compass, ArrowLeft } from 'lucide-react';
import { availableContinents, continentQuestionCounts } from '../data/gameData';

interface StartScreenProps {
  onStartGame: (options: { mode: 'singlePlayer' | 'twoPlayer'; scope: 'worldwide' | 'continent'; continent?: string }) => void;
}

const HowToPlayModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
      <div className="bg-slate-800 text-white p-6 md:p-8 rounded-2xl shadow-xl border border-slate-700 max-w-lg w-full m-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-yellow-400 flex items-center gap-3">
            <HelpCircle size={28} />
            How to Play
          </h2>
          <button 
            onClick={onClose} 
            className="p-2 rounded-full hover:bg-slate-700 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400" 
            aria-label="Close how to play modal"
          >
            <X size={24} />
          </button>
        </div>
        <div className="space-y-4 text-slate-300 text-base md:text-lg">
          <div className="flex items-start gap-4">
            <MapPin size={24} className="text-blue-400 mt-1 shrink-0" />
            <p><span className="font-bold text-white">Identify the Landmark:</span> Look at the image of the famous landmark.</p>
          </div>
          <div className="flex items-start gap-4">
            <MousePointerClick size={24} className="text-blue-400 mt-1 shrink-0" />
            <p><span className="font-bold text-white">Click on the Map:</span> Find and click on the country where you think the landmark is located.</p>
          </div>
          <div className="flex items-start gap-4">
            <Trophy size={24} className="text-blue-400 mt-1 shrink-0" />
            <p><span className="font-bold text-white">Score Points:</span> Answer correctly to score points. In two-player mode, take turns to see who wins!</p>
          </div>
        </div>
        <button 
          onClick={onClose} 
          className="w-full mt-8 bg-green-600 text-white font-bold py-3 rounded-lg text-lg md:text-xl hover:bg-green-700 transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400"
        >
          Got It!
        </button>
      </div>
    </div>
  );
};

export const StartScreen: React.FC<StartScreenProps> = ({ onStartGame }) => {
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [view, setView] = useState<'main' | 'continentSelect'>('main');
  const [selectedContinent, setSelectedContinent] = useState<string | null>(null);

  const handleContinentSelect = (continent: string) => {
    setSelectedContinent(continent);
    setView('continentSelect');
  };

  const resetToMain = () => {
    setView('main');
    setSelectedContinent(null);
  };

  if (view === 'continentSelect' && selectedContinent) {
    return (
      <div className="w-full max-w-4xl bg-slate-800/80 rounded-2xl shadow-xl p-6 md:p-8 text-center text-white animate-fade-in backdrop-blur-sm border border-slate-700/50">
        <button onClick={resetToMain} className="absolute top-4 left-4 text-slate-300 hover:text-white transition-colors flex items-center gap-2 p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-400">
            <ArrowLeft size={20} /> Back
        </button>
        <h2 className="text-3xl md:text-5xl font-bold text-yellow-400 mb-4">
          {selectedContinent} Challenge
        </h2>
        <p className="text-lg md:text-xl text-slate-300 mb-10">Select your game mode.</p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
                onClick={() => onStartGame({ mode: 'singlePlayer', scope: 'continent', continent: selectedContinent })}
                className="px-8 py-4 bg-green-600 text-white text-xl md:text-2xl font-bold rounded-xl shadow-lg hover:bg-green-700 transition-all duration-300 hover:scale-105 flex items-center justify-center gap-3 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400"
            >
                <User size={28} /> Single Player
            </button>
            <button
                onClick={() => onStartGame({ mode: 'twoPlayer', scope: 'continent', continent: selectedContinent })}
                className="px-8 py-4 bg-blue-600 text-white text-xl md:text-2xl font-bold rounded-xl shadow-lg hover:bg-blue-700 transition-all duration-300 hover:scale-105 flex items-center justify-center gap-3 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400"
            >
                <Users size={28} /> Two Player
            </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="w-full max-w-4xl bg-slate-800/80 rounded-2xl shadow-xl p-6 md:p-8 text-center text-white animate-fade-in backdrop-blur-sm border border-slate-700/50">
        <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-yellow-400 mb-4" style={{ fontFamily: "'Poppins', sans-serif" }}>
          Landmark Challenge
        </h1>
        <p className="text-lg md:text-xl text-slate-300 mb-10 md:mb-12">
          Select your challenge to begin the adventure!
        </p>
        
        {/* Worldwide Challenge */}
        <div className="p-4 border border-slate-600 rounded-lg mb-6">
          <h3 className="text-2xl font-bold text-slate-100 flex items-center justify-center gap-2 mb-4"><Globe size={24} /> Worldwide Challenge</h3>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => onStartGame({ mode: 'singlePlayer', scope: 'worldwide' })}
              className="px-8 py-3 bg-green-600/80 text-white text-xl font-bold rounded-xl shadow-lg hover:bg-green-700 transition-all duration-300 hover:scale-105 flex items-center justify-center gap-3 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400"
            >
              <User size={24} /> Single Player
            </button>
            <button
              onClick={() => onStartGame({ mode: 'twoPlayer', scope: 'worldwide' })}
              className="px-8 py-3 bg-blue-600/80 text-white text-xl font-bold rounded-xl shadow-lg hover:bg-blue-700 transition-all duration-300 hover:scale-105 flex items-center justify-center gap-3 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400"
            >
              <Users size={24} /> Two Player
            </button>
          </div>
        </div>

        {/* Continent Challenge */}
        <div className="p-4 border border-slate-600 rounded-lg">
           <h3 className="text-2xl font-bold text-slate-100 flex items-center justify-center gap-2 mb-4"><Compass size={24} /> Continent Challenge</h3>
           <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
             {availableContinents.map(continent => (
               <button 
                 key={continent} 
                 onClick={() => handleContinentSelect(continent)} 
                 className="p-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-all duration-300 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400"
               >
                 {continent} ({continentQuestionCounts[continent] || 0})
               </button>
             ))}
           </div>
        </div>
        
        <button onClick={() => setShowHowToPlay(true)} className="mt-8 text-slate-300 hover:text-white transition-colors flex items-center justify-center gap-2 mx-auto focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-yellow-400 rounded-md p-1">
          <HelpCircle size={20} /> How to Play
        </button>
      </div>

      {showHowToPlay && <HowToPlayModal onClose={() => setShowHowToPlay(false)} />}
    </>
  );
};