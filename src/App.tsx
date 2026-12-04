import React, { useState } from 'react';
import { Coins } from 'lucide-react';
import { PlatformProvider, SHOP_ITEMS, usePlatform } from './store/usePlatformStore';
import { HubTab, TopBar } from './components/TopBar';
import { HubPage } from './components/HubPage';
import { AvatarEditor } from './components/AvatarEditor';
import { AchievementsView } from './components/AchievementsView';
import { SettingsModal } from './components/SettingsModal';
import { InGameShell } from './components/InGameShell';
import { getRegisteredGame } from './games/registry';
import { soundEngine } from './audio/soundEngine';

const BachBloxShell: React.FC = () => {
  const {
    coins,
    avatar,
    ownedIds,
    stats,
    forestSave,
    settings,
    coinToasts,
    canClaimDailyBonus,
    updateAvatar,
    buyItem,
    addCoins,
    updateStats,
    saveForest,
    updateSettings,
    claimDailyBonus,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<HubTab>('discover');
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const activeGame = getRegisteredGame(activeGameId);

  const handleLaunchGame = (gameId: string) => {
    soundEngine.playClick();
    setActiveGameId(gameId);
    setIsPaused(false);
  };

  const handleExitToHub = () => {
    soundEngine.playClick();
    setActiveGameId(null);
    setIsPaused(false);
  };

  const handleToggleSound = () => {
    updateSettings({ soundEnabled: !settings.soundEnabled });
  };

  const handleToggleKeyboardHint = () => {
    updateSettings({ showTypingKeyboardHint: !settings.showTypingKeyboardHint });
  };

  return (
    <>
      {activeGame ? (
        <InGameShell
          manifest={activeGame.manifest}
          coins={coins}
          soundEnabled={settings.soundEnabled}
          isPaused={isPaused}
          onTogglePause={() => setIsPaused((p) => !p)}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => setSettingsOpen(true)}
          onExitToHub={handleExitToHub}
        >
          <activeGame.Component
            avatar={avatar}
            settings={settings}
            coins={coins}
            stats={stats}
            forestSave={forestSave}
            onAddCoins={addCoins}
            onUpdateStats={updateStats}
            onSaveForest={saveForest}
            onExitToHub={handleExitToHub}
            onOpenSettings={() => setSettingsOpen(true)}
            onToggleSound={handleToggleSound}
            onToggleKeyboardHint={handleToggleKeyboardHint}
            isPaused={isPaused || settingsOpen}
          />
        </InGameShell>
      ) : (
        <div className="app-shell">
          <TopBar
            activeTab={activeTab}
            onSelectTab={(tab) => {
              soundEngine.playClick();
              setActiveTab(tab);
            }}
            coins={coins}
            avatar={avatar}
            onOpenSettings={() => {
              soundEngine.playClick();
              setSettingsOpen(true);
            }}
          />

          <main className="page-container">
            {activeTab === 'discover' && (
              <HubPage
                avatar={avatar}
                stats={stats}
                forestSave={forestSave}
                canClaimDailyBonus={canClaimDailyBonus}
                onClaimDailyBonus={claimDailyBonus}
                onLaunchGame={handleLaunchGame}
                onGoToAvatar={() => setActiveTab('avatar')}
              />
            )}

            {activeTab === 'avatar' && (
              <AvatarEditor
                avatar={avatar}
                coins={coins}
                ownedIds={ownedIds}
                onUpdateAvatar={updateAvatar}
                onBuyItem={buyItem}
              />
            )}

            {activeTab === 'stats' && (
              <AchievementsView
                stats={stats}
                coins={coins}
                ownedCount={ownedIds.length}
                totalItems={SHOP_ITEMS.length}
                avatar={avatar}
              />
            )}
          </main>
        </div>
      )}

      {/* Global Coin Reward Toasts */}
      <div
        style={{
          position: 'fixed',
          bottom: 18,
          right: 18,
          zIndex: 120,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        {coinToasts.map((t) => (
          <div
            key={t.id}
            className="animate-toast"
            style={{
              background: 'rgba(18, 24, 36, 0.94)',
              border: '1px solid rgba(245, 183, 0, 0.55)',
              borderRadius: 12,
              padding: '9px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
            }}
          >
            <Coins size={18} color="#f5b700" />
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 900, color: '#ffd44d' }}>
                +{t.amount} B-Coins
              </div>
              <div style={{ fontSize: 11.5, color: '#e2e8f0' }}>{t.reason}</div>
            </div>
          </div>
        ))}
      </div>

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
};

export function App() {
  return (
    <PlatformProvider>
      <BachBloxShell />
    </PlatformProvider>
  );
}

export default App;
