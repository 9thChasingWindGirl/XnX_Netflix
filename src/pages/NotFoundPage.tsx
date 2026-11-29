import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCompass, faHouse } from '@fortawesome/free-solid-svg-icons';
import { useApp } from '../context/AppContext';

export const NotFoundPage: React.FC = () => {
  const { navigate, goBack } = useApp();

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-5xl font-bold text-[#E50914]">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-[#FFFFFF]">
        Route Not Matched
      </h1>
      <p className="mt-2 text-sm text-[#B3B3B3]">
        The requested XnX Player view could not be located. Return to Home or open Discover.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
        >
          <FontAwesomeIcon icon={faHouse} />
          <span>Go Home</span>
        </button>
        <button
          type="button"
          onClick={goBack}
          className="flex items-center gap-2 rounded-lg border border-white/15 bg-[#181818] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
        >
          <FontAwesomeIcon icon={faCompass} />
          <span>Go Back</span>
        </button>
      </div>
    </div>
  );
};
