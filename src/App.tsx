import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from './store/useAppStore';
import { ScaledStage } from './components/ui/ScaledStage';
import { RoomLobbyView } from './components/lobby/RoomLobbyView';
import { BattleBoardView } from './components/board/BattleBoardView';
import { DeckBuildView } from './components/deck/DeckBuildView';

export const App: React.FC = () => {
  const view = useAppStore((s) => s.view);
  const initVaultSync = useAppStore((s) => s.initVaultSync);

  useEffect(() => {
    const unsub = initVaultSync();
    return unsub;
  }, [initVaultSync]);

  return (
    <ScaledStage>
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="w-full h-full"
        >
          {view === 'lobby' && <RoomLobbyView />}
          {view === 'board' && <BattleBoardView />}
          {view === 'deckbuild' && <DeckBuildView />}
        </motion.div>
      </AnimatePresence>
    </ScaledStage>
  );
};

export default App;
