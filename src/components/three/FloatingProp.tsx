import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, PresentationControls, Preload } from '@react-three/drei';
import * as THREE from 'three';
import { supportsWebGL } from '@/lib/webgl';
import { fitModelToContainer } from '@/lib/three-fit';
import {
  useLowPowerMode,
  usePageVisible,
  usePrefersReducedMotion,
} from '@/hooks/use-performance-guards';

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

const DRACO_DECODER_PATH = '/draco/';

const modelPaths: Record<PropKind, string> = {
  dagger: '/models/optimized/rune-dagger.glb',
  crystal: '/models/optimized/crystal-core.glb',
};

/** In-canvas placeholder shown while a prop GLB loads */
function PropPlaceholder() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const elapsed = state.clock.elapsedTime;
    ref.current.rotation.x = elapsed * 0.4;
    ref.current.rotation.y = elapsed * 0.6;
    const material = ref.current.material as THREE.MeshBasicMaterial;
    material.opacity = 0.2 + Math.sin(elapsed * 2.0) * 0.12;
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

interface ModelInternalProps extends FloatingPropProps {
  reducedMotion: boolean;
  lowPower: boolean;
  isActive: boolean;
}

function Model({
  kind,
  opacity = 1,
  emissiveIntensity,
  emissive = '#7c3aed',
  idleSpin = true,
  fillRatio: customFillRatio,
  reducedMotion,
  lowPower,
  isActive,
}: ModelInternalProps) {
  const { scene } = useGLTF(modelPaths[kind], DRACO_DECODER_PATH);
  const { camera, size: viewportSize, invalidate } = useThree();
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);
  const hoverScaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  const { modelWrapper, clonedMaterials } = useMemo(() => {
    const clone = scene.clone(true);
    const hasValidSize = viewportSize.width > 0 && viewportSize.height > 0;
    const aspect = hasValidSize ? viewportSize.width / viewportSize.height : 1.0;

    if (hasValidSize && camera instanceof THREE.PerspectiveCamera) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }

    // Leave headroom for hover scale (1.06), idle float, and subtle tilt
    const fillRatio = customFillRatio !== undefined ? customFillRatio : (kind === 'crystal' ? 0.92 : 0.88);

    fitModelToContainer({
      model: clone,
      camera,
      aspect,
      fillRatio,
      objectZ: 0,
      fitAxis: 'height',
    });

    const materials: THREE.Material[] = [];

    clone.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const original = Array.isArray(node.material) ? node.material[0] : node.material;
      const material = original ? original.clone() : new THREE.MeshStandardMaterial();
      if (material instanceof THREE.MeshStandardMaterial) {
        material.emissive = new THREE.Color(emissive);
        if (material.map) material.emissiveMap = material.map;

        const baseIntensity = kind === 'crystal' ? 1.1 : 0.85;
        const resolvedIntensity = emissiveIntensity !== undefined ? emissiveIntensity : baseIntensity;
        material.emissiveIntensity = lowPower ? resolvedIntensity * 0.8 : resolvedIntensity;

        material.metalness = 0.7;
        material.roughness = 0.25;
      }

      if (opacity < 1) {
        material.transparent = true;
        material.opacity = opacity;
      }

      node.material = material;
      materials.push(material);
    });

    const wrapper = new THREE.Group();
    wrapper.add(clone);
    return { modelWrapper: wrapper, clonedMaterials: materials };
  }, [kind, scene, camera, viewportSize.width, viewportSize.height, emissive, emissiveIntensity, opacity, customFillRatio, lowPower]);

  // Dispose cloned materials whenever they are replaced or unmounted
  useEffect(() => {
    return () => {
      for (const material of clonedMaterials) {
        material.dispose();
      }
    };
  }, [clonedMaterials]);

  // Ensure a fresh frame is painted whenever the model changes or loop wakes up
  useEffect(() => {
    if (isActive) {
      if (reducedMotion && group.current) {
        const initialRot = kind === 'dagger' ? [0.15, 0.35, 0.1] : [0.2, 0.5, 0.1];
        group.current.rotation.set(initialRot[0], initialRot[1], initialRot[2]);
        group.current.position.y = 0;
        group.current.scale.setScalar(1);
      }
      invalidate();
    }
  }, [isActive, modelWrapper, reducedMotion, kind, invalidate]);

  useFrame((state, rawDelta) => {
    if (!group.current || reducedMotion) return;
    const delta = Math.min(rawDelta, 0.1);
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
    hoverScaleVec.set(hoverScale, hoverScale, hoverScale);
    group.current.scale.lerp(hoverScaleVec, delta * 5);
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
  const canvasCleanupRef = useRef<(() => void) | null>(null);
  const [webgl, setWebgl] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [hasEnteredViewport, setHasEnteredViewport] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const isPageVisible = usePageVisible();
  const prefersReducedMotion = usePrefersReducedMotion();
  const lowPower = useLowPowerMode();

  useEffect(() => {
    setWebgl(supportsWebGL());

    const element = host.current;
    if (!element) return;

    const updateSize = (width: number, height: number) => {
      setContainerSize((prev) =>
        Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
          ? prev
          : { width, height },
      );
    };

    const rect = element.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    // Check immediately so above-the-fold props don't wait an extra observer tick
    const isInitiallyNear =
      rect.bottom >= -250 &&
      rect.top <= window.innerHeight + 250 &&
      rect.width > 0 &&
      rect.height > 0;
    if (isInitiallyNear) {
      setHasEnteredViewport(true);
      setIsInView(true);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    resizeObserver.observe(element);

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setHasEnteredViewport(true);
        }
      },
      { rootMargin: '250px' },
    );
    observer.observe(element);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  const hasRenderableSize = containerSize.width > 0 && containerSize.height > 0;
  const shouldRenderCanvas = hasEnteredViewport && webgl && hasRenderableSize;
  const isActive = isInView && isPageVisible && !contextLost;
  const frameloop: 'always' | 'demand' | 'never' = !isActive
    ? 'never'
    : prefersReducedMotion
      ? 'demand'
      : 'always';

  return (
    <div ref={host} className="prop-shell" aria-hidden="true">
      {!webgl ? (
        <div className="prop-fallback">◇</div>
      ) : !shouldRenderCanvas ? (
        <div className="prop-fallback" />
      ) : (
        <>
          {contextLost && (
            <div className="prop-fallback absolute inset-0 z-10">◇</div>
          )}
          <Canvas
            frameloop={frameloop}
            dpr={lowPower ? [0.75, 1] : [1, 1.5]}
            camera={{ position: [0, 0, 4.0], fov: 40 }}
            gl={{ antialias: false, powerPreference: lowPower ? 'low-power' : 'high-performance' }}
            onCreated={({ gl }) => {
              canvasCleanupRef.current?.();
              const canvas = gl.domElement;
              const handleLost = (event: Event) => {
                event.preventDefault();
                setContextLost(true);
              };
              const handleRestored = () => {
                setContextLost(false);
              };
              canvas.addEventListener('webglcontextlost', handleLost, false);
              canvas.addEventListener('webglcontextrestored', handleRestored, false);
              canvasCleanupRef.current = () => {
                canvas.removeEventListener('webglcontextlost', handleLost, false);
                canvas.removeEventListener('webglcontextrestored', handleRestored, false);
              };
            }}
          >
            <ambientLight intensity={0.6} />
            <directionalLight position={[3, 4, 4]} intensity={3.8} color="#ddd6fe" />
            <pointLight
              color={props.emissive || '#7c3aed'}
              intensity={lowPower ? (props.pointLightIntensity ?? 12) * 0.75 : (props.pointLightIntensity ?? 12)}
              position={[-2, -1, 2]}
            />
            <Suspense fallback={<PropPlaceholder />}>
              {props.interactive && !prefersReducedMotion ? (
                <PresentationControls
                  global={false}
                  cursor={true}
                  snap={true}
                  speed={1.8}
                  zoom={1}
                  polar={[-Math.PI / 3, Math.PI / 3]}
                  azimuth={[-Math.PI, Math.PI]}
                >
                  <Model
                    {...props}
                    reducedMotion={prefersReducedMotion}
                    lowPower={lowPower}
                    isActive={isActive}
                  />
                </PresentationControls>
              ) : (
                <Model
                  {...props}
                  reducedMotion={prefersReducedMotion}
                  lowPower={lowPower}
                  isActive={isActive}
                />
              )}
            </Suspense>
            <Preload all />
          </Canvas>
        </>
      )}
    </div>
  );
}
