import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface CellInstanceState {
  basePos: THREE.Vector3;
  rotSpeed: THREE.Vector3;
  phase: number;
  bobAmp: number;
  scale: number;
}

const _dummy = new THREE.Object3D();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();

/**
 * Generates an anatomically faithful biconcave erythrocyte (red blood cell)
 * profile using the Evans & Fung (1972) parametric disc equation revolved
 * around the Y axis via LatheGeometry.
 */
function createErythrocyteGeometry(radius = 1, radialSteps = 32, latheSegments = 40): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const c0 = 0.207;
  const c1 = 2.003;
  const c2 = -1.123;

  // Top half from center (r=0) out to rim (r=radius)
  for (let i = 0; i <= radialSteps; i++) {
    const t = i / radialSteps;
    const r = t * radius;
    const r2 = t * t;
    const y = 0.5 * radius * Math.sqrt(Math.max(0, 1 - r2)) * (c0 + c1 * r2 + c2 * r2 * r2);
    points.push(new THREE.Vector2(r, y));
  }

  // Bottom half from rim back to center
  for (let i = radialSteps - 1; i >= 0; i--) {
    const t = i / radialSteps;
    const r = t * radius;
    const r2 = t * t;
    const y = -0.5 * radius * Math.sqrt(Math.max(0, 1 - r2)) * (c0 + c1 * r2 + c2 * r2 * r2);
    points.push(new THREE.Vector2(r, y));
  }

  const geometry = new THREE.LatheGeometry(points, latheSegments);
  geometry.computeVertexNormals();
  return geometry;
}

export function BloodCellCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.setClearColor(0x060608, 1);

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060608);
    scene.fog = new THREE.FogExp2(0x060608, 0.042);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 14);

    // Studio environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // 3-Point Medical Studio Lighting Rig (Warm key + Cool fill + Crimson rim)
    const hemiLight = new THREE.HemisphereLight(0x94a3b8, 0x1a0508, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1e6, 2.2);
    keyLight.position.set(8, 10, 9);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdc2626, 2.6);
    rimLight.position.set(-10, -4, -8);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0xef4444, 1.8, 28, 1.4);
    accentPoint.position.set(4, -3, 5);
    scene.add(accentPoint);

    // Procedural RBC InstancedMesh
    const cellGeometry = createErythrocyteGeometry(1.0, isSoftwareGl ? 22 : 30, isSoftwareGl ? 28 : 42);
    const cellMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x8f1119),
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.72,
      clearcoatRoughness: 0.24,
      sheen: 0.45,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color(0xff5a5a),
    });

    const cellCount = 26;
    const cellsMesh = new THREE.InstancedMesh(cellGeometry, cellMaterial, cellCount);
    cellsMesh.frustumCulled = false;

    const cellStates: CellInstanceState[] = [];
    const palette = [
      new THREE.Color(0x7f0e16),
      new THREE.Color(0x991b1b),
      new THREE.Color(0xb91c1c),
      new THREE.Color(0x6b0d14),
    ];

    for (let i = 0; i < cellCount; i++) {
      const spreadX = (Math.random() - 0.5) * 24;
      const spreadY = (Math.random() - 0.5) * 14;
      const spreadZ = -2 - Math.random() * 14;
      const scale = 0.65 + Math.random() * 0.95;

      cellStates.push({
        basePos: new THREE.Vector3(spreadX, spreadY, spreadZ),
        rotSpeed: new THREE.Vector3(
          (Math.random() - 0.5) * 0.35,
          (Math.random() - 0.5) * 0.42,
          (Math.random() - 0.5) * 0.28,
        ),
        phase: Math.random() * Math.PI * 2,
        bobAmp: 0.28 + Math.random() * 0.45,
        scale,
      });

      _dummy.position.set(spreadX, spreadY, spreadZ);
      _dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      cellsMesh.setMatrixAt(i, _dummy.matrix);
      cellsMesh.setColorAt(i, palette[i % palette.length]);
    }
    cellsMesh.instanceMatrix.needsUpdate = true;
    if (cellsMesh.instanceColor) cellsMesh.instanceColor.needsUpdate = true;
    cellsMesh.computeBoundingSphere();
    scene.add(cellsMesh);

    // Subtle Plasma Micro-Particles (InstancedMesh)
    const particleGeo = new THREE.IcosahedronGeometry(0.055, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xf87171,
      emissive: 0x991b1b,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      metalness: 0.2,
    });
    const particleCount = 44;
    const particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    particlesMesh.frustumCulled = false;

    const particleStates: CellInstanceState[] = [];
    for (let i = 0; i < particleCount; i++) {
      const px = (Math.random() - 0.5) * 22;
      const py = (Math.random() - 0.5) * 14;
      const pz = -1 - Math.random() * 12;
      const scale = 0.5 + Math.random() * 1.1;
      particleStates.push({
        basePos: new THREE.Vector3(px, py, pz),
        rotSpeed: new THREE.Vector3(0.4, 0.5, 0.3),
        phase: Math.random() * Math.PI * 2,
        bobAmp: 0.4 + Math.random() * 0.6,
        scale,
      });
      _dummy.position.set(px, py, pz);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      particlesMesh.setMatrixAt(i, _dummy.matrix);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    particlesMesh.computeBoundingSphere();
    scene.add(particlesMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let pointerX = 0;
    let pointerY = 0;
    let scrollOffset = 0;

    const handlePointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleScroll = () => {
      scrollOffset = Math.min(1.5, window.scrollY / 900);
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };

    const handleContextRestored = () => {
      setContextLost(false);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function updateScene(elapsed: number, delta: number) {
      // Smooth damped camera parallax
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointerX * 0.85, 3.2, delta);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        0.4 - pointerY * 0.55 - scrollOffset * 0.9,
        3.2,
        delta,
      );
      camera.lookAt(0, -scrollOffset * 0.4, -5);

      for (let i = 0; i < cellCount; i++) {
        const s = cellStates[i];
        const t = elapsed + s.phase;
        _dummy.position.set(
          s.basePos.x + Math.sin(t * 0.35) * 0.35,
          s.basePos.y + Math.cos(t * 0.42) * s.bobAmp,
          s.basePos.z + Math.sin(t * 0.25) * 0.3,
        );
        _euler.set(
          t * s.rotSpeed.x + 0.5,
          t * s.rotSpeed.y,
          t * s.rotSpeed.z + 0.3,
        );
        _quat.setFromEuler(_euler);
        _dummy.quaternion.copy(_quat);
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        cellsMesh.setMatrixAt(i, _dummy.matrix);
      }
      cellsMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < particleCount; i++) {
        const p = particleStates[i];
        const t = elapsed * 0.6 + p.phase;
        _dummy.position.set(
          p.basePos.x + Math.cos(t * 0.5) * 0.4,
          p.basePos.y + Math.sin(t * 0.7) * p.bobAmp,
          p.basePos.z,
        );
        _dummy.rotation.set(t * 0.4, t * 0.5, 0);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        particlesMesh.setMatrixAt(i, _dummy.matrix);
      }
      particlesMesh.instanceMatrix.needsUpdate = true;
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      updateScene(elapsed, delta);
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (prefersReducedMotion) {
      updateScene(1.2, 0.016);
      renderer.render(scene, camera);
    } else {
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      cellGeometry.dispose();
      cellMaterial.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#060608]">
      {/* Stylized crimson atmospheric radial fallback + subtle depth vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,rgba(153,27,27,0.22),transparent_55%),radial-gradient(ellipse_at_20%_80%,rgba(127,29,29,0.16),transparent_55%)]"
      />
      {!contextLost && <div ref={mountRef} className="absolute inset-0 w-full h-full" />}
      {/* Subtle contrast scrim so foreground typography stays crisp & legible */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#060608]/55 via-[#060608]/35 to-[#060608]/85"
      />
    </div>
  );
}
