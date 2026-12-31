import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";
import { fireworksAudio } from "../utils/audio";

export interface FireworksSceneHandle {
  launchGrandFinale: (onExplode?: () => void) => void;
}

interface FireworksSceneProps {
  onFirstInteract?: () => void;
  onFlash?: () => void;
  isMidnightMode?: boolean;
}

interface Rocket {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  color: THREE.Color;
  palette: number[];
  isGrand: boolean;
  onExplode?: () => void;
}

interface Spark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  g: number;
  b: number;
  life: number;
  decay: number;
  size: number;
  gravity: number;
}

// Konfigurasi ketat agar stabil & ringan di Infinix Hot 50 4G (Mali-G57 MC2)
const LOCKED_DPR = 1;
const MAX_PARTICLES = 900;
const MAX_ROCKETS = 10;
const WATER_Y = -6.8;

const PALETTES: number[][] = [
  [0xfff6d6, 0xf5d07a, 0xe8a235], // Champagne Gold
  [0xfff0f5, 0xff9eb5, 0xff5f8f], // Rose Gold
  [0xe8f7ff, 0x7fd1ff, 0x4b93ff], // Sapphire Ice
  [0xe8fff5, 0x7ef0c2, 0x2ec492], // Emerald Mist
  [0xf5ecff, 0xc6a1ff, 0x9966ff], // Soft Amethyst
  [0xfff2db, 0xffbe5c, 0xff7a45]  // Warm Amber
];

const SPARK_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = color;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * (220.0 / max(-mvPosition.z, 1.0)), 1.5, 42.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SPARK_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;
    float core = smoothstep(0.5, 0.0, dist);
    float glow = pow(core, 2.2);
    vec3 finalColor = mix(vColor, vec3(1.0, 0.98, 0.92), pow(core, 4.0) * 0.65);
    gl_FragColor = vec4(finalColor, glow * vAlpha);
  }
`;

export const FireworksScene3D = forwardRef<FireworksSceneHandle, FireworksSceneProps>(
  function FireworksScene3D({ onFirstInteract, onFlash, isMidnightMode = false }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const midnightRef = useRef(isMidnightMode);
    const onFlashRef = useRef(onFlash);
    const onFirstInteractRef = useRef(onFirstInteract);
    const launchGrandRef = useRef<((onExplode?: () => void) => void) | null>(null);

    useEffect(() => {
      midnightRef.current = isMidnightMode;
    }, [isMidnightMode]);

    useEffect(() => {
      onFlashRef.current = onFlash;
    }, [onFlash]);

    useEffect(() => {
      onFirstInteractRef.current = onFirstInteract;
    }, [onFirstInteract]);

    useImperativeHandle(ref, () => ({
      launchGrandFinale(onExplode?: () => void) {
        if (launchGrandRef.current) {
          launchGrandRef.current(onExplode);
        }
      }
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x040712, 0.018);

      const camera = new THREE.PerspectiveCamera(
        56,
        window.innerWidth / Math.max(window.innerHeight, 1),
        0.5,
        140
      );
      camera.position.set(0, 1.2, 24);
      camera.lookAt(0, 1.8, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        powerPreference: "high-performance"
      });
      // KUNCI DPR = 1 sesuai spesifikasi HP Android
      renderer.setPixelRatio(LOCKED_DPR);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setClearColor(0x000000, 0);
      container.appendChild(renderer.domElement);

      // --- 1. Latar Bintang 3D ---
      const starCount = 140;
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        starPositions[i * 3] = (Math.random() - 0.5) * 90;
        starPositions[i * 3 + 1] = Math.random() * 36 - 4;
        starPositions[i * 3 + 2] = -18 - Math.random() * 40;
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
      const starMat = new THREE.PointsMaterial({
        color: 0xfff5d8,
        size: 0.34,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      });
      const starField = new THREE.Points(starGeo, starMat);
      scene.add(starField);

      // --- 2. Siluet Kota Minimalis & Lampu Jendela ---
      const skylineGroup = new THREE.Group();
      const buildingMat = new THREE.MeshBasicMaterial({ color: 0x060a18 });
      const windowPositions: number[] = [];

      for (let i = -14; i <= 14; i++) {
        const bw = 1.4 + Math.random() * 1.4;
        const bh = 1.6 + Math.random() * (Math.abs(i) < 6 ? 4.4 : 2.8);
        const bx = i * 1.95 + (Math.random() - 0.5) * 0.4;
        const bz = -14 - Math.random() * 3;
        const bGeo = new THREE.BoxGeometry(bw, bh, 1.2);
        const building = new THREE.Mesh(bGeo, buildingMat);
        building.position.set(bx, WATER_Y + bh * 0.5, bz);
        skylineGroup.add(building);

        const winCount = Math.floor(bh * 1.2);
        for (let w = 0; w < winCount; w++) {
          if (Math.random() > 0.45) {
            windowPositions.push(
              bx + (Math.random() - 0.5) * (bw * 0.65),
              WATER_Y + 0.5 + Math.random() * (bh - 0.9),
              bz + 0.64
            );
          }
        }
      }
      scene.add(skylineGroup);

      const winGeo = new THREE.BufferGeometry();
      winGeo.setAttribute("position", new THREE.Float32BufferAttribute(windowPositions, 3));
      const winMat = new THREE.PointsMaterial({
        color: 0xf5cf78,
        size: 0.22,
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      });
      const windowsPoints = new THREE.Points(winGeo, winMat);
      scene.add(windowsPoints);

      // --- 3. Garis Air / Cermin Malam Tipis ---
      const waterGeo = new THREE.PlaneGeometry(90, 28);
      const waterMat = new THREE.MeshBasicMaterial({
        color: 0x050918,
        transparent: true,
        opacity: 0.88
      });
      const waterPlane = new THREE.Mesh(waterGeo, waterMat);
      waterPlane.rotation.x = -Math.PI / 2;
      waterPlane.position.set(0, WATER_Y, -4);
      scene.add(waterPlane);

      // --- 4. Pool Partikel Kembang Api (Zero-GC Float32Array) ---
      const sparks: Spark[] = [];
      for (let i = 0; i < MAX_PARTICLES; i++) {
        sparks.push({
          active: false,
          x: 0,
          y: -100,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          r: 1,
          g: 1,
          b: 1,
          life: 0,
          decay: 0.015,
          size: 2,
          gravity: 0.018
        });
      }

      // Tambah kapasitas 1x untuk refleksi halus di air (ringan via shader yang sama)
      const TOTAL_VERTS = MAX_PARTICLES + MAX_ROCKETS + 120;
      const positions = new Float32Array(TOTAL_VERTS * 3);
      const colors = new Float32Array(TOTAL_VERTS * 3);
      const sizes = new Float32Array(TOTAL_VERTS);
      const alphas = new Float32Array(TOTAL_VERTS);

      const sparkGeo = new THREE.BufferGeometry();
      sparkGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      sparkGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      sparkGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      sparkGeo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));

      const sparkMat = new THREE.ShaderMaterial({
        vertexShader: SPARK_VERTEX_SHADER,
        fragmentShader: SPARK_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexColors: true
      });

      const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
      scene.add(sparkPoints);

      const rockets: Rocket[] = [];
      let sparkCursor = 0;
      const tmpColor = new THREE.Color();

      function allocateSpark(): Spark {
        const s = sparks[sparkCursor];
        sparkCursor = (sparkCursor + 1) % MAX_PARTICLES;
        return s;
      }

      function spawnExplosion(x: number, y: number, z: number, palette: number[], isGrand: boolean): void {
        const shape = isGrand ? 0 : Math.floor(Math.random() * 3);
        const count = isGrand ? 260 : 44 + Math.floor(Math.random() * 14);
        fireworksAudio.playBoom(isGrand);

        if (isGrand && onFlashRef.current) {
          onFlashRef.current();
        }

        for (let i = 0; i < count; i++) {
          const s = allocateSpark();
          const hex = palette[i % palette.length];
          tmpColor.setHex(hex);

          // Distribusi 3D bola yang simetris & megah untuk ledakan utama
          const u = Math.random();
          const v = Math.random();
          const theta = u * 2.0 * Math.PI;
          const phi = Math.acos(2.0 * v - 1.0);

          const layerSpeed = isGrand
            ? i % 3 === 0
              ? 0.28
              : i % 3 === 1
                ? 0.2
                : 0.13
            : 0.09 + Math.random() * 0.12;
          const speed = layerSpeed * (0.85 + Math.random() * 0.3);

          s.active = true;
          s.x = x;
          s.y = y;
          s.z = z;
          s.vx = Math.sin(phi) * Math.cos(theta) * speed;
          s.vy = Math.sin(phi) * Math.sin(theta) * speed;
          s.vz = Math.cos(phi) * speed * 0.65;
          if (shape > 0) {
            // 1 = cincin, 2 = hati
            const t = (i / count) * Math.PI * 2;
            s.vx = shape === 1 ? Math.cos(t) * 0.18 : Math.pow(Math.sin(t), 3) * 0.19;
            s.vy = shape === 1 ? Math.sin(t) * 0.18
              : (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.012;
            s.vz = 0;
          }
          s.r = tmpColor.r;
          s.g = tmpColor.g;
          s.b = tmpColor.b;
          s.life = 1.0;
          s.decay = isGrand ? 0.009 + Math.random() * 0.006 : 0.015 + Math.random() * 0.01;
          s.size = isGrand ? 3.2 + Math.random() * 1.4 : 2.1 + Math.random() * 1.1;
          s.gravity = isGrand ? 0.0038 : 0.0044;
        }
      }

      function launchRocket(
        startX: number,
        targetX: number,
        targetY: number,
        targetZ = 0,
        options?: { palette?: number[]; isGrand?: boolean; onExplode?: () => void }
      ): void {
        if (rockets.length >= MAX_ROCKETS && !options?.isGrand) return;
        const palette = options?.palette ?? PALETTES[Math.floor(Math.random() * PALETTES.length)];
        const isGrand = Boolean(options?.isGrand);
        const startY = WATER_Y - 1.5;
        const startZ = targetZ - 1;
        const dx = targetX - startX;
        const dy = targetY - startY;
        const dz = targetZ - startZ;
        const dist = Math.hypot(dx, dy, dz) || 1;
        const speed = isGrand ? 0.36 : 0.25 + Math.random() * 0.08;

        fireworksAudio.playLaunch(isGrand);

        rockets.push({
          x: startX,
          y: startY,
          z: startZ,
          vx: (dx / dist) * speed,
          vy: (dy / dist) * speed,
          vz: (dz / dist) * speed,
          targetY,
          color: new THREE.Color(palette[1]),
          palette,
          isGrand,
          onExplode: options?.onExplode
        });
      }

      launchGrandRef.current = (onExplode?: () => void) => {
        // Roket emas utama meluncur dari bawah ke tengah layar
        launchRocket(0, 0, 2.7, 1.5, {
          palette: PALETTES[0],
          isGrand: true,
          onExplode: () => {
            if (onExplode) onExplode();
            window.setTimeout(() => {
              spawnExplosion(-6.2, 4.2, -1.5, PALETTES[1], false);
              spawnExplosion(6.2, 4.0, -1.5, PALETTES[2], false);
            }, 260);
            window.setTimeout(() => {
              spawnExplosion(0, 6.2, -2.5, PALETTES[3], false);
            }, 560);
          }
        });

        // Hujan penutup: 8 roket beruntun
        for (let k = 0; k < 4; k++) {
          window.setTimeout(() => {
            const x = (Math.random() - 0.5) * 14;
            launchRocket(x * 0.6, x, 2 + Math.random() * 7, -2);
          }, 1100 + k * 240);
        }

        window.setTimeout(() => {
          launchRocket(-5.5, -5.0, 4.5, -2.0, { palette: PALETTES[2] });
          launchRocket(5.5, 5.0, 4.8, -2.0, { palette: PALETTES[4] });
        }, 160);
      };

      // Raycasting untuk ketuk layar
      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      const targetPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      const hitPoint = new THREE.Vector3();

      function handlePointerDown(e: PointerEvent): void {
        if (onFirstInteractRef.current) onFirstInteractRef.current();
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(targetPlane, hitPoint)) {
          const tx = THREE.MathUtils.clamp(hitPoint.x, -11, 11);
          const ty = THREE.MathUtils.clamp(hitPoint.y, -2.5, 9.5);
          launchRocket(tx * 0.7 + (Math.random() - 0.5) * 2, tx, ty, (Math.random() - 0.5) * 3);
        }
      }

      renderer.domElement.addEventListener("pointerdown", handlePointerDown);

      function handleResize(): void {
        const w = window.innerWidth;
        const h = Math.max(window.innerHeight, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(LOCKED_DPR);
        renderer.setSize(w, h);
      }

      window.addEventListener("resize", handleResize);

      let rafId = 0;
      let lastAuto = 0;
      let nextAutoDelay = 1200;

      function animate(now: number): void {
        rafId = window.requestAnimationFrame(animate);

        // Gerak kamera parallax halus biar terasa hidup 3D
        camera.position.x = Math.sin(now * 0.00018) * 1.1;
        camera.position.y = 1.2 + Math.cos(now * 0.00014) * 0.35;
        camera.lookAt(0, 1.8, 0);

        starField.rotation.y = now * 0.000012;

        // Kembang api latar belakang otomatis
        if (now - lastAuto > nextAutoDelay) {
          lastAuto = now;
          nextAutoDelay = midnightRef.current
            ? 1500 + Math.random() * 800
            : 4200 + Math.random() * 2500;
          const rx = (Math.random() - 0.5) * 16;
          const ry = 2.0 + Math.random() * 6.0;
          const rz = -2.0 - Math.random() * 6.0;
          launchRocket(rx * 0.85, rx, ry, rz);
        }

        // Update roket
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.x += r.vx;
          r.y += r.vy;
          r.z += r.vz;

          // Tinggalkan percikan ekor tipis
          if (Math.random() > 0.35) {
            const tail = allocateSpark();
            tail.active = true;
            tail.x = r.x;
            tail.y = r.y - 0.25;
            tail.z = r.z;
            tail.vx = (Math.random() - 0.5) * 0.02;
            tail.vy = -0.02;
            tail.vz = 0;
            tail.r = r.color.r;
            tail.g = r.color.g;
            tail.b = r.color.b;
            tail.life = 0.65;
            tail.decay = 0.06;
            tail.size = r.isGrand ? 2.4 : 1.3;
            tail.gravity = 0.002;
          }

          if (r.y >= r.targetY) {
            spawnExplosion(r.x, r.y, r.z, r.palette, r.isGrand);
            if (r.onExplode) r.onExplode();
            rockets.splice(i, 1);
          }
        }

        // Tulis buffer partikel + refleksi air
        let reflIdx = MAX_PARTICLES + MAX_ROCKETS;
        let reflCount = 0;

        for (let i = 0; i < MAX_PARTICLES; i++) {
          const s = sparks[i];
          const i3 = i * 3;
          if (!s.active) {
            alphas[i] = 0;
            positions[i3 + 1] = -100;
            continue;
          }

          s.vx *= 0.972;
          s.vy *= 0.972;
          s.vz *= 0.972;
          s.vy -= s.gravity;

          s.x += s.vx;
          s.y += s.vy;
          s.z += s.vz;
          s.life -= s.decay;

          if (s.life <= 0.01) {
            s.active = false;
            alphas[i] = 0;
            positions[i3 + 1] = -100;
            continue;
          }

          positions[i3] = s.x;
          positions[i3 + 1] = s.y;
          positions[i3 + 2] = s.z;
          colors[i3] = s.r;
          colors[i3 + 1] = s.g;
          colors[i3 + 2] = s.b;
          sizes[i] = s.size * (0.45 + s.life * 0.65);
          alphas[i] = s.life;

          // Pantulan halus di air malam (dibatasi 120 titik agar ringan)
          if (reflCount < 120 && s.life > 0.35 && s.y > WATER_Y + 2 && i % 4 === 0) {
            const r3 = (reflIdx + reflCount) * 3;
            const distAbove = s.y - WATER_Y;
            positions[r3] = s.x;
            positions[r3 + 1] = WATER_Y - distAbove * 0.32;
            positions[r3 + 2] = s.z;
            colors[r3] = s.r;
            colors[r3 + 1] = s.g;
            colors[r3 + 2] = s.b;
            sizes[reflIdx + reflCount] = s.size * 0.72;
            alphas[reflIdx + reflCount] = s.life * 0.24;
            reflCount++;
          }
        }

        // Bersihkan sisa slot refleksi
        for (let j = reflCount; j < 120; j++) {
          alphas[reflIdx + j] = 0;
          positions[(reflIdx + j) * 3 + 1] = -100;
        }

        // Gambar kepala roket
        for (let i = 0; i < MAX_ROCKETS; i++) {
          const slot = MAX_PARTICLES + i;
          const slot3 = slot * 3;
          if (i < rockets.length) {
            const r = rockets[i];
            positions[slot3] = r.x;
            positions[slot3 + 1] = r.y;
            positions[slot3 + 2] = r.z;
            colors[slot3] = 1.0;
            colors[slot3 + 1] = 0.96;
            colors[slot3 + 2] = 0.85;
            sizes[slot] = r.isGrand ? 4.8 : 2.8;
            alphas[slot] = 1.0;
          } else {
            alphas[slot] = 0;
            positions[slot3 + 1] = -100;
          }
        }

        sparkGeo.attributes.position.needsUpdate = true;
        sparkGeo.attributes.color.needsUpdate = true;
        sparkGeo.attributes.aSize.needsUpdate = true;
        sparkGeo.attributes.aAlpha.needsUpdate = true;

        renderer.render(scene, camera);
      }

      rafId = window.requestAnimationFrame(animate);

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener("resize", handleResize);
        renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
        sparkGeo.dispose();
        sparkMat.dispose();
        starGeo.dispose();
        starMat.dispose();
        winGeo.dispose();
        winMat.dispose();
        waterGeo.dispose();
        waterMat.dispose();
        buildingMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, []);

    return <div ref={containerRef} className="canvas-layer" aria-label="Layar 3D kembang api Tahun Baru 2027" />;
  }
);
