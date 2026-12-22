import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, Preload } from '@react-three/drei';
import * as THREE from 'three';
import { supportsWebGL } from '@/lib/webgl';
import { fitModelToContainer } from '@/lib/three-fit';
import {
  useLowPowerMode,
  usePageVisible,
  usePrefersReducedMotion,
} from '@/hooks/use-performance-guards';
import type { Director } from '@/components/GateContext';

const DRACO_DECODER_PATH = '/draco/';
const PORTAL_MODEL = '/models/optimized/portal-ring.glb';

interface GateContentProps {
  emissiveIntensity?: number;
  director?: { current: Director };
  reducedMotion?: boolean;
  isActive?: boolean;
}

export function GateContent({
  emissiveIntensity = 1.35,
  director,
  reducedMotion = false,
  isActive = true,
}: GateContentProps) {
  const { scene } = useGLTF(PORTAL_MODEL, DRACO_DECODER_PATH);
  const { camera, size: viewportSize, invalidate } = useThree();
  const [hovered, setHovered] = useState(false);
  const group = useRef<THREE.Group>(null);
  const swirlMat = useRef<THREE.ShaderMaterial>(null);
  const scaleVec = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const swirlUniforms = useMemo(
    () => ({
      uTime:    { value: 0 },
      uSpeed:   { value: 1.0 },
      uDistort: { value: 0.0 },
      uZoom:    { value: 1.0 },
    }),
    [],
  );

  const baseCameraZ = useRef(4.6);

  const { modelWrapper, innerRadius, clonedMaterials } = useMemo(() => {
    const clone = scene.clone(true);
    const hasValidSize = viewportSize.width > 0 && viewportSize.height > 0;
    const aspect = hasValidSize ? viewportSize.width / viewportSize.height : 1.25;

    const fitResult = fitModelToContainer({
      model: clone,
      camera,
      aspect,
      fillRatio: 0.78,
      objectZ: 0,
    });

    let minInnerR = Infinity;
    let maxR = 0;
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const pos = child.geometry.attributes.position;
        if (pos) {
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const r = Math.sqrt(x * x + y * y);
            if (r > maxR) maxR = r;
          }
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            const r = Math.sqrt(x * x + y * y);
            if (r > 0.15 * maxR && r < minInnerR) minInnerR = r;
          }
        }
      }
    });

    const innerHoleWorldRadius =
      minInnerR !== Infinity && minInnerR > 0
        ? minInnerR * fitResult.scaleFactor
        : (fitResult.scaledSize.x / 2) * 0.44;

    const materials: THREE.Material[] = [];

    clone.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const original = Array.isArray(node.material) ? node.material[0] : node.material;
      const material = original ? original.clone() : new THREE.MeshStandardMaterial();
      if (material instanceof THREE.MeshStandardMaterial) {
        material.emissive = new THREE.Color('#7c3aed');
        if (material.map) material.emissiveMap = material.map;
        material.emissiveIntensity = emissiveIntensity;
        material.metalness = 0.65;
        material.roughness = 0.3;
      }
      node.material = material;
      materials.push(material);
    });

    const wrapper = new THREE.Group();
    wrapper.add(clone);
    return { modelWrapper: wrapper, innerRadius: innerHoleWorldRadius, clonedMaterials: materials };
  }, [emissiveIntensity, scene, camera, viewportSize.width, viewportSize.height]);

  useEffect(() => {
    return () => {
      for (const material of clonedMaterials) {
        material.dispose();
      }
    };
  }, [clonedMaterials]);

  useEffect(() => {
    if (isActive) {
      invalidate();
    }
  }, [isActive, modelWrapper, invalidate]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    if (swirlMat.current && !reducedMotion) {
      swirlMat.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
    if (!group.current) return;

    const prog = director ? director.current.progress : 0;

    if (director && prog > 0) {
      const targetZ = THREE.MathUtils.lerp(4.6, 2.0, prog);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, delta * 6);

      const targetScale = THREE.MathUtils.lerp(1.0, 1.6, prog);
      scaleVec.set(targetScale, targetScale, targetScale);
      group.current.scale.lerp(scaleVec, delta * 6);

      if (swirlMat.current) {
        swirlMat.current.uniforms.uSpeed.value = THREE.MathUtils.lerp(1.0, 3.5, prog);
        swirlMat.current.uniforms.uDistort.value = THREE.MathUtils.lerp(0.0, 1.0, prog);
        swirlMat.current.uniforms.uZoom.value = THREE.MathUtils.lerp(1.0, 2.2, prog);
      }
    } else if (!reducedMotion) {
      const time = state.clock.elapsedTime;
      const idleFloat = Math.sin(time * 0.8) * 0.06;
      const idleSway = Math.sin(time * 0.5) * 0.05;

      const tiltX = state.pointer.y * 0.22;
      const tiltY = state.pointer.x * 0.25;
      const hoverScale = hovered ? 1.05 : 1.0;

      group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, tiltX, delta * 4);
      group.current.rotation.y = THREE.MathUtils.lerp(
        group.current.rotation.y,
        tiltY + idleSway,
        delta * 4,
      );
      group.current.position.y = THREE.MathUtils.lerp(
        group.current.position.y,
        idleFloat,
        delta * 4,
      );
      scaleVec.set(hoverScale, hoverScale, hoverScale);
      group.current.scale.lerp(scaleVec, delta * 5);

      if (swirlMat.current) {
        swirlMat.current.uniforms.uSpeed.value = 1.0;
        swirlMat.current.uniforms.uDistort.value = 0.0;
        swirlMat.current.uniforms.uZoom.value = 1.0;
      }

      if (camera.position.z !== baseCameraZ.current) {
        camera.position.z = THREE.MathUtils.lerp(
          camera.position.z,
          baseCameraZ.current,
          delta * 4,
        );
      }
    }
  });

  return (
    <group
      ref={group}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <primitive object={modelWrapper} />
      <mesh position={[0, 0, -0.01]}>
        <circleGeometry args={[innerRadius * 0.86, 48]} />
        <shaderMaterial
          ref={swirlMat}
          transparent
          uniforms={swirlUniforms}
          vertexShader={`
            varying vec2 vUv;
            void main(){
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform float uTime;
            uniform float uSpeed;
            uniform float uDistort;
            uniform float uZoom;
            varying vec2 vUv;
            void main(){
              vec2 p = vUv - 0.5;
              float r = length(p);
              float a = atan(p.y, p.x);
              r += uDistort * 0.3 * sin(a * 4.0);
              float t = uTime * uSpeed;
              float wave = sin(a * 7.0 - r * 18.0 - t * 2.4) + sin(a * 3.0 + r * 12.0 + t);
              float glow = smoothstep(0.65, 0.05, r * uZoom) * (0.38 + 0.38 * wave);
              vec3 core = vec3(0.38, 0.15, 0.75);
              vec3 edge = vec3(0.52, 0.35, 0.85);
              gl_FragColor = vec4(mix(core, edge, r * 1.4) * glow, glow);
            }
          `}
        />
      </mesh>
    </group>
  );
}

function PortalPlaceholder() {
  const ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const elapsed = state.clock.elapsedTime;
    const material = ref.current.material as THREE.MeshBasicMaterial;
    material.opacity = 0.25 + Math.sin(elapsed * 2.5) * 0.15;
    ref.current.rotation.z = elapsed * 0.3;
  });

  return (
    <mesh ref={ref}>
      <ringGeometry args={[0.8, 1.0, 48]} />
      <meshBasicMaterial
        color="#7c3aed"
        transparent
        opacity={0.3}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function PortalFallback() {
  return <div className="portal-fallback" aria-hidden="true"><span>⌬</span></div>;
}

interface PortalSceneProps {
  director?: { current: Director };
  frameloop?: 'always' | 'demand' | 'never';
}

export default function PortalScene({ director, frameloop = 'always' }: PortalSceneProps) {
  const [webgl, setWebgl] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const canvasCleanupRef = useRef<(() => void) | null>(null);
  const isPageVisible = usePageVisible();
  const prefersReducedMotion = usePrefersReducedMotion();
  const lowPower = useLowPowerMode();

  useEffect(() => {
    setWebgl(supportsWebGL());
    return () => {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  if (!webgl) return <PortalFallback />;

  const effectiveFrameloop: 'always' | 'demand' | 'never' = !isPageVisible || contextLost
    ? 'never'
    : frameloop === 'never'
      ? 'never'
      : prefersReducedMotion
        ? 'demand'
        : frameloop;

  return (
    <div className="relative h-full w-full">
      {contextLost && (
        <div className="absolute inset-0 z-10">
          <PortalFallback />
        </div>
      )}
      <Canvas
        className="portal-canvas"
        frameloop={effectiveFrameloop}
        dpr={lowPower ? [0.75, 1] : [1, 1.5]}
        camera={{ position: [0, 0, 4.6], fov: 40 }}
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
        <color attach="background" args={['#000000']} />
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 4, 5]} intensity={3.2} color="#c4b5fd" />
        <pointLight color="#a78bfa" intensity={lowPower ? 8 : 12} distance={8} position={[-2, -2, 2]} />
        <Suspense fallback={<PortalPlaceholder />}>
          <GateContent
            director={director}
            reducedMotion={prefersReducedMotion}
            isActive={isPageVisible}
          />
        </Suspense>
        <Preload all />
      </Canvas>
    </div>
  );
}
