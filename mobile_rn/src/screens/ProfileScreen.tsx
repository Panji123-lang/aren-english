import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  Award,
  CheckCircle2,
  Flame,
  Server,
  Sparkles,
  Target,
  Trash2,
  Volume2,
  WifiOff,
} from 'lucide-react-native';
import {
  checkServerHealth,
  speakAudio,
  type ServerHealth,
} from '../services/api';
import { useArenStore } from '../store/useArenStore';
import { getPalette } from '../theme';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'];

export function ProfileScreen() {
  const {
    xp,
    streak,
    themeMode,
    voiceId,
    serverUrl,
    completedIds,
    vocabDeck,
    masteredWordIds,
    weeklyXp,
    dailyGoalMins,
    setServerUrl,
    setDailyGoal,
    resetProgress,
  } = useArenStore();

  const p = getPalette(themeMode);
  const isNight = themeMode === 'night';

  const [selectedDay, setSelectedDay] = useState(6);
  const [confirmReset, setConfirmReset] = useState(false);
  const [urlInput, setUrlInput] = useState(serverUrl);
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<ServerHealth | null>(null);
  const [healthErr, setHealthErr] = useState<string | null>(null);

  const maxWeekly = Math.max(100, ...weeklyXp);
  const rankTitle =
    xp >= 600
      ? 'B2 Fluency Knight'
      : xp >= 380
        ? 'B1 Harbor Navigator'
        : 'A2 Trail Explorer';

  const tapHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleTestServer = async () => {
    tapHaptic();
    const clean = urlInput.trim().replace(/\/+$/, '');
    setServerUrl(clean);
    setUrlInput(clean);
    setChecking(true);
    setHealthErr(null);
    try {
      const res = await checkServerHealth(clean);
      setHealth(res);
    } catch {
      setHealth(null);
      setHealthErr(`Server belum merespons di ${clean}`);
    } finally {
      setChecking(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Banner */}
      <View style={[styles.hero, { backgroundColor: p.primary, borderColor: p.primaryDark }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={styles.avatar}>
            <Award size={28} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.rankBadge}>
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
                {rankTitle}
              </Text>
            </View>
            <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900', marginTop: 4 }}>
              Aren Explorer
            </Text>
            <Text style={{ color: '#EDE9FE', fontSize: 12, fontWeight: '600' }}>
              {completedIds.length}/5 Pulau • {masteredWordIds.length} Kata Dikuasai
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
          <View style={styles.statBox}>
            <Flame size={16} color="#FDE68A" />
            <Text style={styles.statVal}>{streak}d</Text>
            <Text style={styles.statLbl}>Streak</Text>
          </View>
          <View style={styles.statBox}>
            <Sparkles size={16} color="#FDE68A" />
            <Text style={styles.statVal}>{xp}</Text>
            <Text style={styles.statLbl}>Total XP</Text>
          </View>
          <View style={styles.statBox}>
            <Target size={16} color="#FDE68A" />
            <Text style={styles.statVal}>{dailyGoalMins}m</Text>
            <Text style={styles.statLbl}>Goal/Hari</Text>
          </View>
        </View>
      </View>

      {/* Server AI & Suara */}
      <View style={[styles.card, { backgroundColor: p.card, borderColor: p.sky }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={[styles.iconBox, { backgroundColor: p.sky }]}>
            <Server size={18} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '900', color: p.text }}>
              Server AI & Suara
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '600', color: p.subtext }}>
              Backend Vercel untuk ElevenLabs & Gemini Coach
            </Text>
          </View>
        </View>

        <TextInput
          value={urlInput}
          onChangeText={setUrlInput}
          autoCapitalize="none"
          keyboardType="url"
          placeholder="URL server backend kamu"
          placeholderTextColor={p.subtext}
          style={[
            styles.input,
            { backgroundColor: p.inputBg, borderColor: p.border, color: p.text },
          ]}
        />

        <Pressable
          disabled={checking}
          onPress={() => void handleTestServer()}
          style={[styles.testBtn, { backgroundColor: p.sky, borderColor: '#0284C7' }]}
        >
          {checking ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Server size={16} color="#FFFFFF" />
          )}
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>
            {checking ? 'Mengecek Koneksi...' : 'Simpan & Tes Server'}
          </Text>
        </Pressable>

        {health ? (
          <View style={styles.okBox}>
            <CheckCircle2 size={17} color={p.emerald} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '900', color: p.emerald }}>
                Server Terhubung!
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: p.text }}>
                Suara: {health.elevenLabs ? 'ElevenLabs Aktif' : 'MP3 Fallback'} • AI Coach:{' '}
                {health.aiCoach ? 'LLM Aktif' : 'Lokal'}
              </Text>
            </View>
          </View>
        ) : null}

        {healthErr ? (
          <View style={styles.errBox}>
            <WifiOff size={16} color="#F43F5E" />
            <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: '#F43F5E' }}>
              {healthErr}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Weekly Chart */}
      <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 10, fontWeight: '900', color: p.pink }}>WEEKLY MOMENTUM</Text>
            <Text style={{ fontSize: 17, fontWeight: '900', color: p.text }}>Aktivitas 7 Hari</Text>
          </View>
          <View style={{ backgroundColor: 'rgba(236,72,153,0.15)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 }}>
            <Text style={{ fontSize: 12, fontWeight: '900', color: p.pink }}>
              {DAYS[selectedDay]}: {weeklyXp[selectedDay]} XP
            </Text>
          </View>
        </View>

        <View style={styles.chartRow}>
          {weeklyXp.map((val, idx) => {
            const pct = Math.max(18, Math.round((val / maxWeekly) * 100));
            const active = idx === selectedDay;
            return (
              <Pressable
                key={DAYS[idx]}
                onPress={() => {
                  tapHaptic();
                  setSelectedDay(idx);
                }}
                style={styles.barCol}
              >
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${pct}%`,
                        backgroundColor: active
                          ? p.primary
                          : isNight
                            ? '#312E81'
                            : '#DDD6FE',
                      },
                    ]}
                  />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '800', color: active ? p.pink : p.subtext }}>
                  {DAYS[idx]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Vocab Vault */}
      <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '900', color: p.text }}>Vocab Vault</Text>
          <Text style={{ fontSize: 12, fontWeight: '900', color: p.primary }}>
            {vocabDeck.length} kata
          </Text>
        </View>
        {vocabDeck.slice(0, 5).map((card) => (
          <View
            key={card.id}
            style={[styles.vaultRow, { backgroundColor: isNight ? '#13112B' : '#FFFBEB', borderColor: p.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '900', color: p.text }}>
                {card.word} <Text style={{ fontSize: 12, color: p.orange }}>{card.ipa}</Text>
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '600', color: p.subtext }} numberOfLines={1}>
                {card.meaningId}
              </Text>
            </View>
            <Pressable
              onPress={() => void speakAudio(card.word, serverUrl, voiceId)}
              style={[styles.miniBtn, { borderColor: p.orange }]}
            >
              <Volume2 size={16} color={p.orange} />
            </Pressable>
          </View>
        ))}
      </View>

      {/* Daily Goal & Reset */}
      <View style={[styles.card, { backgroundColor: p.card, borderColor: p.border }]}>
        <Text style={{ fontSize: 17, fontWeight: '900', color: p.text }}>Target Belajar Harian</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[5, 10, 15, 20].map((m) => {
            const active = dailyGoalMins === m;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  tapHaptic();
                  setDailyGoal(m);
                }}
                style={[
                  styles.goalBtn,
                  {
                    backgroundColor: active ? p.primary : p.inputBg,
                    borderColor: active ? p.primaryDark : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: '900', color: active ? '#FFFFFF' : p.text }}>
                  {m}m
                </Text>
              </Pressable>
            );
          })}
        </View>

        {!confirmReset ? (
          <Pressable
            onPress={() => setConfirmReset(true)}
            style={styles.resetTrigger}
          >
            <Trash2 size={15} color="#F43F5E" />
            <Text style={{ fontSize: 12, fontWeight: '900', color: '#F43F5E' }}>
              Reset Semua Progres
            </Text>
          </Pressable>
        ) : (
          <View style={styles.confirmBox}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: p.text, textAlign: 'center' }}>
              Yakin ingin reset XP, streak, dan kosakata tersimpan?
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              <Pressable
                onPress={() => setConfirmReset(false)}
                style={[styles.confirmBtn, { backgroundColor: '#FFFFFF', borderColor: '#94A3B8' }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '900', color: '#2B2533' }}>Batal</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  tapHaptic();
                  resetProgress();
                  setConfirmReset(false);
                }}
                style={[styles.confirmBtn, { backgroundColor: '#E11D48', borderColor: '#9F1239' }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '900', color: '#FFFFFF' }}>Ya, Reset</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 116, gap: 14 },
  hero: { borderRadius: 26, borderWidth: 2, borderBottomWidth: 6, padding: 18 },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  statBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statVal: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', marginTop: 3 },
  statLbl: { color: '#EDE9FE', fontSize: 10, fontWeight: '700' },
  card: { borderRadius: 24, borderWidth: 2, borderBottomWidth: 5, padding: 16, gap: 10 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 44, borderRadius: 14, borderWidth: 2, paddingHorizontal: 12, fontSize: 13, fontWeight: '700' },
  testBtn: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderBottomWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  okBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#34D399',
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  errBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FB7185',
    backgroundColor: 'rgba(244,63,94,0.12)',
  },
  chartRow: { flexDirection: 'row', height: 140, alignItems: 'flex-end', gap: 8, marginTop: 8 },
  barCol: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  vaultRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 14, borderWidth: 2 },
  miniBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 2, backgroundColor: 'rgba(249,115,22,0.12)', alignItems: 'center', justifyContent: 'center' },
  goalBtn: { flex: 1, minHeight: 44, borderRadius: 14, borderWidth: 2, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center' },
  resetTrigger: {
    marginTop: 6,
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(244,63,94,0.4)',
    backgroundColor: 'rgba(244,63,94,0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmBox: { padding: 12, borderRadius: 16, borderWidth: 2, borderColor: '#FB7185', backgroundColor: 'rgba(244,63,94,0.1)' },
  confirmBtn: { flex: 1, minHeight: 42, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
