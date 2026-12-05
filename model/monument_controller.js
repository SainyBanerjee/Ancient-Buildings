/**
 * Universal Historical Monument Controller (`model/monument_controller.js`)
 *
 * Implements the exact same runtime contract as `TowerModelController` for any curated
 * or Gemini-generated historical building:
 *   - Smooth phased construction kinematics (`setStep(0..11)`) with zero floor plunge
 *   - Temporary wooden scaffolding & animated swinging cranes during intermediate construction
 *   - Camera pose solver translating normalized azimuth/elevation/distance specs into 3D vectors
 *   - Clean GPU resource disposal on monument switch
 */

import { buildParametricMonument } from './parametric_building_builder.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

export class MonumentModelController {
  constructor({ THREE, scene, renderer = null, spec }) {
    this.THREE = THREE;
    this.scene = scene;
    this.renderer = renderer;
    this.spec = spec;

    this.rootGroup = null;
    this.envGroup = null;
    this.materials = null;
    this.pieces = [];
    this.dims = { W: 80, H: 80, D: 80, scaleFactor: 1, realW: 80, realH: 80, realD: 80 };
    this.step = 11.0;
    this.nightFactor = 0.0;
    this.initialized = false;
    this._cranes = [];
    this._elapsedSec = 0;
  }

  async init() {
    if (this.initialized) return this;
    const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() || 8;
    const built = buildParametricMonument({
      THREE: this.THREE,
      spec: this.spec,
      maxAniso: Math.min(8, maxAniso),
    });

    this.rootGroup = built.rootGroup;
    this.envGroup = built.envGroup;
    this.materials = built.materials;
    this.pieces = built.pieces;
    this.dims = built.dims;

    this._cranes = [];
    this.rootGroup.traverse((obj) => {
      if (obj.userData?.isAnimatedCrane) {
        this._cranes.push(obj);
      }
    });

    if (this.scene && this.rootGroup) {
      this.scene.add(this.rootGroup);
    }
    this.initialized = true;
    this.setStep(this.step);
    return this;
  }

  /**
   * Resolves a camera pose `{ position, target, fov }` for any stop or vantage relative to this monument's 3D bounds.
   */
  resolveCameraPose({
    azimuthDeg = 32,
    elevationDeg = 14,
    distanceScale = 1.9,
    targetHeightRatio = 0.44,
    fov = 42,
    isPortrait = false,
  } = {}) {
    const { W, H, D } = this.dims;
    const boundRadius = Math.max(24, Math.hypot(W * 0.52, H * 0.56, D * 0.52));
    const az = (Number(azimuthDeg) * Math.PI) / 180;
    const el = clamp(Number(elevationDeg), 4, 52) * (Math.PI / 180);
    const portraitBoost = isPortrait ? 1.32 : 1.0;
    const dist = boundRadius * clamp(Number(distanceScale) || 1.9, 0.55, 3.2) * portraitBoost;
    const targetY = clamp(H * clamp(Number(targetHeightRatio) || 0.44, 0.06, 0.92), 2.5, H * 0.95);

    const horiz = dist * Math.cos(el);
    const posX = Math.sin(az) * horiz;
    const posZ = Math.cos(az) * horiz;
    const posY = Math.max(3.2, targetY + dist * Math.sin(el));

    return {
      position: [Number(posX.toFixed(2)), Number(posY.toFixed(2)), Number(posZ.toFixed(2))],
      target: [0, Number(targetY.toFixed(2)), 0],
      fov: isPortrait ? Math.min(56, Number(fov || 42) + 10) : Number(fov || 42),
    };
  }

  getOverviewPose(vpWidth = 1440, vpHeight = 900) {
    const isPortrait = vpWidth / Math.max(1, vpHeight) < 0.80;
    const firstVantage = this.spec?.vantages?.[0];
    return this.resolveCameraPose({
      azimuthDeg: firstVantage?.azimuthDeg ?? 32,
      elevationDeg: firstVantage?.elevationDeg ?? 14,
      distanceScale: firstVantage?.distanceScale ?? 1.92,
      targetHeightRatio: firstVantage?.targetHeightRatio ?? 0.44,
      fov: firstVantage?.fovYDeg ?? 42,
      isPortrait,
    });
  }

  setStep(rawStep) {
    const step = clamp(Number(rawStep) || 0, 0, 11);
    this.step = step;

    for (const p of this.pieces) {
      const obj = p.object;
      if (!obj) continue;

      if (p.mode === 'temporary') {
        const fadeIn = smoothstep((step - p.buildStart) / Math.max(0.1, p.buildEnd - p.buildStart));
        const fadeOut = 1 - smoothstep((step - p.tempEndStart) / Math.max(0.1, p.tempEnd - p.tempEndStart));
        const vis = fadeIn * fadeOut;
        obj.visible = vis > 0.015;
        if (obj.visible) {
          const sy = Math.max(0.02, vis);
          obj.scale.set(1, sy, 1);
        }
        continue;
      }

      const progress = smoothstep((step - p.buildStart) / Math.max(0.1, p.buildEnd - p.buildStart));
      obj.visible = progress > 0.01;
      if (obj.visible) {
        const sy = Math.max(0.015, progress);
        obj.scale.set(1, sy, 1);
      }
    }
    return this.step;
  }

  getStep() {
    return this.step;
  }

  setNightFactor(factor) {
    this.nightFactor = clamp(Number(factor) || 0, 0, 1);
  }

  setCutawayPortal() {}
  setEdgesVisible() {}
  resetDeterministicClock() {
    this._elapsedSec = 0;
  }

  update(dtSec, elapsedSec) {
    const t = Number.isFinite(elapsedSec) ? elapsedSec : (this._elapsedSec += dtSec);
    for (const crane of this._cranes) {
      if (!crane.visible) continue;
      const phase = crane.userData?.cranePhase || 0;
      crane.rotation.y = Math.sin(t * 0.35 + phase) * 0.42;
    }
  }

  getMetrics() {
    return {
      monumentId: this.spec?.id || 'custom',
      step: this.step,
      pieceCount: this.pieces.length,
      dims: this.dims,
    };
  }

  getKinematicsTelemetry() {
    return {
      step: this.step,
      activePieces: this.pieces.filter((p) => p.object?.visible).length,
      totalPieces: this.pieces.length,
    };
  }

  dispose() {
    if (this.rootGroup && this.rootGroup.parent) {
      this.rootGroup.parent.remove(this.rootGroup);
    }
    if (this.rootGroup) {
      this.rootGroup.traverse((child) => {
        if (child.geometry && typeof child.geometry.dispose === 'function') {
          child.geometry.dispose();
        }
      });
    }
    if (this.materials?._textures) {
      for (const tex of this.materials._textures) {
        tex?.dispose?.();
      }
    }
    if (this.materials?._allMaterials) {
      for (const mat of this.materials._allMaterials) {
        mat?.dispose?.();
      }
    }
    this.rootGroup = null;
    this.pieces = [];
    this.initialized = false;
  }
}
