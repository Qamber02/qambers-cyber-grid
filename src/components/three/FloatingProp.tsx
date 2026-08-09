import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, PresentationControls, Preload } from '@react-three/drei';
import * as THREE from 'three';
import { supportsWebGL } from '@/lib/webgl';
import { fitModelToContainer } from '@/lib/three-fit';

type PropKind = 'dagger' | 'crystal';

export interface FloatingPropProps {
  kind: PropKind;
  opacity?: number;
  emissiveIntensity?: number;
  emissive?: string;
  pointLightIntensity?: number;
  idleSpin?: boolean;
  fillRatio?: number;
  interactive?: boolean;
}

// Preload + decoder path centralized in src/lib/model-preload.ts
const modelPaths: Record<PropKind, string> = {
  dagger: '/models/optimized/rune-dagger.glb',
  crystal: '/models/optimized/crystal-core.glb',
};
/** In-canvas placeholder shown while a prop GLB loads */
function PropPlaceholder() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.x = t * 0.4;
    ref.current.rotation.y = t * 0.6;
    const mat = ref.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.2 + Math.sin(t * 2.0) * 0.12;
  });

  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[0.6, 1]} />
      <meshBasicMaterial
        color="#7c3aed"
        transparent
        opacity={0.25}
        wireframe
      />
    </mesh>
  );
}

function Model({
  kind,
  opacity = 1,
  emissiveIntensity,
  emissive = '#7c3aed',
  idleSpin = true,
  fillRatio: customFillRatio,
}: FloatingPropProps) {
  const { scene } = useGLTF(modelPaths[kind]);
  const { camera, size: viewportSize } = useThree();
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);

  const modelWrapper = useMemo(() => {
    const clone = scene.clone(true);
    const aspect = viewportSize.width > 0 && viewportSize.height > 0
      ? viewportSize.width / viewportSize.height
      : 1.0;

    // High fill ratios for prominent visual weight: 0.94 for crystal, 0.98 for dagger (unless custom fillRatio provided)
    const fillRatio = customFillRatio !== undefined ? customFillRatio : (kind === 'crystal' ? 0.94 : 0.98);

    fitModelToContainer({
      model: clone,
      camera,
      aspect,
      fillRatio,
      objectZ: 0,
      fitAxis: 'height',
    });

    clone.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const original = Array.isArray(node.material) ? node.material[0] : node.material;
      const material = original ? original.clone() : new THREE.MeshStandardMaterial();
      material.emissive = new THREE.Color(emissive);
      if (material.map) material.emissiveMap = material.map;
      
      const defaultIntensity = kind === 'crystal' ? 1.1 : 0.85;
      material.emissiveIntensity = emissiveIntensity !== undefined ? emissiveIntensity : defaultIntensity;
      
      if (opacity < 1) {
        material.transparent = true;
        material.opacity = opacity;
      }
      
      material.metalness = 0.7;
      material.roughness = 0.25;
      node.material = material;
    });

    const wrapper = new THREE.Group();
    wrapper.add(clone);
    return wrapper;
  }, [kind, scene, camera, viewportSize.width, viewportSize.height, emissive, emissiveIntensity, opacity, customFillRatio]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const time = state.clock.elapsedTime;
    const idleSpeed = kind === 'dagger' ? 0.35 : 0.28;
    const idleFloat = Math.sin(time * 1.2) * 0.04;
    const idleSway = Math.sin(time * 0.5) * 0.05;

    const tiltX = state.pointer.y * 0.22;
    const tiltY = state.pointer.x * 0.25;
    const hoverScale = hovered ? 1.06 : 1.0;
    const initialRot = kind === 'dagger' ? [0.15, 0.35, 0.1] : [0.2, 0.5, 0.1];

    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, initialRot[0] + tiltX, delta * 4);
    if (idleSpin) {
      group.current.rotation.y += delta * idleSpeed + (tiltY * 0.02);
    } else {
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, initialRot[1] + tiltY + idleSway, delta * 4);
    }
    group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, idleFloat, delta * 4);
    group.current.scale.lerp(new THREE.Vector3(hoverScale, hoverScale, hoverScale), delta * 5);
  });

  return (
    <primitive
      ref={group}
      object={modelWrapper}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    />
  );
}

export default function FloatingProp(props: FloatingPropProps) {
  const host = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(true);
  const [webgl, setWebgl] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setWebgl(supportsWebGL());
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);

    const element = host.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setMounted(true);
    }, { rootMargin: '200px' });
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  return (
    <div ref={host} className="prop-shell" aria-hidden="true">
      {!mounted || !webgl ? (
        <div className="prop-fallback">◇</div>
      ) : (
        <Canvas
          dpr={isMobile ? [0.5, 1] : [1, 1.25]}
          camera={{ position: [0, 0, 4.0], fov: 40 }}
          gl={{ antialias: false, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.6} />
          <directionalLight position={[3, 4, 4]} intensity={3.8} color="#ddd6fe" />
          <pointLight color={props.emissive || "#7c3aed"} intensity={props.pointLightIntensity ?? 12} position={[-2, -1, 2]} />
          <Suspense fallback={<PropPlaceholder />}>
            {props.interactive ? (
              <PresentationControls
                global={false}
                cursor={true}
                snap={true}
                speed={1.8}
                zoom={1}
                polar={[-Math.PI / 3, Math.PI / 3]}
                azimuth={[-Math.PI, Math.PI]}
              >
                <Model {...props} />
              </PresentationControls>
            ) : (
              <Model {...props} />
            )}
          </Suspense>
          <Preload all />
        </Canvas>
      )}
    </div>
  );
}
