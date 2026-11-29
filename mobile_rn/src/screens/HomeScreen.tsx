import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Gift,
  Headphones,
  Layers,
  Map as MapIcon,
  Mic,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react-native';
import { JOURNEY_NODES } from '../data/arenData';
import {
  evaluateNodeMastery,
  getUnlockedNodeIds,
  useArenStore,
} from '../store/useArenStore';
import { getPalette } from '../theme';

export function HomeScreen() {
  const store = useArenStore();
  const {
    xp,
    streak,
    themeMode,
    completedIds,
    claimedMissions,
    missions,
    vocabDeck,
    toggleTheme,
    claimMissionReward,
    setActiveTab,
    goToVocabLevel,
    goToLearnTab,
  } = store;

  const p = getPalette(themeMode);
  const isNight = themeMode === 'night';
  const unlockedIds = getUnlockedNodeIds(completedIds);
  const currentId = unlockedIds[unlockedIds.length - 1] || 1;
  const activeNode =
    JOURNEY_NODES.find((n) => n.id === currentId) || JOURNEY_NODES[0];
  const mastery = evaluateNodeMastery(activeNode, store);
  const vocabMet = mastery.vocabDone >= mastery.vocabNeeded;
  const drillMet = mastery.bestScore >= mastery.minDrillScore;

  const tapHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const missionList = [
    {
      id: 'm-grammar',
      title: 'Selesaikan 3 Soal Grammar',
      current: Math.min(3, missions.grammarSolved),
      target: 3,
      reward: 30,
      color: p.emerald,
      icon: BookOpen,
      onOpen: () => goToLearnTab('grammar', activeNode.requirements.moduleId),
    },
    {
      id: 'm-vocab',
      title: 'Review 5 Kartu Vocab',
      current: Math.min(5, missions.flashcardsReviewed),
      target: 5,
      reward: 25,
      color: p.orange,
      icon: Layers,
      onOpen: () => goToVocabLevel(activeNode.cefr),
    },
    {
      id: 'm-listen',
      title: 'Putar 1 Sesi Listening',
      current: Math.min(1, missions.listeningCompleted),
      target: 1,
      reward: 25,
      color: p.sky,
      icon: Headphones,
      onOpen: () => goToLearnTab('listening'),
    },
  ];

  const doneMissions = missionList.filter((m) => m.current >= m.target).length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Top HUD */}
      <View style={styles.headerRow}>
        <View style={styles.brandRow}>
          <View style={[styles.logoBox, { backgroundColor: p.primary, borderColor: '#A78BFA' }]}>
            <Compass size={24} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[styles.kicker, { color: isNight ? '#67E8F9' : p.primary }]}>
              AREN : ENGLISH
            </Text>
            <Text style={[styles.title, { color: p.text }]}>Home Hub</Text>
          </View>
        </View>

        <View style={styles.hudRight}>
          <View style={[styles.pillBadge, { backgroundColor: isNight ? '#451A03' : '#FEF3C7', borderColor: '#F59E0B' }]}>
            <Flame size={14} color="#F97316" fill="#F97316" />
            <Text style={[styles.pillText, { color: isNight ? '#FCD34D' : '#92400E' }]}>
              {streak}d
            </Text>
          </View>

          <View style={[styles.pillBadge, { backgroundColor: isNight ? '#2E1065' : '#EDE9FE', borderColor: p.primary }]}>
            <Sparkles size={14} color={p.primary} />
            <Text style={[styles.pillText, { color: isNight ? '#DDD6FE' : '#5B21B6' }]}>
              {xp}
            </Text>
          </View>

          <Pressable
            onPress={() => {
              tapHaptic();
              toggleTheme();
            }}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: isNight ? '#FBBF24' : '#312E81',
                borderColor: isNight ? '#D97706' : '#1E1B4B',
                transform: [{ scale: pressed ? 0.92 : 1 }],
              },
            ]}
          >
            {isNight ? <Sun size={18} color="#1E1B4B" /> : <Moon size={18} color="#FDE68A" />}
          </Pressable>
        </View>
      </View>

      {/* Active Stage Hero */}
      <View style={[styles.heroCard, { backgroundColor: p.primary, borderColor: p.primaryDark }]}>
        <View style={styles.heroTopRow}>
          <View style={styles.avatarBadge}>
            <Compass size={32} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.stageTag}>
              <Text style={styles.stageTagText}>
                Stage Aktif • {activeNode.cefr} ({unlockedIds.length}/5 Pulau)
              </Text>
            </View>
            <Text style={styles.heroTitle} numberOfLines={1}>
              {activeNode.title}
            </Text>
            <Text style={styles.heroSub}>
              Vocab {mastery.vocabDone}/{mastery.vocabNeeded} • Drill {mastery.bestScore}%
            </Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.max(8, Math.round(mastery.overallRatio * 100))}%` },
            ]}
          />
        </View>

        <View style={styles.heroBtnRow}>
          <Pressable
            onPress={() => {
              tapHaptic();
              setActiveTab('map');
            }}
            style={({ pressed }) => [
              styles.heroBtnSecondary,
              { opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <MapIcon size={16} color="#FFFFFF" />
            <Text style={styles.heroBtnSecText}>Buka Peta 3D</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              tapHaptic();
              if (!vocabMet) goToVocabLevel(activeNode.cefr);
              else if (!drillMet) goToLearnTab('grammar', activeNode.requirements.moduleId);
              else setActiveTab('map');
            }}
            style={({ pressed }) => [
              styles.heroBtnPrimary,
              { transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
          >
            <Text style={styles.heroBtnPriText}>
              {!vocabMet ? 'Latih Vocab' : !drillMet ? 'Mulai Kuis' : 'Lihat Pulau'}
            </Text>
            <ArrowRight size={16} color="#2B2533" />
          </Pressable>
        </View>
      </View>

      {/* Quick Launch 2x2 */}
      <View style={styles.gridRow}>
        <Pressable
          onPress={() => {
            tapHaptic();
            goToVocabLevel(activeNode.cefr);
          }}
          style={({ pressed }) => [
            styles.quickCard,
            {
              backgroundColor: p.card,
              borderColor: isNight ? '#9A3412' : '#FED7AA',
              transform: [{ scale: pressed ? 0.96 : 1 }],
            },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: p.orange }]}>
            <Layers size={20} color="#FFFFFF" />
          </View>
          <Text style={[styles.quickTitle, { color: p.text }]}>Vocab Studio</Text>
          <Text style={[styles.quickSub, { color: p.subtext }]}>
            {vocabDeck.length} kata + suara native
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            tapHaptic();
            setActiveTab('map');
          }}
          style={({ pressed }) => [
            styles.quickCard,
            {
              backgroundColor: p.card,
              borderColor: isNight ? '#075985' : '#BAE6FD',
              transform: [{ scale: pressed ? 0.96 : 1 }],
            },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: p.sky }]}>
            <MapIcon size={20} color="#FFFFFF" />
          </View>
          <Text style={[styles.quickTitle, { color: p.text }]}>World Map 3D</Text>
          <Text style={[styles.quickSub, { color: p.subtext }]}>
            {unlockedIds.length}/5 pulau terbuka
          </Text>
        </Pressable>
      </View>

      <View style={styles.gridRow}>
        <Pressable
          onPress={() => {
            tapHaptic();
            goToLearnTab('grammar', activeNode.requirements.moduleId);
          }}
          style={({ pressed }) => [
            styles.quickCard,
            {
              backgroundColor: p.card,
              borderColor: isNight ? '#065F46' : '#A7F3D0',
              transform: [{ scale: pressed ? 0.96 : 1 }],
            },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: p.emerald }]}>
            <BookOpen size={20} color="#FFFFFF" />
          </View>
          <Text style={[styles.quickTitle, { color: p.text }]}>Grammar</Text>
          <Text style={[styles.quickSub, { color: p.subtext }]}>
            Latihan rumus cepat
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            tapHaptic();
            goToLearnTab('speaking');
          }}
          style={({ pressed }) => [
            styles.quickCard,
            {
              backgroundColor: p.card,
              borderColor: isNight ? '#5B21B6' : '#DDD6FE',
              transform: [{ scale: pressed ? 0.96 : 1 }],
            },
          ]}
        >
          <View style={[styles.quickIcon, { backgroundColor: p.primary }]}>
            <Mic size={20} color="#FFFFFF" />
          </View>
          <Text style={[styles.quickTitle, { color: p.text }]}>Speaking AI</Text>
          <Text style={[styles.quickSub, { color: p.subtext }]}>
            Mic + koreksi Gemini
          </Text>
        </Pressable>
      </View>

      {/* Daily Missions */}
      <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.kicker, { color: p.orange }]}>DAILY QUESTS</Text>
            <Text style={[styles.sectionTitle, { color: p.text }]}>Misi Hari Ini</Text>
          </View>
          <View style={[styles.donePill, { backgroundColor: isNight ? '#451A03' : '#FEF3C7' }]}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: isNight ? '#FCD34D' : '#92400E' }}>
              {doneMissions}/3 Selesai
            </Text>
          </View>
        </View>

        <View style={{ gap: 10, marginTop: 12 }}>
          {missionList.map((m) => {
            const Icon = m.icon;
            const done = m.current >= m.target;
            const claimed = claimedMissions.includes(m.id);
            const pct = Math.round((m.current / m.target) * 100);

            return (
              <View
                key={m.id}
                style={[
                  styles.missionItem,
                  {
                    backgroundColor: isNight ? '#13112B' : '#FFFBF5',
                    borderColor: isNight ? '#312E81' : '#FDE68A',
                  },
                ]}
              >
                <Pressable
                  onPress={() => {
                    tapHaptic();
                    m.onOpen();
                  }}
                  style={[styles.missionIcon, { backgroundColor: m.color }]}
                >
                  <Icon size={20} color="#FFFFFF" />
                </Pressable>

                <View style={{ flex: 1 }}>
                  <View style={styles.missionTop}>
                    <Text style={[styles.missionTitle, { color: p.text }]} numberOfLines={1}>
                      {m.title}
                    </Text>
                    {done && !claimed ? (
                      <Pressable
                        onPress={() => {
                          void Haptics.notificationAsync(
                            Haptics.NotificationFeedbackType.Success
                          );
                          claimMissionReward(m.id, m.reward);
                        }}
                        style={styles.claimBtn}
                      >
                        <Gift size={13} color="#2B2533" />
                        <Text style={styles.claimBtnText}>+{m.reward}</Text>
                      </Pressable>
                    ) : (
                      <Text style={{ fontSize: 11, fontWeight: '800', color: p.subtext }}>
                        {claimed ? 'Diklaim' : `+${m.reward} XP`}
                      </Text>
                    )}
                  </View>

                  <View style={styles.missionBarRow}>
                    <View style={[styles.missionTrack, { backgroundColor: isNight ? '#1E1B4B' : '#E2E8F0' }]}>
                      <View
                        style={[
                          styles.missionFill,
                          { width: `${pct}%`, backgroundColor: m.color },
                        ]}
                      />
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: p.subtext }}>
                      {done ? 'MAX' : `${m.current}/${m.target}`}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 116, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 44,
    height: 44,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: '900' },
  hudRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 2,
  },
  pillText: { fontSize: 12, fontWeight: '900' },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: 26,
    borderWidth: 2,
    borderBottomWidth: 6,
    padding: 18,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarBadge: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageTag: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  stageTagText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', marginTop: 4 },
  heroSub: { color: '#EDE9FE', fontSize: 12, fontWeight: '600', marginTop: 2 },
  progressTrack: {
    height: 10,
    borderRadius: 99,
    backgroundColor: 'rgba(0,0,0,0.22)',
    marginTop: 14,
    overflow: 'hidden',
    padding: 2,
  },
  progressFill: { height: '100%', borderRadius: 99, backgroundColor: '#FCD34D' },
  heroBtnRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  heroBtnSecondary: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'rgba(255,255,255,0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroBtnSecText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  heroBtnPrimary: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: '#D97706',
    backgroundColor: '#FBBF24',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroBtnPriText: { color: '#2B2533', fontSize: 13, fontWeight: '900' },
  gridRow: { flexDirection: 'row', gap: 12 },
  quickCard: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 14,
  },
  quickIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickTitle: { fontSize: 15, fontWeight: '900', marginTop: 10 },
  quickSub: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  card: {
    borderRadius: 24,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 16,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 18, fontWeight: '900', marginTop: 2 },
  donePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  missionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 2,
    padding: 12,
  },
  missionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  missionTitle: { fontSize: 13, fontWeight: '800', flex: 1 },
  claimBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FBBF24',
    borderColor: '#D97706',
    borderWidth: 2,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  claimBtnText: { fontSize: 11, fontWeight: '900', color: '#2B2533' },
  missionBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  missionTrack: { flex: 1, height: 8, borderRadius: 99, overflow: 'hidden' },
  missionFill: { height: '100%', borderRadius: 99 },
});
