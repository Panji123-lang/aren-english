import React, { useEffect, useMemo, useRef } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Lock,
  Map as MapIcon,
  RotateCcw,
  Star,
  Unlock,
} from 'lucide-react-native';
import { JOURNEY_NODES } from '../data/arenData';
import {
  evaluateNodeMastery,
  getUnlockedNodeIds,
  useArenStore,
} from '../store/useArenStore';
import { getPalette } from '../theme';

const THREE_CDN =
  'https' + '://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';

function buildThreeMapHtml(initialStateJson: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: transparent; touch-action: none; }
    #stage { width: 100%; height: 100%; position: relative; }
    canvas { display: block; width: 100%; height: 100%; }
  </style>
</head>
<body>
<div id="stage"></div>
<script src="${THREE_CDN}"></script>
<script>
(function() {
  var state = ${initialStateJson};
  var stage = document.getElementById('stage');

  function postSelect(id) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'select', nodeId: id }));
    }
  }

  // Fallback 2D interaktif jika sedang offline (CDN Three.js tidak termuat)
  if (typeof window.THREE === 'undefined') {
    var cv = document.createElement('canvas');
    stage.appendChild(cv);
    var ctx = cv.getContext('2d');
    function draw2d() {
      var w = cv.width = stage.clientWidth || 340;
      var h = cv.height = stage.clientHeight || 300;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = state.night ? '#17153B' : '#7DD3FC';
      ctx.fillRect(0, 0, w, h);
      var pts = state.nodes.map(function(n, idx) {
        return {
          id: n.id,
          cefr: n.cefr,
          color: n.islandHex,
          x: w * (0.22 + (idx % 2 === 0 ? 0.08 : 0.48)),
          y: h * (0.82 - idx * 0.16)
        };
      });
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      pts.forEach(function(pt, i) { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); });
      ctx.stroke();
      ctx.setLineDash([]);
      pts.forEach(function(pt) {
        var open = state.unlockedIds.indexOf(pt.id) >= 0;
        var active = state.selectedNodeId === pt.id;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, active ? 26 : 21, 0, Math.PI * 2);
        ctx.fillStyle = open ? pt.color : '#64748B';
        ctx.fill();
        ctx.lineWidth = active ? 4 : 2;
        ctx.strokeStyle = active ? '#FACC15' : '#FFFFFF';
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(open ? pt.cefr : 'LOCK', pt.x, pt.y + 4);
      });
      cv._pts = pts;
    }
    cv.addEventListener('click', function(e) {
      var rect = cv.getBoundingClientRect();
      var x = e.clientX - rect.left, y = e.clientY - rect.top;
      (cv._pts || []).forEach(function(pt) {
        if (Math.hypot(x - pt.x, y - pt.y) < 30) postSelect(pt.id);
      });
    });
    window.updateMapState = function(next) { state = next; draw2d(); };
    window.resetCamera = function() {};
    draw2d();
    return;
  }

  // Three.js Ringan (60 FPS di Android: pixelRatio = 1, tanpa shadowMap berat)
  var THREE = window.THREE;
  var scene = new THREE.Scene();
  var w = stage.clientWidth || 340;
  var h = stage.clientHeight || 300;
  var camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 80);
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h);
  stage.appendChild(renderer.domElement);

  var yaw = 0.08, pitch = 0.62, dist = 10.2;
  var targetVec = new THREE.Vector3(0, 0.4, -0.5);
  function syncCamera() {
    camera.position.set(
      targetVec.x + Math.sin(yaw) * Math.cos(pitch) * dist,
      targetVec.y + Math.sin(pitch) * dist,
      targetVec.z + Math.cos(yaw) * Math.cos(pitch) * dist
    );
    camera.lookAt(targetVec);
  }
  syncCamera();

  var hemi = new THREE.HemisphereLight(0xfff7ed, 0x38bdf8, 1.0);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfffbeb, 1.1);
  sun.position.set(5, 10, 6);
  scene.add(sun);

  var oceanMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });
  var ocean = new THREE.Mesh(new THREE.CircleGeometry(14, 32), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.65;
  scene.add(ocean);

  var vectors = state.nodes.map(function(n) { return new THREE.Vector3(n.position[0], n.position[1], n.position[2]); });
  var curve = new THREE.CatmullRomCurve3(vectors);
  var stoneGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.12, 10);
  var stoneMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
  for (var i = 1; i < 22; i++) {
    var pt = curve.getPointAt(i / 22);
    if (vectors.some(function(v) { return v.distanceTo(pt) < 1.1; })) continue;
    var st = new THREE.Mesh(stoneGeo, stoneMat);
    st.position.set(pt.x, pt.y - 0.14, pt.z);
    scene.add(st);
  }

  var interactive = [];
  var topMats = {};
  var rings = {};
  var locks = {};
  var baseGeo = new THREE.CylinderGeometry(0.92, 0.52, 0.5, 16);
  var topGeo = new THREE.CylinderGeometry(1.06, 0.94, 0.22, 16);
  var ringGeo = new THREE.TorusGeometry(1.18, 0.065, 8, 28);
  var lockBoxGeo = new THREE.BoxGeometry(0.44, 0.38, 0.2);
  var lockRingGeo = new THREE.TorusGeometry(0.14, 0.045, 8, 16, Math.PI);
  var lockGold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.3, metalness: 0.4 });
  var lockSilver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.6 });

  state.nodes.forEach(function(node) {
    var g = new THREE.Group();
    g.position.set(node.position[0], node.position[1], node.position[2]);
    var base = new THREE.Mesh(baseGeo, new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.8 }));
    base.position.y = -0.24;
    base.userData = { nodeId: node.id };
    var topM = new THREE.MeshStandardMaterial({ color: node.islandHex, roughness: 0.45 });
    topMats[node.id] = topM;
    var top = new THREE.Mesh(topGeo, topM);
    top.position.y = 0.08;
    top.userData = { nodeId: node.id };
    var rMesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: node.accentHex, transparent: true, opacity: 0.5 }));
    rMesh.rotation.x = Math.PI / 2;
    rMesh.position.y = 0.21;
    rings[node.id] = rMesh;

    var lGrp = new THREE.Group();
    lGrp.position.set(0, 0.85, 0);
    var lb = new THREE.Mesh(lockBoxGeo, lockGold);
    lb.userData = { nodeId: node.id };
    var ls = new THREE.Mesh(lockRingGeo, lockSilver);
    ls.position.y = 0.18;
    lGrp.add(lb, ls);
    locks[node.id] = lGrp;

    g.add(base, top, rMesh, lGrp);
    interactive.push(base, top, lb);
    scene.add(g);
  });

  // Karakter Aren Ringan
  var aren = new THREE.Group();
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.48, 12), new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.4 }));
  body.position.y = 0.34;
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.5 }));
  head.position.y = 0.78;
  var cap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
  cap.position.y = 0.82;
  aren.add(body, head, cap);
  scene.add(aren);

  var currentArenPos = new THREE.Vector3();
  var desiredArenPos = new THREE.Vector3();

  function applyState(snap) {
    state = snap;
    oceanMat.color.setHex(state.night ? 0x1e1b4b : 0x38bdf8);
    hemi.intensity = state.night ? 0.72 : 1.05;
    state.nodes.forEach(function(n) {
      var open = state.unlockedIds.indexOf(n.id) >= 0;
      if (locks[n.id]) locks[n.id].visible = !open;
      if (topMats[n.id]) topMats[n.id].color.set(open ? n.islandHex : '#64748B');
    });
    var activeId = state.unlockedIds.indexOf(state.selectedNodeId) >= 0 ? state.selectedNodeId : 1;
    var node = state.nodes.find(function(n) { return n.id === activeId; }) || state.nodes[0];
    desiredArenPos.set(node.position[0], node.position[1] + 0.2, node.position[2]);
  }

  applyState(state);
  currentArenPos.copy(desiredArenPos);
  aren.position.copy(currentArenPos);

  window.updateMapState = applyState;
  window.resetCamera = function() { yaw = 0.08; pitch = 0.62; dist = 10.2; syncCamera(); };

  var down = false, moved = false, lx = 0, ly = 0;
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();

  renderer.domElement.addEventListener('pointerdown', function(e) {
    down = true; moved = false; lx = e.clientX; ly = e.clientY;
  });
  renderer.domElement.addEventListener('pointermove', function(e) {
    if (!down) return;
    var dx = e.clientX - lx, dy = e.clientY - ly;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    yaw -= dx * 0.008;
    pitch = Math.max(0.32, Math.min(1.22, pitch + dy * 0.006));
    lx = e.clientX; ly = e.clientY;
    syncCamera();
  });
  renderer.domElement.addEventListener('pointerup', function(e) {
    down = false;
    if (moved) return;
    var rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    var hits = raycaster.intersectObjects(interactive, false);
    if (hits.length > 0 && hits[0].object.userData.nodeId) {
      postSelect(hits[0].object.userData.nodeId);
    }
  });

  window.addEventListener('resize', function() {
    var nw = stage.clientWidth || 340, nh = stage.clientHeight || 300;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  var t = 0;
  function loop() {
    requestAnimationFrame(loop);
    t += 0.03;
    currentArenPos.lerp(desiredArenPos, 0.1);
    aren.position.set(currentArenPos.x, currentArenPos.y + Math.abs(Math.sin(t * 2)) * 0.08, currentArenPos.z);
    aren.rotation.y = Math.sin(t * 0.8) * 0.3;

    state.nodes.forEach(function(n) {
      var l = locks[n.id];
      if (l && l.visible) {
        l.rotation.y = t * 0.7 + n.id;
        l.position.y = 0.85 + Math.sin(t * 2 + n.id) * 0.06;
      }
      var r = rings[n.id];
      if (r) {
        var isSel = n.id === state.selectedNodeId;
        var s = isSel ? 1.06 + Math.sin(t * 3) * 0.05 : 0.96;
        r.scale.set(s, s, 1);
        r.material.opacity = isSel ? 0.95 : 0.3;
      }
    });
    renderer.render(scene, camera);
  }
  loop();
})();
</script>
</body>
</html>`;
}

export function MapScreen() {
  const store = useArenStore();
  const {
    selectedNodeId,
    themeMode,
    completedIds,
    selectNode,
    goToVocabLevel,
    goToLearnTab,
  } = store;

  const webRef = useRef<WebView | null>(null);
  const p = getPalette(themeMode);
  const isNight = themeMode === 'night';
  const unlockedIds = getUnlockedNodeIds(completedIds);

  const initialPayload = useMemo(
    () =>
      JSON.stringify({
        nodes: JOURNEY_NODES,
        selectedNodeId,
        unlockedIds,
        night: isNight,
      }),
    []
  );
  const mapHtml = useMemo(() => buildThreeMapHtml(initialPayload), [initialPayload]);

  useEffect(() => {
    const payload = JSON.stringify({
      nodes: JOURNEY_NODES,
      selectedNodeId,
      unlockedIds,
      night: isNight,
    });
    webRef.current?.injectJavaScript(
      `window.updateMapState && window.updateMapState(${payload}); true;`
    );
  }, [selectedNodeId, unlockedIds, isNight]);

  const activeIdx = Math.max(
    0,
    JOURNEY_NODES.findIndex((n) => n.id === selectedNodeId)
  );
  const activeNode = JOURNEY_NODES[activeIdx] || JOURNEY_NODES[0];
  const prevNode = JOURNEY_NODES.find((n) => n.id === activeNode.id - 1);
  const mastery = evaluateNodeMastery(activeNode, store);
  const isLocked = !mastery.unlocked;
  const isCompleted = completedIds.includes(activeNode.id) || mastery.mastered;
  const vocabMet = mastery.vocabDone >= mastery.vocabNeeded;
  const drillMet = mastery.bestScore >= mastery.minDrillScore;

  const tapHaptic = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleMessage = (ev: WebViewMessageEvent) => {
    try {
      const msg = JSON.parse(ev.nativeEvent.data) as { type?: string; nodeId?: number };
      if (msg.type === 'select' && typeof msg.nodeId === 'number') {
        tapHaptic();
        selectNode(msg.nodeId);
      }
    } catch {
      // Abaikan pesan tidak valid
    }
  };

  const handlePrimaryAction = () => {
    tapHaptic();
    if (isLocked && prevNode) {
      selectNode(prevNode.id);
      return;
    }
    if (!vocabMet) goToVocabLevel(activeNode.cefr);
    else if (!drillMet) goToLearnTab('grammar', activeNode.requirements.moduleId);
    else if (!mastery.listeningDone) goToLearnTab('listening');
    else if (!mastery.speakingDone) goToLearnTab('speaking');
    else goToVocabLevel(activeNode.cefr);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.bg }}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.brandRow}>
          <View style={[styles.iconBox, { backgroundColor: p.sky, borderColor: '#0284C7' }]}>
            <MapIcon size={20} color="#FFFFFF" />
          </View>
          <View>
            <Text style={[styles.kicker, { color: p.sky }]}>3D ADVENTURE</Text>
            <Text style={[styles.title, { color: p.text }]}>World Map</Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: isNight ? '#082F49' : '#E0F2FE', borderColor: p.sky }]}>
          <Text style={{ fontSize: 12, fontWeight: '900', color: isNight ? '#7DD3FC' : '#0369A1' }}>
            {unlockedIds.length}/5 Terbuka
          </Text>
        </View>
      </View>

      {/* Isolated 3D Map Container */}
      <View
        style={[
          styles.mapBox,
          {
            backgroundColor: isNight ? '#17153B' : '#7DD3FC',
            borderColor: isNight ? '#6D28D9' : '#38BDF8',
          },
        ]}
      >
        <WebView
          ref={webRef}
          originWhitelist={['*']}
          source={{ html: mapHtml }}
          onMessage={handleMessage}
          javaScriptEnabled
          scrollEnabled={false}
          style={{ flex: 1, backgroundColor: 'transparent' }}
        />

        {/* Biome Pill */}
        <View
          pointerEvents="none"
          style={[
            styles.biomePill,
            { backgroundColor: isNight ? 'rgba(27,25,54,0.9)' : 'rgba(255,255,255,0.92)' },
          ]}
        >
          {isLocked ? (
            <Lock size={13} color="#F59E0B" />
          ) : (
            <View style={[styles.dot, { backgroundColor: activeNode.accentHex }]} />
          )}
          <Text style={{ fontSize: 12, fontWeight: '800', color: p.text }}>
            {activeNode.biomeName}
            {isLocked ? ' (Terkunci)' : ''}
          </Text>
        </View>

        {/* Reset Camera Button */}
        <Pressable
          onPress={() => {
            tapHaptic();
            webRef.current?.injectJavaScript('window.resetCamera && window.resetCamera(); true;');
          }}
          style={[
            styles.resetBtn,
            { backgroundColor: isNight ? '#1B1936' : '#FFFFFF', borderColor: p.sky },
          ]}
        >
          <RotateCcw size={16} color={p.sky} />
        </Pressable>

        {/* Prev / Next Overlay */}
        <View style={styles.mapFooter}>
          <Pressable
            disabled={activeIdx <= 0}
            onPress={() => {
              tapHaptic();
              if (activeIdx > 0) selectNode(JOURNEY_NODES[activeIdx - 1].id);
            }}
            style={[
              styles.stepBtn,
              {
                backgroundColor: isNight ? '#1B1936' : '#FFFFFF',
                opacity: activeIdx <= 0 ? 0.4 : 1,
              },
            ]}
          >
            <ChevronLeft size={18} color={p.text} />
          </Pressable>

          <View style={styles.hintPill}>
            <Text style={styles.hintText}>Geser 3D • Tap Pulau</Text>
          </View>

          <Pressable
            disabled={activeIdx >= JOURNEY_NODES.length - 1}
            onPress={() => {
              tapHaptic();
              if (activeIdx < JOURNEY_NODES.length - 1) {
                selectNode(JOURNEY_NODES[activeIdx + 1].id);
              }
            }}
            style={[
              styles.stepBtn,
              {
                backgroundColor: isNight ? '#1B1936' : '#FFFFFF',
                opacity: activeIdx >= JOURNEY_NODES.length - 1 ? 0.4 : 1,
              },
            ]}
          >
            <ChevronRight size={18} color={p.text} />
          </Pressable>
        </View>
      </View>

      {/* Island Selector Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {JOURNEY_NODES.map((node) => {
          const active = node.id === selectedNodeId;
          const open = unlockedIds.includes(node.id);
          const done = completedIds.includes(node.id);
          return (
            <Pressable
              key={node.id}
              onPress={() => {
                tapHaptic();
                selectNode(node.id);
              }}
              style={[
                styles.islandPill,
                {
                  backgroundColor: active
                    ? open
                      ? node.accentHex
                      : '#475569'
                    : p.card,
                  borderColor: active ? '#1E293B' : p.border,
                },
              ]}
            >
              {done ? (
                <CheckCircle2 size={14} color={active ? '#FFFFFF' : p.emerald} />
              ) : !open ? (
                <Lock size={13} color={active ? '#FFFFFF' : p.subtext} />
              ) : null}
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: active ? '#FFFFFF' : p.text,
                }}
              >
                {node.cefr} • {node.title}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Mastery Detail Card */}
      <View style={[styles.detailCard, { backgroundColor: p.card, borderColor: isLocked ? '#94A3B8' : activeNode.accentHex }]}>
        <View style={styles.detailTop}>
          <View style={[styles.levelBadge, { backgroundColor: isLocked ? '#64748B' : activeNode.accentHex }]}>
            {isLocked ? <Lock size={12} color="#FFFFFF" /> : <Unlock size={12} color="#FFFFFF" />}
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
              Level {activeNode.cefr} • +{activeNode.xpReward} XP
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                size={16}
                color={isCompleted || (!isLocked && mastery.overallRatio >= s * 0.33) ? '#F59E0B' : '#CBD5E1'}
                fill={isCompleted || (!isLocked && mastery.overallRatio >= s * 0.33) ? '#FBBF24' : 'transparent'}
              />
            ))}
          </View>
        </View>

        <Text style={[styles.detailTitle, { color: p.text }]}>{activeNode.title}</Text>
        <Text style={[styles.detailSub, { color: p.subtext }]}>{activeNode.subtitle}</Text>

        {isLocked ? (
          <View style={[styles.lockedBox, { backgroundColor: isNight ? '#451A03' : '#FFFBEB', borderColor: '#F59E0B' }]}>
            <Text style={{ fontSize: 12, fontWeight: '900', color: '#D97706' }}>
              PULAU TERKUNCI
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: p.text, marginTop: 4 }}>
              Selesaikan syarat di {prevNode?.cefr} • {prevNode?.title} dulu untuk membuka gembok pulau ini.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8, marginTop: 14 }}>
            <Pressable
              onPress={() => {
                tapHaptic();
                goToVocabLevel(activeNode.cefr);
              }}
              style={[styles.reqRow, { backgroundColor: isNight ? '#13112B' : '#F8FAFC' }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Layers size={16} color={vocabMet ? p.emerald : p.orange} />
                <Text style={{ fontSize: 13, fontWeight: '800', color: p.text }}>
                  Kuasai Kosakata {activeNode.cefr}
                </Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '900', color: vocabMet ? p.emerald : p.orange }}>
                {mastery.vocabDone}/{mastery.vocabNeeded}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                tapHaptic();
                goToLearnTab('grammar', activeNode.requirements.moduleId);
              }}
              style={[styles.reqRow, { backgroundColor: isNight ? '#13112B' : '#F8FAFC' }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <BookOpen size={16} color={drillMet ? p.emerald : p.primary} />
                <Text style={{ fontSize: 13, fontWeight: '800', color: p.text }}>
                  Lulus Uji Grammar {activeNode.cefr} (Min {mastery.minDrillScore}%)
                </Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '900', color: drillMet ? p.emerald : p.primary }}>
                {mastery.bestScore}%
              </Text>
            </Pressable>
          </View>
        )}

        <Pressable
          onPress={handlePrimaryAction}
          style={({ pressed }) => [
            styles.primaryBtn,
            {
              backgroundColor: isLocked ? '#FBBF24' : activeNode.accentHex,
              borderColor: isLocked ? '#D97706' : '#1E293B',
              transform: [{ scale: pressed ? 0.97 : 1 }],
            },
          ]}
        >
          <Text style={{ color: isLocked ? '#2B2533' : '#FFFFFF', fontSize: 14, fontWeight: '900' }}>
            {isLocked
              ? `Kembali ke ${prevNode?.cefr || 'A1'}`
              : !vocabMet
                ? `Buka Vocab ${activeNode.cefr}`
                : !drillMet
                  ? `Uji Grammar ${activeNode.cefr}`
                  : `Latihan Stage ${activeNode.cefr}`}
          </Text>
          <ArrowRight size={16} color={isLocked ? '#2B2533' : '#FFFFFF'} />
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 116, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 15,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: '900' },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 2 },
  mapBox: {
    height: 310,
    borderRadius: 28,
    borderWidth: 2,
    borderBottomWidth: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  biomePill: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
  },
  dot: { width: 9, height: 9, borderRadius: 99 },
  resetBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapFooter: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintPill: {
    backgroundColor: 'rgba(15,15,35,0.72)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
  },
  hintText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  islandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 42,
    borderRadius: 16,
    borderWidth: 2,
  },
  detailCard: {
    borderRadius: 26,
    borderWidth: 2,
    borderBottomWidth: 5,
    padding: 18,
  },
  detailTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  detailTitle: { fontSize: 22, fontWeight: '900', marginTop: 10 },
  detailSub: { fontSize: 13, fontWeight: '600', marginTop: 4, lineHeight: 19 },
  lockedBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  reqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 14,
  },
  primaryBtn: {
    marginTop: 16,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
