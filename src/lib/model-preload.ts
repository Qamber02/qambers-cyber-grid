/**
 * Targeted 3D model preloading helpers.
 *
 * Preloads only the specific GLB requested by the active screen or transition,
 * keeping initial first-screen payloads lean while preserving the local Draco decoder.
 */
import { useGLTF } from '@react-three/drei';

export const DRACO_DECODER_PATH = '/draco/';

useGLTF.setDecoderPath(DRACO_DECODER_PATH);

export function preloadPortalModel(): void {
  useGLTF.preload('/models/optimized/portal-ring.glb', DRACO_DECODER_PATH);
}

export function preloadDaggerModel(): void {
  useGLTF.preload('/models/optimized/rune-dagger.glb', DRACO_DECODER_PATH);
}

export function preloadCrystalModel(): void {
  useGLTF.preload('/models/optimized/crystal-core.glb', DRACO_DECODER_PATH);
}
