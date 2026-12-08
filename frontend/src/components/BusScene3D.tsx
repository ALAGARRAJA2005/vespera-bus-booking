import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { CSS3DObject, CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { BusRoute, CABIN_META, CabinId, SeatData } from '../data/busData';
import { buildBusScene, BusLightSettings, BusSceneHandles } from '../three/buildBusScene';

export type ViewMode = 'overview' | 'cabin' | 'seat';

export const KATHTHI_VIDEO_ID = 'wrjlZ2fw8r4';

interface ProjectedLabel {
  id: CabinId;
  x: number;
  y: number;
  visible: boolean;
}

interface BusScene3DProps {
  seats: SeatData[];
  route: BusRoute;
  lightSettings: BusLightSettings;
  viewMode: ViewMode;
  activeCabin: CabinId | null;
  selectedSeatIds: string[];
  focusedSeatId: string | null;
  hoveredSeatId: string | null;
  onHoverSeat: (seatId: string | null) => void;
  onSelectCabin: (cabin: CabinId) => void;
  onSelectSeat: (seatId: string) => void;
}

function getSeatEyeOffset(seat: SeatData): THREE.Vector3 {
  if (seat.cabin === 'first') {
    const sideSign = seat.position.x < 0 ? -1 : 1;
    return new THREE.Vector3(
      seat.position.x - sideSign * 0.14,
      seat.position.y + 1.04,
      seat.position.z + 0.16
    );
  }
  if (seat.cabin === 'business') {
    const sideSign = seat.position.x < 0 ? -1 : 1;
    return new THREE.Vector3(
      seat.position.x - sideSign * 0.05,
      seat.position.y + 0.98,
      seat.position.z + 0.08
    );
  }
  return new THREE.Vector3(
    seat.position.x,
    seat.position.y + 0.96,
    seat.position.z + 0.06
  );
}

function postYouTubeCommand(iframe: HTMLIFrameElement | null, func: string) {
  if (!iframe?.contentWindow) return;
  iframe.contentWindow.postMessage(
    JSON.stringify({ event: 'command', func, args: [] }),
    '*'
  );
}

export const BusScene3D: React.FC<BusScene3DProps> = ({
  seats,
  route,
  lightSettings,
  viewMode,
  activeCabin,
  selectedSeatIds,
  focusedSeatId,
  hoveredSeatId,
  onHoverSeat,
  onSelectCabin,
  onSelectSeat,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const handlesRef = useRef<BusSceneHandles | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [cabinLabels, setCabinLabels] = useState<ProjectedLabel[]>([]);

  const stateRef = useRef({
    viewMode,
    activeCabin,
    selectedSeatIds,
    focusedSeatId,
    hoveredSeatId,
    seats,
    route,
  });
  stateRef.current = {
    viewMode,
    activeCabin,
    selectedSeatIds,
    focusedSeatId,
    hoveredSeatId,
    seats,
    route,
  };

  const callbacksRef = useRef({ onHoverSeat, onSelectCabin, onSelectSeat });
  callbacksRef.current = { onHoverSeat, onSelectCabin, onSelectSeat };

  const targetLookRef = useRef({ yaw: 0, pitch: -0.04 });
  const smoothLookRef = useRef({ yaw: 0, pitch: -0.04 });

  const targetOrbitRef = useRef({ yaw: 0, pitch: 0, zoom: 0 });
  const smoothOrbitRef = useRef({ yaw: 0, pitch: 0, zoom: 0 });

  const hoverParallaxRef = useRef({ x: 0, y: 0 });

  const dragRef = useRef({
    isDragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    if (viewMode === 'seat') {
      targetLookRef.current = { yaw: 0, pitch: -0.05 };
      targetOrbitRef.current.zoom = 0;
      // Ensure continuous unpaused playback immediately on entering seat view
      postYouTubeCommand(iframeRef.current, 'playVideo');
      const t1 = setTimeout(() => postYouTubeCommand(iframeRef.current, 'playVideo'), 250);
      const t2 = setTimeout(() => postYouTubeCommand(iframeRef.current, 'playVideo'), 700);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    } else {
      targetOrbitRef.current = { yaw: 0, pitch: 0, zoom: 0 };
    }
  }, [viewMode, focusedSeatId]);

  useEffect(() => {
    handlesRef.current?.updateRouteTexture(route);
  }, [route]);

  useEffect(() => {
    handlesRef.current?.syncSeatOccupancy(seats);
    handlesRef.current?.updateSeatStates(selectedSeatIds, hoveredSeatId);
  }, [seats, selectedSeatIds, hoveredSeatId]);

  useEffect(() => {
    handlesRef.current?.updateLights(lightSettings);
  }, [lightSettings]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1830);
    scene.fog = new THREE.FogExp2(0x1a1830, 0.0085);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.08,
      240
    );
    camera.position.set(0, 23.5, 9.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.38;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.zIndex = '1';
    container.appendChild(renderer.domElement);

    // CSS3D Overlay Renderer for automatic live Kaththi playback inside the 3D TV screen
    const cssScene = new THREE.Scene();
    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(container.clientWidth, container.clientHeight);
    cssRenderer.domElement.style.position = 'absolute';
    cssRenderer.domElement.style.inset = '0';
    cssRenderer.domElement.style.pointerEvents = 'none';
    cssRenderer.domElement.style.zIndex = '2';
    container.appendChild(cssRenderer.domElement);

    const tvWrapper = document.createElement('div');
    tvWrapper.style.width = '800px';
    tvWrapper.style.height = '450px';
    tvWrapper.style.background = '#050508';
    tvWrapper.style.overflow = 'hidden';
    tvWrapper.style.borderRadius = '6px';
    tvWrapper.style.pointerEvents = 'none';

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube.com/embed/${KATHTHI_VIDEO_ID}?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&modestbranding=1&iv_load_policy=3&rel=0&playsinline=1&loop=1&playlist=${KATHTHI_VIDEO_ID}&enablejsapi=1`;
    iframe.title = 'Kaththi Movie';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.style.width = '800px';
    iframe.style.height = '450px';
    iframe.style.border = '0';
    iframe.style.display = 'block';
    iframe.style.pointerEvents = 'none';
    tvWrapper.appendChild(iframe);
    iframeRef.current = iframe;

    const cssObj = new CSS3DObject(tvWrapper);
    cssObj.visible = false;
    cssScene.add(cssObj);

    const worldGroup = new THREE.Group();
    worldGroup.rotation.y = -Math.PI / 2;
    scene.add(worldGroup);

    const tempScene = new THREE.Scene();
    const handles = buildBusScene(tempScene, seats, route);
    while (tempScene.children.length > 0) {
      worldGroup.add(tempScene.children[0]);
    }
    handlesRef.current = handles;
    handles.updateSeatStates(stateRef.current.selectedSeatIds, stateRef.current.hoveredSeatId);
    handles.updateLights(lightSettings);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const currentCamPos = new THREE.Vector3(0, 23.5, 9.6);
    const currentLookAt = new THREE.Vector3(0, 0.45, 0);
    let currentFov = 42;

    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3();

    const tvWorldPos = new THREE.Vector3();
    const tvWorldQuat = new THREE.Quaternion();
    const tvNormal = new THREE.Vector3();
    const tvToCam = new THREE.Vector3();

    const handlePointerDown = (e: PointerEvent) => {
      dragRef.current = {
        isDragging: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
      };
      renderer.domElement.style.cursor = 'grabbing';
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      hoverParallaxRef.current = {
        x: pointer.x * 0.55,
        y: pointer.y * 0.35,
      };

      if (dragRef.current.isDragging) {
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        const totalDist = Math.hypot(
          e.clientX - dragRef.current.startX,
          e.clientY - dragRef.current.startY
        );
        if (totalDist > 4) {
          dragRef.current.moved = true;
        }
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;

        if (stateRef.current.viewMode === 'seat') {
          targetLookRef.current.yaw -= dx * 0.0042;
          targetLookRef.current.pitch = THREE.MathUtils.clamp(
            targetLookRef.current.pitch - dy * 0.0036,
            -0.55,
            0.55
          );
        } else {
          targetOrbitRef.current.yaw = THREE.MathUtils.clamp(
            targetOrbitRef.current.yaw - dx * 0.024,
            -9,
            9
          );
          targetOrbitRef.current.pitch = THREE.MathUtils.clamp(
            targetOrbitRef.current.pitch - dy * 0.022,
            -6,
            6
          );
        }
        return;
      }

      if (stateRef.current.viewMode !== 'seat') {
        raycaster.setFromCamera(pointer, camera);
        const seatMeshes = Array.from(handles.hitMeshToSeatId.keys());
        const hits = raycaster.intersectObjects(seatMeshes, false);
        if (hits.length > 0) {
          const hitSeatId = handles.hitMeshToSeatId.get(hits[0].object) ?? null;
          const seatObj = stateRef.current.seats.find((s) => s.id === hitSeatId);
          if (hitSeatId && seatObj && !seatObj.occupied) {
            renderer.domElement.style.cursor = 'pointer';
            if (stateRef.current.hoveredSeatId !== hitSeatId) {
              callbacksRef.current.onHoverSeat(hitSeatId);
            }
            return;
          }
        }
        if (stateRef.current.hoveredSeatId !== null) {
          callbacksRef.current.onHoverSeat(null);
        }
        renderer.domElement.style.cursor = 'grab';
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const wasClick = !dragRef.current.moved;
      dragRef.current.isDragging = false;
      renderer.domElement.style.cursor = 'grab';

      if (!wasClick || stateRef.current.viewMode === 'seat') return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);

      const seatMeshes = Array.from(handles.hitMeshToSeatId.keys());
      const seatHits = raycaster.intersectObjects(seatMeshes, false);
      if (seatHits.length > 0) {
        const hitSeatId = handles.hitMeshToSeatId.get(seatHits[0].object);
        const seatObj = stateRef.current.seats.find((s) => s.id === hitSeatId);
        if (hitSeatId && seatObj && !seatObj.occupied) {
          callbacksRef.current.onSelectSeat(hitSeatId);
          return;
        }
      }

      if (stateRef.current.viewMode === 'overview') {
        const zoneMeshes = Array.from(handles.cabinHitZones.keys());
        const zoneHits = raycaster.intersectObjects(zoneMeshes, false);
        if (zoneHits.length > 0) {
          const cabinId = handles.cabinHitZones.get(zoneHits[0].object);
          if (cabinId) {
            callbacksRef.current.onSelectCabin(cabinId);
          }
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = Math.sign(e.deltaY) * 1.15;
      if (stateRef.current.viewMode === 'seat') {
        targetOrbitRef.current.zoom = THREE.MathUtils.clamp(
          targetOrbitRef.current.zoom + delta * 2.5,
          -14,
          12
        );
      } else {
        targetOrbitRef.current.zoom = THREE.MathUtils.clamp(
          targetOrbitRef.current.zoom + delta,
          -4.5,
          7.5
        );
      }
    };

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
      cssRenderer.setSize(container.clientWidth, container.clientHeight);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('resize', handleResize);

    let animId = 0;
    const clock = new THREE.Clock();
    let labelTick = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const speedFactor = (stateRef.current.route.liveSpeedKmh / 84) * 22;

      handles.treesGroup.children.forEach((tree) => {
        tree.position.z += dt * speedFactor;
        if (tree.position.z > 95) {
          tree.position.z -= 190;
        }
      });

      handles.streetLightsGroup.children.forEach((pole) => {
        pole.position.z += dt * speedFactor;
        if (pole.position.z > 96) {
          pole.position.z -= 192;
        }
      });

      handles.roadMarkers.forEach((dash) => {
        dash.position.z += dt * speedFactor;
        if (dash.position.z > 95) {
          dash.position.z -= 190;
        }
      });

      handles.cloudsGroup.children.forEach((cluster) => {
        cluster.position.z += dt * 4.2;
        if (cluster.position.z > 82) {
          cluster.position.z -= 164;
        }
      });

      const wheelSpin = dt * (speedFactor / 0.56);
      handles.wheels.forEach((w) => {
        w.rotation.x -= wheelSpin;
      });

      handles.busGroup.position.y = Math.sin(elapsed * 2.1) * 0.015;

      const mouseAlpha = 1 - Math.exp(-11 * dt);
      smoothOrbitRef.current.yaw = THREE.MathUtils.lerp(
        smoothOrbitRef.current.yaw,
        targetOrbitRef.current.yaw,
        mouseAlpha
      );
      smoothOrbitRef.current.pitch = THREE.MathUtils.lerp(
        smoothOrbitRef.current.pitch,
        targetOrbitRef.current.pitch,
        mouseAlpha
      );
      smoothOrbitRef.current.zoom = THREE.MathUtils.lerp(
        smoothOrbitRef.current.zoom,
        targetOrbitRef.current.zoom,
        mouseAlpha
      );

      smoothLookRef.current.yaw = THREE.MathUtils.lerp(
        smoothLookRef.current.yaw,
        targetLookRef.current.yaw,
        mouseAlpha
      );
      smoothLookRef.current.pitch = THREE.MathUtils.lerp(
        smoothLookRef.current.pitch,
        targetLookRef.current.pitch,
        mouseAlpha
      );

      const {
        viewMode: mode,
        activeCabin: cabin,
        focusedSeatId: selId,
        seats: seatList,
      } = stateRef.current;

      let targetFov = 42;
      let dampSpeed = 6.2;

      if (mode === 'overview') {
        const zOff = smoothOrbitRef.current.zoom;
        targetCamPos.set(
          smoothOrbitRef.current.yaw + hoverParallaxRef.current.x,
          Math.max(12, 23.6 + zOff),
          9.6 + smoothOrbitRef.current.pitch + zOff * 0.38 - hoverParallaxRef.current.y
        );
        targetLookAt.set(0, 0.45, 0);
        targetFov = 42;
      } else if (mode === 'cabin' && cabin) {
        const meta = CABIN_META[cabin];
        const worldX = -meta.zCenter;
        const zOff = smoothOrbitRef.current.zoom * 0.6;
        targetCamPos.set(
          worldX + smoothOrbitRef.current.yaw * 0.55 + hoverParallaxRef.current.x * 0.4,
          Math.max(5.5, 9.8 + zOff),
          3.8 + smoothOrbitRef.current.pitch * 0.55 + zOff * 0.35 - hoverParallaxRef.current.y * 0.3
        );
        targetLookAt.set(worldX, 0.65, 0);
        targetFov = 44;
        dampSpeed = 6.8;
      } else if (mode === 'seat' && selId) {
        const seat = seatList.find((s) => s.id === selId);
        if (seat) {
          const localEye = getSeatEyeOffset(seat);
          const worldEye = localEye.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
          worldEye.y += handles.busGroup.position.y;
          targetCamPos.copy(worldEye);

          const totalYaw = seat.yaw + smoothLookRef.current.yaw - Math.PI / 2;
          const pitch = smoothLookRef.current.pitch;
          const forward = new THREE.Vector3(
            -Math.sin(totalYaw) * Math.cos(pitch),
            Math.sin(pitch),
            -Math.cos(totalYaw) * Math.cos(pitch)
          );
          targetLookAt.copy(worldEye).add(forward.multiplyScalar(3.5));
          targetFov = THREE.MathUtils.clamp(58 + smoothOrbitRef.current.zoom, 40, 72);
          dampSpeed = 9.0;
        }
      }

      const alpha = 1 - Math.exp(-dampSpeed * dt);
      currentCamPos.lerp(targetCamPos, alpha);
      currentLookAt.lerp(targetLookAt, alpha);
      currentFov = THREE.MathUtils.lerp(currentFov, targetFov, alpha);

      camera.position.copy(currentCamPos);
      camera.lookAt(currentLookAt);
      if (Math.abs(camera.fov - currentFov) > 0.04) {
        camera.fov = currentFov;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld(true);
      worldGroup.updateMatrixWorld(true);

      handles.roofGroup.visible = currentCamPos.y < 3.6;

      // Always automatically display Kaththi inside the 3D TV screen in Seat POV
      let showCssTv = false;
      if (mode === 'seat' && selId && currentCamPos.y < 3.6) {
        const screenRef = handles.seatScreenRefs.get(selId);
        if (screenRef) {
          screenRef.mesh.getWorldPosition(tvWorldPos);
          screenRef.mesh.getWorldQuaternion(tvWorldQuat);

          tvNormal.set(0, 0, 1).applyQuaternion(tvWorldQuat);
          tvToCam.copy(camera.position).sub(tvWorldPos);
          const dist = tvToCam.length();
          const facing = tvToCam.normalize().dot(tvNormal);

          if (facing > 0.12 && dist < 4.5) {
            showCssTv = true;
            cssObj.position.copy(tvWorldPos).addScaledVector(tvNormal, 0.008);
            cssObj.quaternion.copy(tvWorldQuat);
            cssObj.scale.set(screenRef.width / 800, screenRef.height / 450, 1);
          }
        }
      }
      cssObj.visible = showCssTv;

      renderer.render(scene, camera);
      cssRenderer.render(cssScene, camera);

      labelTick++;
      if (labelTick % 2 === 0 && mode === 'overview') {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const projected: ProjectedLabel[] = (Object.keys(CABIN_META) as CabinId[]).map((id) => {
          const meta = CABIN_META[id];
          const v = new THREE.Vector3(
            meta.labelPos.x,
            meta.labelPos.y,
            meta.labelPos.z
          ).applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
          v.project(camera);
          return {
            id,
            x: (v.x * 0.5 + 0.5) * w,
            y: (-v.y * 0.5 + 0.5) * h,
            visible: v.z < 1,
          };
        });
        setCabinLabels(projected);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      if (container.contains(cssRenderer.domElement)) {
        container.removeChild(cssRenderer.domElement);
      }
    };
  }, []);

  return (
    <div ref={containerRef} className="relative h-full w-full select-none overflow-hidden">
      {viewMode === 'overview' &&
        cabinLabels.map((lbl) => {
          if (!lbl.visible) return null;
          const meta = CABIN_META[lbl.id];
          return (
            <button
              key={lbl.id}
              onClick={() => onSelectCabin(lbl.id)}
              style={{
                transform: `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -50%)`,
              }}
              className="glass-pill group absolute left-0 top-0 z-10 flex items-center gap-2 rounded-full px-3 py-1 text-left transition-colors hover:border-[#7c3aed]"
            >
              <span className="h-2 w-2 rounded-full bg-[#7c3aed] shadow-[0_0_8px_#7c3aed]" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-bold tracking-wider text-[#0f0e17] uppercase">
                  {meta.name}
                </span>
                <span className="font-mono-tech text-[10px] font-bold text-[#7c3aed]">
                  ₹{meta.priceFrom.toLocaleString('en-IN')}
                </span>
              </div>
            </button>
          );
        })}
    </div>
  );
};
