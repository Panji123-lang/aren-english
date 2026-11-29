import React, { useEffect, useRef } from 'react';
import {
  Animated,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  BookOpen,
  Home,
  Layers,
  Map as MapIcon,
  Sparkles,
  User,
} from 'lucide-react-native';
import { HomeScreen } from './src/screens/HomeScreen';
import { MapScreen } from './src/screens/MapScreen';
import { VocabScreen } from './src/screens/VocabScreen';
import { LearnScreen } from './src/screens/LearnScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { type ArenTab, useArenStore } from './src/store/useArenStore';
import { getPalette } from './src/theme';

const NAV_ITEMS: {
  id: ArenTab;
  label: string;
  icon: typeof Home;
  color: string;
}[] = [
  { id: 'home', label: 'Home', icon: Home, color: '#7C3AED' },
  { id: 'map', label: 'Map', icon: MapIcon, color: '#0EA5E9' },
  { id: 'vocab', label: 'Vocab', icon: Layers, color: '#F97316' },
  { id: 'learn', label: 'Learn', icon: BookOpen, color: '#10B981' },
  { id: 'profile', label: 'Profile', icon: User, color: '#EC4899' },
];

function ArenAppShell() {
  const {
    activeTab,
    themeMode,
    toastText,
    setActiveTab,
    clearToast,
  } = useArenStore();

  const p = getPalette(themeMode);
  const isNight = themeMode === 'night';
  const lastBackRef = useRef(0);
  const toastAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toastText) return;
    Animated.spring(toastAnim, {
      toValue: 1,
      friction: 7,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(toastAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => clearToast());
    }, 2400);

    return () => clearTimeout(timer);
  }, [toastText, toastAnim, clearToast]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      const now = Date.now();
      if (now - lastBackRef.current < 2000) {
        return false;
      }
      lastBackRef.current = now;
      ToastAndroid.show('Tekan sekali lagi untuk keluar', ToastAndroid.SHORT);
      return true;
    });
    return () => sub.remove();
  }, [activeTab, setActiveTab]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: p.bg }]} edges={['top', 'bottom']}>
      <StatusBar style={isNight ? 'light' : 'dark'} backgroundColor={p.bg} />

      <View style={{ flex: 1 }}>
        {activeTab === 'home' && <HomeScreen />}
        {activeTab === 'map' && <MapScreen />}
        {activeTab === 'vocab' && <VocabScreen />}
        {activeTab === 'learn' && <LearnScreen />}
        {activeTab === 'profile' && <ProfileScreen />}
      </View>

      {/* XP Toast Banner */}
      {toastText ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              backgroundColor: p.primary,
              opacity: toastAnim,
              transform: [
                {
                  translateY: toastAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-24, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Sparkles size={15} color="#FDE68A" />
          <Text style={styles.toastText}>{toastText}</Text>
        </Animated.View>
      ) : null}

      {/* Floating Tactile 5-Tab Clay Dock */}
      <View pointerEvents="box-none" style={styles.dockWrap}>
        <View
          style={[
            styles.dock,
            {
              backgroundColor: p.dockBg,
              borderColor: p.dockBorder,
            },
          ]}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setActiveTab(item.id);
                }}
                style={({ pressed }) => [
                  styles.navBtn,
                  active ? { backgroundColor: item.color } : null,
                  { transform: [{ scale: pressed ? 0.9 : 1 }] },
                ]}
              >
                <Icon size={20} color={active ? '#FFFFFF' : p.subtext} />
                <Text
                  style={[
                    styles.navLabel,
                    { color: active ? '#FFFFFF' : p.subtext },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ArenAppShell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  toast: {
    position: 'absolute',
    top: 14,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 99,
    elevation: 6,
  },
  toastText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  dockWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
  },
  dock: {
    flexDirection: 'row',
    gap: 4,
    padding: 6,
    borderRadius: 24,
    borderWidth: 2,
    borderBottomWidth: 5,
    elevation: 10,
  },
  navBtn: {
    flex: 1,
    minHeight: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navLabel: { fontSize: 10, fontWeight: '900' },
});
