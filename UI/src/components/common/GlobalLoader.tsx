import React, { useEffect, useState } from 'react';
import Loader from './Loader';
import {
  isGlobalWritePending,
  subscribeGlobalLoader,
} from '../../utils/globalLoader';

const GlobalLoader: React.FC = () => {
  const [state, setState] = useState({
    isVisible: false,
    isWriting: false,
  });

  useEffect(() => {
    const unsubscribe = subscribeGlobalLoader(({ isVisible, isWriting }) => {
      setState({ isVisible, isWriting });
    });

    // Capture-phase guards block double-submits, repeated Enter presses,
    // and rapid clicks even before React finishes painting the overlay.
    const blockSubmit = (event: Event) => {
      if (isGlobalWritePending()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const blockEnter = (event: KeyboardEvent) => {
      if (event.key === 'Enter' && isGlobalWritePending()) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const blockRapidButtonClick = (event: Event) => {
      if (!isGlobalWritePending()) return;
      const target = event.target as HTMLElement | null;
      if (target && target.closest('button, input[type="submit"], input[type="button"], [role="button"]')) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener('submit', blockSubmit, true);
    window.addEventListener('keydown', blockEnter, true);
    window.addEventListener('click', blockRapidButtonClick, true);

    return () => {
      unsubscribe();
      window.removeEventListener('submit', blockSubmit, true);
      window.removeEventListener('keydown', blockEnter, true);
      window.removeEventListener('click', blockRapidButtonClick, true);
    };
  }, []);

  return (
    <Loader
      isLoading={state.isVisible}
      text={state.isWriting ? 'Please wait' : 'Loading'}
    />
  );
};

export default GlobalLoader;
