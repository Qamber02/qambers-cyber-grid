import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export const SCREEN_VIRTUAL_WIDTH = 900;
export const SCREEN_VIRTUAL_HEIGHT = 512;

// Exact 3D world-space corners of the monitor screen plane (flush at z = 0.062)
const SCREEN_LEFT = -1.46;
const SCREEN_RIGHT = 1.46;
const SCREEN_TOP = 1.39;
const SCREEN_BOTTOM = -0.27;
const SCREEN_Z = 0.062;

interface PCSceneProps {
  screenOverlayRef: React.RefObject<HTMLDivElement>;
  zoomed: boolean;
  showHtmlOverlay: boolean;
  active: boolean;
  reducedMotion: boolean;
  onZoomIn: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
  lowPower: boolean;
}

const KEY_COLS = 14;
const KEY_ROWS = 5;

function KeyboardMesh() {
  const keysRef = useRef<THREE.InstancedMesh>(null);
  const keyGeo = useMemo(() => new THREE.BoxGeometry(0.088, 0.022, 0.072), []);
  const keyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#171525',
        metalness: 0.35,
        roughness: 0.55,
      }),
    [],
  );

  useEffect(() => {
    const mesh = keysRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    let index = 0;
    for (let row = 0; row < KEY_ROWS; row++) {
      for (let col = 0; col < KEY_COLS; col++) {
        const px = (col - (KEY_COLS - 1) / 2) * 0.105;
        const pz = (row - (KEY_ROWS - 1) / 2) * 0.09;
        dummy.position.set(px, 0.042, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(index++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useEffect(() => {
    return () => {
      keyGeo.dispose();
      keyMat.dispose();
    };
  }, [keyGeo, keyMat]);

  return (
    <group position={[-0.14, -0.46, 0.92]} rotation={[0.08, 0, 0]}>
      {/* Keyboard chassis */}
      <mesh>
        <boxGeometry args={[1.64, 0.06, 0.56]} />
        <meshStandardMaterial color="#12101d" metalness={0.65} roughness={0.35} />
      </mesh>
      {/* Subtle violet RGB underglow bar */}
      <mesh position={[0, -0.026, -0.28]}>
        <boxGeometry args={[1.62, 0.014, 0.02]} />
        <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={2.2} />
      </mesh>
      {/* Front underglow edge */}
      <mesh position={[0, -0.026, 0.28]}>
        <boxGeometry args={[1.56, 0.008, 0.012]} />
        <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={1.4} />
      </mesh>
      {/* Single draw-call instanced keycaps */}
      <instancedMesh ref={keysRef} args={[keyGeo, keyMat, KEY_COLS * KEY_ROWS]} />
    </group>
  );
}

interface DeskRigProps {
  screenOverlayRef: React.RefObject<HTMLDivElement>;
  zoomed: boolean;
  showHtmlOverlay: boolean;
  reducedMotion: boolean;
  onZoomIn: () => void;
}

function DeskRig({ screenOverlayRef, zoomed, showHtmlOverlay, reducedMotion, onZoomIn }: DeskRigProps) {
  const { camera, size } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(0, 0.66, 4.65), []);
  const targetLook = useMemo(() => new THREE.Vector3(0, 0.24, 0), []);
  const currentLook = useRef(new THREE.Vector3(0, 0.24, 0));
  const topLeftNDC = useMemo(() => new THREE.Vector3(), []);
  const bottomRightNDC = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    if (zoomed) {
      targetPos.set(0, 0.56, 2.15);
      targetLook.set(0, 0.56, 0);
    } else {
      const parallaxX = reducedMotion ? 0 : state.pointer.x * 0.22;
      const parallaxY = reducedMotion ? 0 : state.pointer.y * 0.12;
      targetPos.set(parallaxX, 0.66 + parallaxY, 4.65);
      targetLook.set(0, 0.24, 0);
    }

    if (reducedMotion) {
      camera.position.copy(targetPos);
      currentLook.current.copy(targetLook);
    } else {
      const speed = zoomed ? 7.5 : 4.2;
      camera.position.lerp(targetPos, Math.min(1, delta * speed));
      currentLook.current.lerp(targetLook, Math.min(1, delta * speed));
    }
    camera.lookAt(currentLook.current);
    camera.updateMatrixWorld();

    // Project exact 3D monitor corners into container pixel space for dead-center alignment
    const overlay = screenOverlayRef.current;
    if (overlay && !showHtmlOverlay && size.width > 0 && size.height > 0) {
      topLeftNDC.set(SCREEN_LEFT, SCREEN_TOP, SCREEN_Z).project(camera);
      bottomRightNDC.set(SCREEN_RIGHT, SCREEN_BOTTOM, SCREEN_Z).project(camera);

      const leftPx = ((topLeftNDC.x + 1) / 2) * size.width;
      const topPx = ((1 - topLeftNDC.y) / 2) * size.height;
      const rightPx = ((bottomRightNDC.x + 1) / 2) * size.width;
      const bottomPx = ((1 - bottomRightNDC.y) / 2) * size.height;

      const widthPx = Math.max(0, rightPx - leftPx);
      const heightPx = Math.max(0, bottomPx - topPx);
      const scaleX = widthPx / SCREEN_VIRTUAL_WIDTH;
      const scaleY = heightPx / SCREEN_VIRTUAL_HEIGHT;

      overlay.style.transform = `translate3d(${leftPx.toFixed(2)}px, ${topPx.toFixed(2)}px, 0) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;
      overlay.style.opacity = '1';
    }
  });

  return (
    <group>
      {/* Matte dark desk surface */}
      <mesh position={[0, -0.52, 0.55]}>
        <boxGeometry args={[6.4, 0.08, 3.0]} />
        <meshStandardMaterial color="#0d0c16" metalness={0.25} roughness={0.78} />
      </mesh>
      {/* Subtle violet desk front accent strip */}
      <mesh position={[0, -0.49, 2.05]}>
        <boxGeometry args={[6.4, 0.012, 0.012]} />
        <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={1.6} />
      </mesh>
      {/* Desk mat */}
      <mesh position={[0, -0.476, 0.88]}>
        <boxGeometry args={[2.9, 0.008, 1.1]} />
        <meshStandardMaterial color="#121020" metalness={0.1} roughness={0.92} />
      </mesh>

      {/* Monitor Group (clicking zooms in) */}
      <group
        position={[0, 0, 0]}
        onClick={(event) => {
          event.stopPropagation();
          onZoomIn();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Stand base */}
        <mesh position={[0, -0.46, 0.06]}>
          <boxGeometry args={[0.92, 0.032, 0.56]} />
          <meshStandardMaterial color="#171427" metalness={0.72} roughness={0.32} />
        </mesh>
        {/* Stand neck */}
        <mesh position={[0, -0.14, -0.09]} rotation={[0.1, 0, 0]}>
          <boxGeometry args={[0.16, 0.66, 0.08]} />
          <meshStandardMaterial color="#151223" metalness={0.72} roughness={0.35} />
        </mesh>

        {/* Monitor outer chassis */}
        <mesh position={[0, 0.56, 0]}>
          <boxGeometry args={[3.16, 1.88, 0.1]} />
          <meshStandardMaterial color="#12101f" metalness={0.72} roughness={0.32} />
        </mesh>
        {/* Brushed inner bezel trim */}
        <mesh position={[0, 0.56, 0.048]}>
          <boxGeometry args={[3.04, 1.76, 0.012]} />
          <meshStandardMaterial color="#090811" metalness={0.4} roughness={0.45} />
        </mesh>
        {/* Power LED indicator */}
        <mesh position={[1.38, -0.33, 0.056]}>
          <boxGeometry args={[0.08, 0.016, 0.01]} />
          <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={2.6} />
        </mesh>
        {/* Rear ambient purple halo strip */}
        <mesh position={[0, 0.56, -0.06]}>
          <planeGeometry args={[3.24, 1.96]} />
          <meshBasicMaterial color="#7c3aed" transparent opacity={0.18} side={THREE.DoubleSide} />
        </mesh>
        {/* Backing dark screen surface */}
        <mesh position={[0, 0.56, 0.056]}>
          <planeGeometry args={[2.92, 1.66]} />
          <meshStandardMaterial
            color="#0a0a0f"
            emissive="#1e1138"
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
      </group>

      {/* Mechanical Keyboard */}
      <KeyboardMesh />

      {/* Sleek Mouse */}
      <group position={[1.02, -0.445, 0.94]}>
        <mesh scale={[1, 0.52, 1.45]}>
          <sphereGeometry args={[0.105, 16, 12]} />
          <meshStandardMaterial color="#161425" metalness={0.55} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.042, -0.055]}>
          <boxGeometry args={[0.018, 0.016, 0.055]} />
          <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={2.0} />
        </mesh>
      </group>

      {/* Soft violet accent pillars on desk sides */}
      <mesh position={[-2.15, 0.02, -0.15]}>
        <boxGeometry args={[0.03, 1.0, 0.03]} />
        <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={1.9} />
      </mesh>
      <mesh position={[2.15, 0.02, -0.15]}>
        <boxGeometry args={[0.03, 1.0, 0.03]} />
        <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={1.9} />
      </mesh>
    </group>
  );
}

export default function PCScene({
  screenOverlayRef,
  zoomed,
  showHtmlOverlay,
  active,
  reducedMotion,
  lowPower,
  onZoomIn,
  onContextLost,
  onContextRestored,
}: PCSceneProps) {
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const frameloop: 'always' | 'demand' | 'never' = !active || showHtmlOverlay ? 'never' : 'always';

  return (
    <Canvas
      frameloop={frameloop}
      dpr={lowPower ? [1, 1] : [1, 1.5]}
      camera={{ position: [0, 0.66, 4.65], fov: 38, near: 0.1, far: 25 }}
      gl={{ antialias: true, powerPreference: lowPower ? 'low-power' : 'high-performance' }}
      onCreated={({ gl }) => {
        cleanupRef.current?.();
        const canvas = gl.domElement;
        const handleLost = (event: Event) => {
          event.preventDefault();
          onContextLost();
        };
        const handleRestored = () => {
          onContextRestored();
        };
        canvas.addEventListener('webglcontextlost', handleLost, false);
        canvas.addEventListener('webglcontextrestored', handleRestored, false);
        cleanupRef.current = () => {
          canvas.removeEventListener('webglcontextlost', handleLost, false);
          canvas.removeEventListener('webglcontextrestored', handleRestored, false);
        };
      }}
    >
      <color attach="background" args={['#08070e']} />
      <ambientLight intensity={0.65} color="#ddd6fe" />
      <directionalLight position={[2.5, 4.0, 4.5]} intensity={2.2} color="#ede9fe" />
      <pointLight position={[0, 1.2, -1.2]} intensity={8} distance={7} color="#7c3aed" />
      <pointLight position={[-2.2, 0.4, 1.5]} intensity={3.5} distance={6} color="#a78bfa" />
      <pointLight position={[2.2, 0.4, 1.5]} intensity={2.8} distance={6} color="#7c3aed" />

      <DeskRig
        screenOverlayRef={screenOverlayRef}
        zoomed={zoomed}
        showHtmlOverlay={showHtmlOverlay}
        reducedMotion={reducedMotion}
        onZoomIn={onZoomIn}
      />
    </Canvas>
  );
}
