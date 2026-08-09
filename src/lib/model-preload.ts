/**
 * Centralized 3D model preloading.
 *
 * Imported eagerly from main.tsx so GLB fetches start immediately —
 * before any lazy-loaded component mounts. This eliminates the
 * delay caused by useGLTF.preload() being deferred behind React.lazy() chunks.
 */
import { useGLTF } from '@react-three/drei';

// ── Draco decoder: use local WASM files instead of Google CDN ──
// Local files at /public/draco/ avoid DNS + TLS overhead to gstatic.com
// and work reliably on restricted networks (university/campus WiFi).
useGLTF.setDecoderPath('/draco/');

// ── Preload all GLB models immediately ──
useGLTF.preload('/models/optimized/portal-ring.glb');
useGLTF.preload('/models/optimized/rune-dagger.glb');
useGLTF.preload('/models/optimized/crystal-core.glb');
