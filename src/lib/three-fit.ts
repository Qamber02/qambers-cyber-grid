import * as THREE from 'three';

export interface FitModelOptions {
  model: THREE.Object3D;
  camera: THREE.PerspectiveCamera | THREE.Camera;
  aspect: number;
  fillRatio?: number;
  objectZ?: number;
  fitAxis?: 'min' | 'height' | 'width' | 'max';
}

export interface FitModelResult {
  scaleFactor: number;
  worldMinSize: number;
  worldWidth: number;
  worldHeight: number;
  scaledSize: THREE.Vector3;
  frontZ: number;
  maxDimension: number;
  center: THREE.Vector3;
}

/**
 * Computes model's runtime size and scales it to fill a known ratio of its container
 * based on the camera FOV, distance, and viewport aspect ratio.
 */
export function fitModelToContainer({
  model,
  camera,
  aspect,
  fillRatio = 0.8,
  objectZ = 0,
  fitAxis = 'min',
}: FitModelOptions): FitModelResult {
  // 1. Guard aspect ratio against 0 / NaN / Infinity during initial mount or resize
  const safeAspect = Number.isFinite(aspect) && aspect > 0.05 ? aspect : 1.0;

  // 2. Reset transforms and center local mesh geometries at (0, 0, 0)
  // (PortalScene computes radial hole bounds from centered vertex positions.)
  model.scale.set(1, 1, 1);
  model.position.set(0, 0, 0);
  model.rotation.set(0, 0, 0);

  model.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry) {
      child.geometry.center();
    }
  });

  model.updateMatrixWorld(true);

  // Compute accurate bounding box from centered geometries
  const box = new THREE.Box3();
  model.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry) {
      if (!child.geometry.boundingBox) {
        child.geometry.computeBoundingBox();
      }
      if (child.geometry.boundingBox && !child.geometry.boundingBox.isEmpty()) {
        box.union(child.geometry.boundingBox);
      }
    }
  });

  if (box.isEmpty()) {
    box.setFromObject(model);
  }

  // Safe fallback if a model has no renderable vertices at all
  if (box.isEmpty()) {
    const defaultSize = new THREE.Vector3(1, 1, 1);
    return {
      scaleFactor: 1,
      worldMinSize: 3.3488,
      worldWidth: 3.3488 * safeAspect,
      worldHeight: 3.3488,
      scaledSize: defaultSize,
      frontZ: objectZ,
      maxDimension: 1,
      center: new THREE.Vector3(0, 0, 0),
    };
  }

  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDimension = Math.max(size.x, size.y, size.z);
  const safeMaxDim = Number.isFinite(maxDimension) && maxDimension > 0 ? maxDimension : 1;

  // 3. Compute camera visible frustum size in 3D world units at objectZ
  let worldHeight = 3.3488; // Default for FOV 40, distance 4.0
  let worldWidth = 3.3488 * safeAspect;

  if (camera instanceof THREE.PerspectiveCamera) {
    const rawDistance = Math.abs(camera.position.z - objectZ);
    const distance = rawDistance > 0.001 ? rawDistance : 4.0;
    const rawFov = camera.fov;
    const safeFov = Number.isFinite(rawFov) && rawFov > 0 && rawFov < 180 ? rawFov : 40;
    const fovRad = THREE.MathUtils.degToRad(safeFov);
    worldHeight = 2 * distance * Math.tan(fovRad / 2);
    worldWidth = worldHeight * safeAspect;
  }

  const worldMinSize = Math.min(worldWidth, worldHeight);

  // Target size calculation based on fitAxis parameter
  let scaleFactor: number;
  if (fitAxis === 'height') {
    const verticalExtent = size.y > 0 ? size.y : safeMaxDim;
    // Account for horizontal footprint as the model spins around the Y axis
    const horizontalExtent = Math.max(size.x, size.z) > 0 ? Math.max(size.x, size.z) : safeMaxDim;
    const scaleByHeight = (worldHeight * fillRatio) / verticalExtent;
    const scaleByWidth = (worldWidth * fillRatio) / horizontalExtent;
    scaleFactor = Math.min(scaleByHeight, scaleByWidth);
  } else if (fitAxis === 'width') {
    const horizontalExtent = Math.max(size.x, size.z) > 0 ? Math.max(size.x, size.z) : safeMaxDim;
    const verticalExtent = size.y > 0 ? size.y : safeMaxDim;
    const scaleByWidth = (worldWidth * fillRatio) / horizontalExtent;
    const scaleByHeight = (worldHeight * fillRatio) / verticalExtent;
    scaleFactor = Math.min(scaleByWidth, scaleByHeight);
  } else if (fitAxis === 'max') {
    scaleFactor = (Math.max(worldWidth, worldHeight) * fillRatio) / safeMaxDim;
  } else {
    scaleFactor = (worldMinSize * fillRatio) / safeMaxDim;
  }

  if (!Number.isFinite(scaleFactor) || scaleFactor <= 0) {
    scaleFactor = 1;
  }

  // Center model geometry and apply uniform scale factor
  model.position.set(-center.x * scaleFactor, -center.y * scaleFactor, -center.z * scaleFactor);
  model.scale.setScalar(scaleFactor);
  model.updateMatrixWorld(true);

  const scaledSize = size.clone().multiplyScalar(scaleFactor);
  const frontZ = objectZ + scaledSize.z / 2;

  return {
    scaleFactor,
    worldMinSize,
    worldWidth,
    worldHeight,
    scaledSize,
    frontZ,
    maxDimension: safeMaxDim,
    center,
  };
}
