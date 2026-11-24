
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Palette,
  RotateCcw,
  Smile,
} from 'lucide-react';
import { JOURNEY_NODES, type JourneyNode } from '../../data/journeyNodes';
import { COMPANION_THEMES, OUTFIT_THEMES } from '../../data/avatarThemes';
import type { AvatarConfig, ThemeMode } from '../../store/useArenStore';
import { triggerLightHaptic } from '../../services/nativeSystem';
import { playSfx } from '../../services/soundFx';
import { springBouncy, springSnappy } from '../../styles/motionTokens';

interface JourneyMap3DProps {
  selectedNodeId: number;
  completedIds: number[];
  unlockedIds: number[];
  avatarConfig: AvatarConfig;
  themeMode: ThemeMode;
  soundEnabled: boolean;
  onSelectNode: (nodeId: number) => void;
  onOpenCustomizer: () => void;
}

const AREN_LINES = [
  'Kuasai kosakata & kuis A1 dulu yuk!',
  'Nice! Tap pulau terbuka buat lompat!',
  'Ganti gaya aku lewat tombol Style!',
  'Buka gembok pulau berikutnya dengan 80%!',
];

export function JourneyMap3D({
  selectedNodeId,
  completedIds,
  unlockedIds,
  avatarConfig,
  themeMode,
  soundEnabled,
  onSelectNode,
  onOpenCustomizer,
}: JourneyMap3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const triggerEmoteRef = useRef<(() => void) | null>(null);
  const applyAvatarRef = useRef<((cfg: AvatarConfig) => void) | null>(null);
  const applyThemeRef = useRef<((mode: ThemeMode) => void) | null>(null);
  const applyLocksRef = useRef<((unlocked: number[]) => void) | null>(null);

  const [speechBubble, setSpeechBubble] = useState<string | null>(
    'Kuasai A1 dulu untuk buka gembok pulau A2!'
  );
  const bubbleTimerRef = useRef<number | null>(null);

  const initialArenNodeId = unlockedIds.includes(selectedNodeId)
    ? selectedNodeId
    : 1;

  const unlockedRef = useRef(unlockedIds);
  const completedRef = useRef(completedIds);
  const onSelectRef = useRef(onSelectNode);
  const soundRef = useRef(soundEnabled);
  const avatarInitRef = useRef(avatarConfig);
  const themeInitRef = useRef(themeMode);
  const arenNodeIdRef = useRef(initialArenNodeId);
  const selectedRef = useRef(selectedNodeId);

  const travelRef = useRef({
    fromId: initialArenNodeId,
    toId: initialArenNodeId,
    progress: 1,
    celebrate: 0,
    focusCam: false,
  });

  const lockShakeRef = useRef<{ nodeId: number; time: number }>({
    nodeId: -1,
    time: 0,
  });
  const emoteStateRef = useRef({
    kind: 'none' as 'none' | 'wave' | 'spin' | 'cheer',
    time: 0,
  });

  const showBubble = useCallback((msg: string) => {
    setSpeechBubble(msg);
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => setSpeechBubble(null), 3200);
  }, []);

  // Sinkronisasi seluruh ref hanya di dalam useEffect (aman dari react-hooks/refs)
  useEffect(() => {
    unlockedRef.current = unlockedIds;
    completedRef.current = completedIds;
    onSelectRef.current = onSelectNode;
    soundRef.current = soundEnabled;
    avatarInitRef.current = avatarConfig;
    themeInitRef.current = themeMode;
  }, [unlockedIds, completedIds, onSelectNode, soundEnabled, avatarConfig, themeMode]);

  useEffect(() => {
    if (selectedRef.current === selectedNodeId) return;
    selectedRef.current = selectedNodeId;
    if (unlockedIds.includes(selectedNodeId)) {
      travelRef.current = {
        fromId: arenNodeIdRef.current,
        toId: selectedNodeId,
        progress: 0,
        celebrate: 0,
        focusCam: true,
      };
      arenNodeIdRef.current = selectedNodeId;
    } else {
      lockShakeRef.current = { nodeId: selectedNodeId, time: 1 };
    }
  }, [selectedNodeId, unlockedIds]);

  useEffect(() => {
    applyAvatarRef.current?.(avatarConfig);
  }, [avatarConfig]);

  useEffect(() => {
    applyThemeRef.current?.(themeMode);
  }, [themeMode]);

  useEffect(() => {
    applyLocksRef.current?.(unlockedIds);
  }, [unlockedIds]);

  useEffect(() => {
    const t = window.setTimeout(() => setSpeechBubble(null), 3400);
    return () => {
      window.clearTimeout(t);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 320;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    const defaultCamPos = new THREE.Vector3(0.6, 6.1, 8.6);
    const defaultTarget = new THREE.Vector3(0, 0.55, -0.2);
    camera.position.copy(defaultCamPos);
    camera.lookAt(defaultTarget);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D English learning map with locked islands and character Aren.'
    );
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.copy(defaultTarget);
    controls.minDistance = 4.6;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.minPolarAngle = Math.PI / 6;

    const onControlStart = () => {
      travelRef.current.focusCam = false;
    };
    controls.addEventListener('start', onControlStart);

    resetCamRef.current = () => {
      travelRef.current.focusCam = false;
      camera.position.copy(defaultCamPos);
      controls.target.copy(defaultTarget);
      controls.update();
    };

    const hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x38bdf8, 0.95);
    scene.add(hemiLight);
    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    sunLight.position.set(6, 12, 7);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.radius = 2;
    scene.add(sunLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.35);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const oceanGeo = trackGeo(new THREE.CircleGeometry(15, 40));
    const oceanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.32,
        metalness: 0.12,
        transparent: true,
        opacity: 0.9,
      })
    );
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.62;
    ocean.receiveShadow = true;
    scene.add(ocean);

    const cloudGroup = new THREE.Group();
    const cloudGeo = trackGeo(new THREE.SphereGeometry(0.45, 10, 10));
    const cloudMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    const cloudCoords: [number, number, number][] = [
      [-5.2, 3.6, -2.5],
      [4.8, 3.9, -3.8],
      [-3.4, 4.1, -6.2],
      [3.9, 3.4, 1.4],
    ];
    for (const [cx, cy, cz] of cloudCoords) {
      const puff = new THREE.Group();
      puff.position.set(cx, cy, cz);
      const p1 = new THREE.Mesh(cloudGeo, cloudMat);
      const p2 = new THREE.Mesh(cloudGeo, cloudMat);
      p2.position.set(0.42, -0.08, 0.05);
      p2.scale.setScalar(0.75);
      const p3 = new THREE.Mesh(cloudGeo, cloudMat);
      p3.position.set(-0.4, -0.1, -0.05);
      p3.scale.setScalar(0.7);
      puff.add(p1, p2, p3);
      cloudGroup.add(puff);
    }
    scene.add(cloudGroup);

    const nodeVectors = JOURNEY_NODES.map(
      (n) => new THREE.Vector3(n.position[0], n.position[1], n.position[2])
    );
    const pathCurve = new THREE.CatmullRomCurve3(nodeVectors);
    const stoneGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 12));
    const stoneMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.1,
        roughness: 0.4,
      })
    );
    for (let i = 1; i < 26; i++) {
      const pt = pathCurve.getPointAt(i / 26);
      if (nodeVectors.some((v) => v.distanceTo(pt) < 1.15)) continue;
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.position.set(pt.x, pt.y - 0.15, pt.z);
      stone.receiveShadow = true;
      scene.add(stone);
    }

    const baseRockGeo = trackGeo(new THREE.CylinderGeometry(0.95, 0.54, 0.56, 18));
    const topDeckGeo = trackGeo(new THREE.CylinderGeometry(1.1, 0.98, 0.24, 18));
    const ringGeo = trackGeo(new THREE.TorusGeometry(1.22, 0.075, 10, 32));
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 0.35, 8));
    const foliageGeo = trackGeo(new THREE.ConeGeometry(0.27, 0.54, 8));
    const tentGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.42, 4));
    const towerGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.72, 10));
    const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
    const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.2, 0));

    const lockBodyGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.42, 0.22));
    const lockShackleGeo = trackGeo(new THREE.TorusGeometry(0.16, 0.048, 8, 20, Math.PI));
    const lockKeyholeGeo = trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10));
    const lockDomeGeo = trackGeo(new THREE.SphereGeometry(1.05, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2));

    const lockGoldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.28,
        metalness: 0.55,
        roughness: 0.25,
      })
    );
    const lockSteelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.7,
        roughness: 0.25,
      })
    );
    const lockHoleMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1e293b }));
    const lockDomeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.28,
        roughness: 0.2,
      })
    );

    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }));
    const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.5 }));
    const tentMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4 }));
    const fireMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf97316, emissiveIntensity: 0.85 })
    );
    const whiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
    const beaconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    const crystalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0x9333ea, emissiveIntensity: 0.5, roughness: 0.2 })
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        metalness: 0.5,
        roughness: 0.22,
      })
    );

    const interactiveTargets: THREE.Object3D[] = [];
    const ringMeshes = new Map<number, THREE.Mesh>();
    const topMaterials = new Map<number, THREE.MeshStandardMaterial>();
    const lockGroups = new Map<number, THREE.Group>();
    const lockDomes = new Map<number, THREE.Mesh>();
    const floatingGems: THREE.Mesh[] = [];

    const addLandmark = (group: THREE.Group, node: JourneyNode) => {
      if (node.landmark === 'meadow') {
        const t1 = new THREE.Mesh(trunkGeo, trunkMat);
        t1.position.set(-0.58, 0.28, -0.32);
        const f1 = new THREE.Mesh(foliageGeo, leafMat);
        f1.position.set(-0.58, 0.62, -0.32);
        f1.castShadow = true;
        const t2 = new THREE.Mesh(trunkGeo, trunkMat);
        t2.position.set(0.58, 0.24, -0.4);
        t2.scale.setScalar(0.8);
        const f2 = new THREE.Mesh(foliageGeo, leafMat);
        f2.position.set(0.58, 0.52, -0.4);
        f2.scale.setScalar(0.8);
        group.add(t1, f1, t2, f2);
      } else if (node.landmark === 'camp') {
        const tent = new THREE.Mesh(tentGeo, tentMat);
        tent.position.set(0.52, 0.33, -0.35);
        tent.rotation.y = Math.PI / 4;
        const fire = new THREE.Mesh(gemGeo, fireMat);
        fire.position.set(-0.52, 0.24, 0.3);
        fire.scale.setScalar(0.65);
        group.add(tent, fire);
      } else if (node.landmark === 'harbor') {
        const lh = new THREE.Mesh(towerGeo, whiteMat);
        lh.position.set(-0.58, 0.48, -0.35);
        const top = new THREE.Mesh(gemGeo, beaconMat);
        top.position.set(-0.58, 0.92, -0.35);
        top.scale.setScalar(0.7);
        group.add(lh, top);
      } else if (node.landmark === 'peak') {
        const c1 = new THREE.Mesh(crystalGeo, crystalMat);
        c1.position.set(0.56, 0.35, -0.35);
        c1.scale.set(0.7, 1.5, 0.7);
        const c2 = new THREE.Mesh(crystalGeo, crystalMat);
        c2.position.set(-0.56, 0.28, -0.35);
        c2.scale.set(0.55, 1.1, 0.55);
        group.add(c1, c2);
      } else {
        const leftTower = new THREE.Mesh(towerGeo, whiteMat);
        leftTower.position.set(-0.52, 0.45, -0.45);
        const rightTower = new THREE.Mesh(towerGeo, whiteMat);
        rightTower.position.set(0.52, 0.45, -0.45);
        const crownGem = new THREE.Mesh(gemGeo, goldMat);
        crownGem.position.set(0, 1.08, -0.45);
        floatingGems.push(crownGem);
        group.add(leftTower, rightTower, crownGem);
      }
    };

    for (const node of JOURNEY_NODES) {
      const group = new THREE.Group();
      group.position.set(node.position[0], node.position[1], node.position[2]);

      const baseMat = trackMat(
        new THREE.MeshStandardMaterial({ color: node.biome.islandBaseHex, roughness: 0.75 })
      );
      const topMat = trackMat(
        new THREE.MeshStandardMaterial({ color: node.biome.islandTopHex, roughness: 0.42 })
      );
      topMaterials.set(node.id, topMat);

      const baseMesh = new THREE.Mesh(baseRockGeo, baseMat);
      baseMesh.position.y = -0.26;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      baseMesh.userData = { nodeId: node.id };

      const topMesh = new THREE.Mesh(topDeckGeo, topMat);
      topMesh.position.y = 0.08;
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      topMesh.userData = { nodeId: node.id };

      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({ color: node.biome.ringHex, transparent: true, opacity: 0.45 })
      );
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2;
      ringMesh.position.y = 0.21;

      const lockGroup = new THREE.Group();
      lockGroup.position.set(0, 0.92, 0);
      const lockBody = new THREE.Mesh(lockBodyGeo, lockGoldMat);
      lockBody.castShadow = true;
      lockBody.userData = { nodeId: node.id };
      const lockShackle = new THREE.Mesh(lockShackleGeo, lockSteelMat);
      lockShackle.position.y = 0.2;
      lockShackle.userData = { nodeId: node.id };
      const lockHole = new THREE.Mesh(lockKeyholeGeo, lockHoleMat);
      lockHole.rotation.x = Math.PI / 2;
      lockHole.position.y = -0.02;
      lockGroup.add(lockBody, lockShackle, lockHole);
      lockGroups.set(node.id, lockGroup);

      const sealDome = new THREE.Mesh(lockDomeGeo, lockDomeMat);
      sealDome.position.y = 0.16;
      sealDome.userData = { nodeId: node.id };
      lockDomes.set(node.id, sealDome);

      group.add(baseMesh, topMesh, ringMesh, lockGroup, sealDome);
      addLandmark(group, node);

      ringMeshes.set(node.id, ringMesh);
      interactiveTargets.push(topMesh, baseMesh, lockBody, sealDome);
      scene.add(group);
    }

    const applyLocks = (unlocked: number[]) => {
      for (const node of JOURNEY_NODES) {
        const isOpen = unlocked.includes(node.id);
        const lg = lockGroups.get(node.id);
        const dome = lockDomes.get(node.id);
        const topM = topMaterials.get(node.id);
        const ring = ringMeshes.get(node.id);
        if (lg) lg.visible = !isOpen;
        if (dome) dome.visible = !isOpen;
        if (topM) {
          topM.color.setHex(isOpen ? node.biome.islandTopHex : 0x64748b);
          topM.needsUpdate = true;
        }
        if (ring) {
          (ring.material as THREE.MeshBasicMaterial).color.setHex(
            isOpen ? node.biome.ringHex : 0x94a3b8
          );
        }
      }
    };
    applyLocks(unlockedRef.current);
    applyLocksRef.current = applyLocks;

    const arenRoot = new THREE.Group();
    const startNode =
      JOURNEY_NODES.find((n) => n.id === arenNodeIdRef.current) || JOURNEY_NODES[0];
    arenRoot.position.set(startNode.position[0], startNode.position[1] + 0.2, startNode.position[2]);

    const jacketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.35 }));
    const sleeveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.4 }));
    const scarfMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
    const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }));
    const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.5 }));
    const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x271d1a, roughness: 0.65 }));
    const eyeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1e1b4b }));
    const eyeHighlightMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const blushMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfb7185 }));
    const packMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.4 }));
    const capMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
    const wizardMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.35 }));
    const visorMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.15 })
    );

    const legGeo = trackGeo(new THREE.CapsuleGeometry(0.085, 0.18, 6, 12));
    const shoeGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.1, 0.24));
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.12, 0.34, 0);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.y = -0.14;
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.position.set(0, -0.29, 0.04);
    leftLegPivot.add(leftLeg, leftShoe);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.12, 0.34, 0);
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.y = -0.14;
    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.position.set(0, -0.29, 0.04);
    rightLegPivot.add(rightLeg, rightShoe);

    const upperBody = new THREE.Group();
    upperBody.position.y = 0.58;
    const torso = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 0.24, 8, 16)), jacketMat);
    torso.castShadow = true;
    const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.058, 8, 20)), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.22;
    const backpack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.32, 0.18)), packMat);
    backpack.position.set(0, 0.02, -0.23);

    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.072, 0.2, 6, 10));
    const handGeo = trackGeo(new THREE.SphereGeometry(0.072, 10, 10));
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.29, 0.15, 0);
    const leftArm = new THREE.Mesh(armGeo, sleeveMat);
    leftArm.position.y = -0.13;
    const leftHand = new THREE.Mesh(handGeo, skinMat);
    leftHand.position.y = -0.27;
    leftArmPivot.add(leftArm, leftHand);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.29, 0.15, 0);
    const rightArm = new THREE.Mesh(armGeo, sleeveMat);
    rightArm.position.y = -0.13;
    const rightHand = new THREE.Mesh(handGeo, skinMat);
    rightHand.position.y = -0.27;
    rightArmPivot.add(rightArm, rightHand);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.48;
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 22, 22)), skinMat);
    const hair = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.295, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      hairMat
    );
    hair.rotation.x = -0.25;
    hair.position.y = 0.02;

    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.044, 10, 10));
    const glintGeo = trackGeo(new THREE.SphereGeometry(0.016, 6, 6));
    const leftEyeGroup = new THREE.Group();
    leftEyeGroup.position.set(-0.095, 0.01, 0.245);
    const leftGlint = new THREE.Mesh(glintGeo, eyeHighlightMat);
    leftGlint.position.set(0.015, 0.018, 0.036);
    leftEyeGroup.add(new THREE.Mesh(eyeGeo, eyeMat), leftGlint);

    const rightEyeGroup = new THREE.Group();
    rightEyeGroup.position.set(0.095, 0.01, 0.245);
    const rightGlint = new THREE.Mesh(glintGeo, eyeHighlightMat);
    rightGlint.position.set(0.015, 0.018, 0.036);
    rightEyeGroup.add(new THREE.Mesh(eyeGeo, eyeMat), rightGlint);

    const cheekGeo = trackGeo(new THREE.SphereGeometry(0.036, 8, 8));
    const leftCheek = new THREE.Mesh(cheekGeo, blushMat);
    leftCheek.position.set(-0.165, -0.055, 0.21);
    const rightCheek = new THREE.Mesh(cheekGeo, blushMat);
    rightCheek.position.set(0.165, -0.055, 0.21);

    const capGroup = new THREE.Group();
    const capDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.3, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
      capMat
    );
    capDome.position.y = 0.06;
    const capBrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.045, 0.24)), capMat);
    capBrim.position.set(0, 0.08, 0.22);
    capBrim.rotation.x = 0.14;
    capGroup.add(capDome, capBrim);

    const wizardGroup = new THREE.Group();
    const wizBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.4, 0.04, 18)), wizardMat);
    wizBrim.position.y = 0.18;
    const wizCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.52, 16)), wizardMat);
    wizCone.position.set(0, 0.42, -0.04);
    wizCone.rotation.x = -0.15;
    const wizBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.035, 8, 20)), goldMat);
    wizBand.rotation.x = Math.PI / 2;
    wizBand.position.y = 0.22;
    wizardGroup.add(wizBrim, wizCone, wizBand);

    const crownGroup = new THREE.Group();
    const crownBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.16, 0.14, 6)), goldMat);
    crownBase.position.y = 0.28;
    const crownGem = new THREE.Mesh(gemGeo, tentMat);
    crownGem.scale.setScalar(0.32);
    crownGem.position.set(0, 0.31, 0.16);
    crownGroup.add(crownBase, crownGem);

    const visorGroup = new THREE.Group();
    const visorBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.12, 0.14)), visorMat);
    visorBar.position.set(0, 0.02, 0.24);
    visorGroup.add(visorBar);

    headGroup.add(
      head,
      hair,
      leftEyeGroup,
      rightEyeGroup,
      leftCheek,
      rightCheek,
      capGroup,
      wizardGroup,
      crownGroup,
      visorGroup
    );
    upperBody.add(torso, scarf, backpack, leftArmPivot, rightArmPivot, headGroup);
    arenRoot.add(leftLegPivot, rightLegPivot, upperBody);
    arenRoot.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) child.userData = { isAren: true };
    });
    scene.add(arenRoot);
    interactiveTargets.push(arenRoot);

    const companionGroup = new THREE.Group();
    const compCoreMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.2 })
    );
    const compCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 1)), compCoreMat);
    const compHaloMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 }));
    const compHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.024, 8, 24)), compHaloMat);
    compHalo.rotation.x = Math.PI / 2.6;
    companionGroup.add(compCore, compHalo);
    scene.add(companionGroup);

    const applyAvatar = (cfg: AvatarConfig) => {
      const outfit = OUTFIT_THEMES[cfg.outfit] || OUTFIT_THEMES.violet;
      const companion = COMPANION_THEMES[cfg.companion] || COMPANION_THEMES.firefly;
      jacketMat.color.setHex(outfit.jacketHex);
      sleeveMat.color.setHex(outfit.sleeveHex);
      scarfMat.color.setHex(outfit.scarfHex);
      capGroup.visible = cfg.headgear === 'cap';
      wizardGroup.visible = cfg.headgear === 'wizard';
      crownGroup.visible = cfg.headgear === 'crown';
      visorGroup.visible = cfg.headgear === 'visor';
      compCoreMat.color.setHex(companion.coreHex);
      compCoreMat.emissive.setHex(companion.emissiveHex);
      compHaloMat.color.setHex(companion.haloHex);
    };
    applyAvatar(avatarInitRef.current);
    applyAvatarRef.current = applyAvatar;

    const burstMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0 }));
    const burstRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.055, 8, 28)), burstMat);
    burstRing.rotation.x = Math.PI / 2;
    scene.add(burstRing);

    const pGeo = trackGeo(new THREE.BufferGeometry());
    const pPos = new Float32Array(110 * 3);
    for (let i = 0; i < 110; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 14;
      pPos[i * 3 + 1] = Math.random() * 5 + 0.7;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = trackMat(new THREE.PointsMaterial({ color: 0xfef08a, size: 0.12, transparent: true, opacity: 0.85 }));
    const sparkles = new THREE.Points(pGeo, pMat);
    scene.add(sparkles);

    const applyTheme = (mode: ThemeMode) => {
      if (mode === 'night') {
        hemiLight.color.setHex(0x6366f1);
        hemiLight.groundColor.setHex(0x0f172a);
        hemiLight.intensity = 0.75;
        sunLight.color.setHex(0xa5b4fc);
        sunLight.intensity = 1.05;
        rimLight.color.setHex(0xf43f5e);
        rimLight.intensity = 0.85;
        oceanMat.color.setHex(0x1e1b4b);
        stoneMat.emissiveIntensity = 0.55;
        cloudMat.color.setHex(0x4338ca);
        cloudMat.opacity = 0.4;
        pMat.color.setHex(0x38bdf8);
      } else {
        hemiLight.color.setHex(0xfff7ed);
        hemiLight.groundColor.setHex(0x38bdf8);
        hemiLight.intensity = 0.95;
        sunLight.color.setHex(0xfffbeb);
        sunLight.intensity = 1.45;
        rimLight.color.setHex(0x38bdf8);
        rimLight.intensity = 0.35;
        oceanMat.color.setHex(0x38bdf8);
        stoneMat.emissiveIntensity = 0.1;
        cloudMat.color.setHex(0xffffff);
        cloudMat.opacity = 0.85;
        pMat.color.setHex(0xfef08a);
      }
    };
    applyTheme(themeInitRef.current);
    applyThemeRef.current = applyTheme;

    let emoteIdx = 0;
    const fireEmote = () => {
      const kinds = ['wave', 'spin', 'cheer'] as const;
      emoteStateRef.current = { kind: kinds[emoteIdx % kinds.length], time: 1.0 };
      showBubble(AREN_LINES[emoteIdx % AREN_LINES.length]);
      emoteIdx += 1;
      void triggerLightHaptic();
      playSfx('emote', soundRef.current);
      burstRing.position.set(arenRoot.position.x, arenRoot.position.y + 0.05, arenRoot.position.z);
    };
    triggerEmoteRef.current = fireEmote;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);
    let pointerActive = false;
    let downX = 0;
    let downY = 0;

    const setPointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      pointerActive = true;
      setPointerNDC(e.clientX, e.clientY);
    };
    const onPointerLeave = () => {
      pointerActive = false;
      renderer.domElement.style.cursor = 'grab';
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      setPointerNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveTargets, true);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData as { isAren?: boolean; nodeId?: number };
        if (hitData.isAren) {
          fireEmote();
          return;
        }
        if (typeof hitData.nodeId === 'number') {
          void triggerLightHaptic();
          const target = JOURNEY_NODES.find((n) => n.id === hitData.nodeId);
          if (target && !unlockedRef.current.includes(target.id)) {
            lockShakeRef.current = { nodeId: target.id, time: 1 };
            const prev = JOURNEY_NODES.find((n) => n.id === target.id - 1);
            showBubble(
              'Pulau ' + target.cefr + ' terkunci! Kuasai ' + (prev?.cefr || 'A1') + ' dulu.'
            );
          }
          onSelectRef.current(hitData.nodeId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const { width: w, height: h } = entries[0].contentRect;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const timer = new THREE.Timer();
    timer.connect(document);
    const desiredTarget = new THREE.Vector3();
    const getCurveT = (id: number) =>
      Math.max(0, JOURNEY_NODES.findIndex((n) => n.id === id)) / Math.max(1, JOURNEY_NODES.length - 1);

    const animate = (timestamp: number) => {
      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), 0.05);
      const elapsed = timer.getElapsed();

      const eyeScaleY = elapsed % 3.4 > 3.24 ? 0.14 : 1;
      leftEyeGroup.scale.y = eyeScaleY;
      rightEyeGroup.scale.y = eyeScaleY;

      const tr = travelRef.current;
      const toNode = JOURNEY_NODES.find((n) => n.id === tr.toId) || JOURNEY_NODES[0];

      if (tr.focusCam) {
        desiredTarget.set(toNode.position[0] * 0.45, toNode.position[1] + 0.55, toNode.position[2] * 0.45);
        controls.target.lerp(desiredTarget, Math.min(1, dt * 3.5));
      }

      if (tr.progress < 1) {
        tr.progress = Math.min(1, tr.progress + dt * 1.35);
        const startT = getCurveT(tr.fromId);
        const endT = getCurveT(tr.toId);
        const currentT = THREE.MathUtils.lerp(startT, endT, tr.progress);
        const pos = pathCurve.getPointAt(currentT);
        const lookPt = pathCurve.getPointAt(THREE.MathUtils.clamp(currentT + (endT >= startT ? 0.02 : -0.02), 0, 1));
        const hopArc = Math.abs(Math.sin(tr.progress * Math.PI * 3)) * 0.6;
        const stride = Math.sin(elapsed * 16) * 0.85;

        arenRoot.position.set(pos.x, pos.y + 0.2 + hopArc, pos.z);
        arenRoot.lookAt(lookPt.x, arenRoot.position.y, lookPt.z);
        leftLegPivot.rotation.x = stride;
        rightLegPivot.rotation.x = -stride;
        leftArmPivot.rotation.x = -stride * 0.9;
        rightArmPivot.rotation.x = stride * 0.9;

        if (tr.progress >= 1) {
          tr.celebrate = 1;
          burstRing.position.set(toNode.position[0], toNode.position[1] + 0.24, toNode.position[2]);
        }
      } else {
        const em = emoteStateRef.current;
        let extraY = 0;
        let spinY = Math.sin(elapsed * 1.2) * 0.24;

        leftLegPivot.rotation.x = THREE.MathUtils.lerp(leftLegPivot.rotation.x, 0, dt * 10);
        rightLegPivot.rotation.x = THREE.MathUtils.lerp(rightLegPivot.rotation.x, 0, dt * 10);
        leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftArmPivot.rotation.x, 0, dt * 10);
        rightArmPivot.rotation.x = THREE.MathUtils.lerp(rightArmPivot.rotation.x, 0, dt * 10);
        leftArmPivot.rotation.z = THREE.MathUtils.lerp(leftArmPivot.rotation.z, 0.12, dt * 10);
        rightArmPivot.rotation.z = THREE.MathUtils.lerp(rightArmPivot.rotation.z, -0.12, dt * 10);

        if (em.time > 0) {
          em.time = Math.max(0, em.time - dt * 1.25);
          const p = 1 - em.time;
          if (em.kind === 'wave') {
            rightArmPivot.rotation.z = -2.45 + Math.sin(p * Math.PI * 6) * 0.35;
          } else if (em.kind === 'spin') {
            spinY = p * Math.PI * 2;
            extraY = Math.sin(p * Math.PI) * 0.65;
          } else {
            extraY = Math.abs(Math.sin(p * Math.PI * 2)) * 0.45;
            leftArmPivot.rotation.z = 2.6;
            rightArmPivot.rotation.z = -2.6;
          }
          burstRing.scale.set(1 + p * 1.5, 1 + p * 1.5, 1);
          burstMat.opacity = em.time * 0.85;
        } else if (tr.celebrate > 0) {
          tr.celebrate = Math.max(0, tr.celebrate - dt * 2.0);
          extraY = Math.sin(tr.celebrate * Math.PI) * 0.48;
          burstRing.scale.set(1 + (1 - tr.celebrate) * 1.8, 1 + (1 - tr.celebrate) * 1.8, 1);
          burstMat.opacity = tr.celebrate * 0.9;
        } else {
          burstMat.opacity = 0;
        }

        arenRoot.position.set(toNode.position[0], toNode.position[1] + 0.2 + extraY, toNode.position[2]);
        upperBody.position.y = 0.58 + Math.sin(elapsed * 3.1) * 0.035;
        arenRoot.rotation.y = spinY;
      }

      const ls = lockShakeRef.current;
      if (ls.time > 0) ls.time = Math.max(0, ls.time - dt * 2.5);
      lockGroups.forEach((lg, id) => {
        if (!lg.visible) return;
        lg.position.y = 0.95 + Math.sin(elapsed * 2.8 + id) * 0.09;
        const shaking = ls.nodeId === id && ls.time > 0;
        lg.rotation.z = shaking ? Math.sin(ls.time * Math.PI * 8) * 0.35 : 0;
        lg.rotation.y = elapsed * 0.7 + id;
      });

      const orbitAngle = elapsed * 2.1;
      companionGroup.position.set(
        arenRoot.position.x + Math.cos(orbitAngle) * 0.72,
        arenRoot.position.y + 1.28 + Math.sin(elapsed * 3.8) * 0.14,
        arenRoot.position.z + Math.sin(orbitAngle) * 0.72
      );
      compCore.rotation.y += dt * 2.4;
      compHalo.rotation.z += dt * 1.9;

      ringMeshes.forEach((ring, id) => {
        const isSelected = id === selectedRef.current;
        const isDone = completedRef.current.includes(id);
        const s = isSelected ? 1.08 + Math.sin(elapsed * 4.5) * 0.06 : 0.98;
        ring.scale.set(s, s, 1);
        (ring.material as THREE.MeshBasicMaterial).opacity = isSelected ? 0.95 : isDone ? 0.6 : 0.28;
      });

      floatingGems.forEach((gem) => {
        gem.rotation.y += dt * 1.7;
      });
      cloudGroup.children.forEach((c, idx) => {
        c.position.x += Math.sin(elapsed * 0.35 + idx) * dt * 0.18;
      });
      ocean.position.y = -0.62 + Math.sin(elapsed * 1.5) * 0.03;
      sparkles.rotation.y += dt * 0.07;

      if (pointerActive) {
        raycaster.setFromCamera(pointer, camera);
        const hoverHits = raycaster.intersectObjects(interactiveTargets, true);
        renderer.domElement.style.cursor = hoverHits.length > 0 ? 'pointer' : 'grab';
      }

      controls.update();
      renderer.render(scene, camera);
    };

    renderer.setAnimationLoop(animate);
    const onVisibility = () => renderer.setAnimationLoop(document.hidden ? null : animate);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      resizeObserver.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [showBubble]);

  const currentIdx = JOURNEY_NODES.findIndex((n) => n.id === selectedNodeId);
  const activeNode = JOURNEY_NODES[currentIdx] || JOURNEY_NODES[0];
  const isSelectedLocked = !unlockedIds.includes(activeNode.id);
  const activeOutfit = OUTFIT_THEMES[avatarConfig.outfit] || OUTFIT_THEMES.violet;
  const isNight = themeMode === 'night';

  const handleStep = (delta: number) => {
    const nextIdx = Math.max(0, Math.min(JOURNEY_NODES.length - 1, currentIdx + delta));
    if (nextIdx !== currentIdx) {
      void triggerLightHaptic();
      onSelectNode(JOURNEY_NODES[nextIdx].id);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={springBouncy}
      className={[
        'relative overflow-hidden rounded-4xl border-2 transition-colors duration-300',
        isNight
          ? 'border-violet-500/60 bg-linear-to-b from-[#17153B] via-[#1E1B4B] to-[#0F172A] shadow-[0_8px_0_rgba(124,58,237,0.3)]'
          : 'border-sky-300 bg-linear-to-b from-sky-300 via-cyan-100 to-amber-50 shadow-[0_8px_0_rgba(14,165,233,0.22)]',
      ].join(' ')}
    >
      <div ref={containerRef} className="h-[43dvh] min-h-80 w-full" />

      <div className="pointer-events-none absolute top-3 left-3">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeNode.id + String(isSelectedLocked)}
            initial={{ opacity: 0, y: -6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.92 }}
            transition={springSnappy}
            className={[
              'flex items-center gap-2 rounded-full border-2 px-3.5 py-1.5 text-xs font-extrabold shadow-sm backdrop-blur-md',
              isNight
                ? 'border-violet-400/40 bg-[#1B1936]/85 text-white'
                : 'border-white/85 bg-white/90 text-[#2B2533]',
            ].join(' ')}
          >
            {isSelectedLocked ? (
              <Lock className="h-3.5 w-3.5 text-amber-500" />
            ) : (
              <span className={['h-2.5 w-2.5 rounded-full', activeNode.biome.dotClass].join(' ')} />
            )}
            <span>
              {activeNode.biome.name}
              {isSelectedLocked ? ' (Terkunci)' : ''}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="absolute top-3 right-3 flex items-center gap-1.5">
        <motion.button
          type="button"
          whileHover={{ y: -1, scale: 1.03 }}
          whileTap={{ scale: 0.92 }}
          aria-label="Kustomisasi karakter Aren"
          onClick={() => {
            void triggerLightHaptic();
            onOpenCustomizer();
          }}
          className={[
            'btn-tactile flex h-11 items-center gap-1.5 rounded-2xl border-2 px-3 text-xs font-black shadow-sm transition-colors',
            activeOutfit.accentBtn,
          ].join(' ')}
        >
          <Palette className="h-4 w-4" />
          <span>Style</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          aria-label="Sapa Aren"
          onClick={() => triggerEmoteRef.current?.()}
          className="btn-tactile flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-amber-500 bg-amber-400 text-[#2B2533] shadow-sm"
        >
          <Smile className="h-5 w-5" />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          aria-label="Reset kamera 3D"
          onClick={() => {
            void triggerLightHaptic();
            resetCamRef.current?.();
          }}
          className={[
            'btn-tactile flex h-11 w-11 items-center justify-center rounded-2xl border-2 shadow-sm',
            isNight
              ? 'border-indigo-700 bg-[#1B1936]/95 text-cyan-300'
              : 'border-sky-200 border-b-sky-400 bg-white/95 text-sky-700',
          ].join(' ')}
        >
          <RotateCcw className="h-4 w-4" />
        </motion.button>
      </div>

      <div className="pointer-events-none absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          aria-label="Pulau sebelumnya"
          disabled={currentIdx <= 0}
          onClick={() => handleStep(-1)}
          className={[
            'btn-tactile pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 disabled:opacity-40',
            isNight
              ? 'border-indigo-700 bg-[#1B1936]/95 text-white'
              : 'border-white border-b-slate-300 bg-white/95 text-[#2B2533]',
          ].join(' ')}
        >
          <ChevronLeft className="h-5 w-5" />
        </motion.button>

        <div className="flex min-w-0 flex-1 justify-center">
          <AnimatePresence mode="wait">
            {speechBubble ? (
              <motion.div
                key={'bubble-' + speechBubble}
                initial={{ opacity: 0, y: 10, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.9 }}
                transition={springBouncy}
                className="max-w-full rounded-2xl border-2 border-amber-300 bg-white/95 px-3.5 py-2 text-center font-display text-xs font-black text-[#2B2533] shadow-lg backdrop-blur-md"
              >
                {speechBubble}
              </motion.div>
            ) : (
              <motion.span
                key="hint-pill"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="rounded-full bg-[#1B1936]/75 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-sm"
              >
                Tap Aren • Geser 3D • Tap Pulau
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          aria-label="Pulau berikutnya"
          disabled={currentIdx >= JOURNEY_NODES.length - 1}
          onClick={() => handleStep(1)}
          className={[
            'btn-tactile pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 disabled:opacity-40',
            isNight
              ? 'border-indigo-700 bg-[#1B1936]/95 text-white'
              : 'border-white border-b-slate-300 bg-white/95 text-[#2B2533]',
          ].join(' ')}
        >
          <ChevronRight className="h-5 w-5" />
        </motion.button>
      </div>
    </motion.div>
  );
}
