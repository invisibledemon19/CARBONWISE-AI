import React, { useEffect, useState } from 'react';
import { Leaf } from 'lucide-react';

const ECO_FACTS = [
  "Your digital footprint accounts for about 3.7% of global greenhouse emissions.",
  "Swapping one beef meal for a plant-based meal saves approximately 3 kg of CO2 equivalent.",
  "Public trains generate 80% less carbon emissions per passenger kilometer than single-occupancy vehicles.",
  "Phantom load—devices plugged in but not active—can account for up to 10% of household energy use.",
  "Lowering your indoor thermostat by just 1°C can trim energy footprint by 8% over the season."
];

export const LoadingScreen: React.FC = () => {
  const [fact, setFact] = useState('');

  useEffect(() => {
    const randomFact = ECO_FACTS[Math.floor(Math.random() * ECO_FACTS.length)] || '';
    setFact(randomFact);
  }, []);

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-slate-50 dark:bg-forest-950 z-50 p-6 transition-colors duration-300">
      <div className="relative flex items-center justify-center mb-8">
        {/* Ring animations */}
        <div className="absolute w-24 h-24 border-2 border-forest-500/20 rounded-full animate-ping"></div>
        <div className="absolute w-20 h-20 border-2 border-forest-500/40 rounded-full animate-pulse-ring"></div>
        <div className="w-16 h-16 bg-forest-600 rounded-full flex items-center justify-center text-white shadow-lg z-10">
          <Leaf className="w-8 h-8 animate-bounce" />
        </div>
      </div>
      
      <h2 className="text-2xl font-bold text-forest-800 dark:text-forest-200 mb-2">
        CarbonWise AI
      </h2>
      <p className="text-sm text-forest-600/80 dark:text-forest-400/80 mb-6 font-medium animate-pulse">
        Initializing Eco System...
      </p>

      {/* Fact card */}
      <div className="max-w-md bg-white dark:bg-forest-900 border border-slate-200/50 dark:border-forest-800/30 rounded-2xl p-5 shadow-sm text-center animate-fade-in">
        <span className="text-xs uppercase font-semibold text-forest-600 dark:text-forest-400 tracking-wider block mb-2">
          Did You Know?
        </span>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
          {fact}
        </p>
      </div>
    </div>
  );
};
