
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell } from './components/layout/AppShell';
import { HomeView } from './features/home/HomeView';
import { MapView } from './features/journey3d/MapView';
import { VocabView } from './features/vocab/VocabView';
import { GrammarView } from './features/grammar/GrammarView';
import { ProfileView } from './features/profile/ProfileView';
import { useArenStore } from './store/useArenStore';
import { registerAndroidBackHandler } from './services/nativeSystem';
import { springSnappy } from './styles/motionTokens';

export function App() {
  const { activeTab, setActiveTab } = useArenStore();

  useEffect(() => {
    return registerAndroidBackHandler(() => {
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    });
  }, [activeTab, setActiveTab]);

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.99 }}
          transition={springSnappy}
        >
          {activeTab === 'home' && <HomeView />}
          {activeTab === 'map' && <MapView />}
          {activeTab === 'vocab' && <VocabView />}
          {activeTab === 'learn' && <GrammarView />}
          {activeTab === 'profile' && <ProfileView />}
        </motion.div>
      </AnimatePresence>
    </AppShell>
  );
}

export default App;
