import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { MovieDefinition } from '../lib/mock-data';
import { useReducedMotion } from '../lib/hooks/useReducedMotion';
import { ReelVideoCanvas } from './ReelVideoCanvas';

interface Hero3DProps {
  movie: MovieDefinition;
  fallbackImage?: string;
}

const _pointer = new THREE.Vector2(0, 0);

function drawFrameToScreenCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  movie: MovieDefinition,
  t: number,
  imgCache: Map<string, HTMLImageElement>,
  fallbackImage?: string
) {
  const totalDuration = Math.max(
    1,
    movie.scenes.reduce((acc, s) => acc + (s.duration || 4), 0)
  );
  const currentTime = t % totalDuration;

  let elapsed = 0;
  let activeScene = movie.scenes[0];
  let localTime = 0;
  let sceneIndex = 0;

  for (let i = 0; i < movie.scenes.length; i++) {
    const sc = movie.scenes[i];
    if (currentTime <= elapsed + sc.duration || i === movie.scenes.length - 1) {
      activeScene = sc;
      localTime = Math.max(0, currentTime - elapsed);
      sceneIndex = i;
      break;
    }
    elapsed += sc.duration;
  }

  ctx.fillStyle = activeScene?.background_color || activeScene?.['background-color'] || '#050505';
  ctx.fillRect(0, 0, w, h);
  if (!activeScene) return;

  const progress = Math.min(1, localTime / Math.max(0.1, activeScene.duration));

  for (const el of activeScene.elements) {
    if (el.type === 'image') {
      const src = el.src || fallbackImage;
      const img = src ? imgCache.get(src) : undefined;
      if (img && img.complete && img.naturalWidth > 0) {
        const scale = 1.04 + progress * 0.07;
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const canvasRatio = w / h;
        let dw = w;
        let dh = h;
        if (imgRatio > canvasRatio) {
          dh = h * scale;
          dw = dh * imgRatio;
        } else {
          dw = w * scale;
          dh = dw / imgRatio;
        }
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0B0B0D');
        g.addColorStop(1, '#121216');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }

  const scrim = ctx.createLinearGradient(0, h * 0.4, 0, h);
  scrim.addColorStop(0, 'rgba(5,5,5,0.1)');
  scrim.addColorStop(0.6, 'rgba(5,5,5,0.58)');
  scrim.addColorStop(1, 'rgba(5,5,5,0.94)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(250, 250, 250, 0.72)';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`0${sceneIndex + 1} / 0${movie.scenes.length}`, 26, 44);
  ctx.textAlign = 'right';
  ctx.fillText('60 FPS', w - 26, 44);

  for (const el of activeScene.elements) {
    if (el.type === 'text' && el.text) {
      const elStart = el.start ?? 0;
      const elDur = el.duration ?? activeScene.duration;
      if (localTime < elStart || localTime > elStart + elDur) continue;
      const enter = Math.min(1, (localTime - elStart) / 0.25);
      const eased = 1 - Math.pow(1 - enter, 3);
      ctx.save();
      ctx.globalAlpha = eased;
      const sx = w / 1080;
      const sy = h / 1920;
      const px = (el.position?.x ?? 540) * sx;
      const py = (el.position?.y ?? 1400) * sy + (1 - eased) * 14;
      const fs = Math.round((el.fontSize ?? 64) * sx * 1.15);
      ctx.fillStyle = el.color || '#FAFAFA';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font =
        el.style === 'caption-mono' || fs < 20
          ? `500 ${Math.max(12, fs)}px "JetBrains Mono", monospace`
          : `800 ${Math.max(20, fs)}px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`;
      ctx.fillText(el.text, px, py, w - 44);
      ctx.restore();
    }
  }

  const pct = currentTime / totalDuration;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, h - 4, w, 4);
  ctx.fillStyle = '#D4FF38';
  ctx.fillRect(0, h - 4, w * pct, 4);
}

export function Hero3D({ movie, fallbackImage }: Hero3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = false;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.05, 5.2);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 3-point studio lighting with warm/cool contrast
    const keyLight = new THREE.DirectionalLight(0xfff4e8, 1.8);
    keyLight.position.set(4, 5, 5);
    scene.add(keyLight);

    const hemi = new THREE.HemisphereLight(0xfafafa, 0x050505, 0.85);
    scene.add(hemi);

    const rimLight = new THREE.DirectionalLight(0xd4ff38, 1.15);
    rimLight.position.set(-4, 2, -4);
    scene.add(rimLight);

    // Preload images for screen canvas texture
    const imgCache = new Map<string, HTMLImageElement>();
    const srcs = new Set<string>();
    if (fallbackImage) srcs.add(fallbackImage);
    movie.scenes.forEach((s) => s.elements.forEach((el) => el.src && srcs.add(el.src)));
    srcs.forEach((src) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = src;
      imgCache.set(src, img);
    });

    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = 432;
    screenCanvas.height = 768;
    const screenCtx = screenCanvas.getContext('2d')!;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    // Composite 8-part procedural phone chassis (THREE.Group)
    const phoneGroup = new THREE.Group();
    scene.add(phoneGroup);

    const createRoundedShape = (w: number, h: number, r: number) => {
      const shape = new THREE.Shape();
      const hw = w / 2;
      const hh = h / 2;
      shape.moveTo(-hw + r, -hh);
      shape.lineTo(hw - r, -hh);
      shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
      shape.lineTo(hw, hh - r);
      shape.quadraticCurveTo(hw, hh, hw - r, hh);
      shape.lineTo(-hw + r, hh);
      shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
      shape.lineTo(-hw, -hh + r);
      shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      return shape;
    };

    const titaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b4254,
      metalness: 0.92,
      roughness: 0.22,
      anisotropy: 0.7,
      clearcoat: 0.4,
    });

    const slateBackMat = new THREE.MeshStandardMaterial({
      color: 0x111520,
      metalness: 0.25,
      roughness: 0.65,
    });

    const bezelMat = new THREE.MeshStandardMaterial({
      color: 0x05070c,
      metalness: 0.1,
      roughness: 0.35,
    });

    // 1. Primary Titanium Chassis
    const chassisGeo = new THREE.ExtrudeGeometry(createRoundedShape(1.52, 3.08, 0.22), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    chassisGeo.center();
    const chassisMesh = new THREE.Mesh(chassisGeo, titaniumMat);
    phoneGroup.add(chassisMesh);

    // 2. Matte Backplate
    const backGeo = new THREE.ExtrudeGeometry(createRoundedShape(1.44, 3.0, 0.18), {
      depth: 0.02,
      bevelEnabled: false,
    });
    backGeo.center();
    const backMesh = new THREE.Mesh(backGeo, slateBackMat);
    backMesh.position.z = -0.085;
    phoneGroup.add(backMesh);

    // 3. Front Display Bezel
    const bezelGeo = new THREE.ExtrudeGeometry(createRoundedShape(1.44, 3.0, 0.19), {
      depth: 0.015,
      bevelEnabled: false,
    });
    bezelGeo.center();
    const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
    bezelMesh.position.z = 0.088;
    phoneGroup.add(bezelMesh);

    // 4. Live Reel Screen Plane
    const screenGeo = new THREE.PlaneGeometry(1.34, 2.78);
    const screenMat = new THREE.MeshBasicMaterial({
      map: screenTex,
    });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.z = 0.097;
    phoneGroup.add(screenMesh);

    // 5. Dynamic Island pill on screen top
    const islandGeo = new THREE.ExtrudeGeometry(createRoundedShape(0.36, 0.09, 0.045), {
      depth: 0.004,
      bevelEnabled: false,
    });
    islandGeo.center();
    const islandMesh = new THREE.Mesh(islandGeo, bezelMat);
    islandMesh.position.set(0, 1.24, 0.099);
    phoneGroup.add(islandMesh);

    // 6. Side Action & Power Buttons
    const btnGeo = new THREE.BoxGeometry(0.03, 0.28, 0.05);
    const powerBtn = new THREE.Mesh(btnGeo, titaniumMat);
    powerBtn.position.set(0.78, 0.35, 0);
    phoneGroup.add(powerBtn);

    const volUp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.05), titaniumMat);
    volUp.position.set(-0.78, 0.48, 0);
    phoneGroup.add(volUp);

    const volDown = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.05), titaniumMat);
    volDown.position.set(-0.78, 0.2, 0);
    phoneGroup.add(volDown);

    // 7. Subtle orbiting torus ring accent behind phone
    const haloGeo = new THREE.TorusGeometry(1.85, 0.008, 12, 96);
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xd4ff38,
      emissive: 0xd4ff38,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.8,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.set(0, 0, -0.5);
    haloMesh.rotation.set(0.45, -0.35, 0);
    scene.add(haloMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      drawFrameToScreenCanvas(
        screenCtx,
        screenCanvas.width,
        screenCanvas.height,
        movie,
        elapsed,
        imgCache,
        fallbackImage
      );
      screenTex.needsUpdate = true;

      const targetRotY = -0.24 + _pointer.x * 0.22 + Math.sin(elapsed * 0.7) * 0.06;
      const targetRotX = 0.08 - _pointer.y * 0.14 + Math.cos(elapsed * 0.5) * 0.03;
      const targetPosY = Math.sin(elapsed * 1.1) * 0.08;

      phoneGroup.rotation.y = THREE.MathUtils.damp(phoneGroup.rotation.y, targetRotY, 4.5, delta);
      phoneGroup.rotation.x = THREE.MathUtils.damp(phoneGroup.rotation.x, targetRotX, 4.5, delta);
      phoneGroup.position.y = THREE.MathUtils.damp(phoneGroup.position.y, targetPosY, 4.5, delta);
      haloMesh.rotation.z = elapsed * 0.12;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      chassisGeo.dispose();
      backGeo.dispose();
      bezelGeo.dispose();
      screenGeo.dispose();
      islandGeo.dispose();
      btnGeo.dispose();
      haloGeo.dispose();
      titaniumMat.dispose();
      slateBackMat.dispose();
      bezelMat.dispose();
      screenMat.dispose();
      haloMat.dispose();
      screenTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [movie, fallbackImage, reducedMotion]);

  if (reducedMotion || webglUnavailable) {
    return (
      <div className="relative mx-auto w-[270px] sm:w-[300px] aspect-[9/16] rounded-[34px] border-4 border-[#27272A] bg-[#050505] p-2 shadow-2xl">
        <ReelVideoCanvas
          movie={movie}
          fallbackImage={fallbackImage}
          autoPlay={!reducedMotion}
          showControls={false}
          className="h-full w-full rounded-[26px]"
        />
      </div>
    );
  }

  return (
    <div className="relative h-[460px] sm:h-[520px] lg:h-[560px] w-full flex items-center justify-center">
      <div
        ref={mountRef}
        className="h-full w-full"
        aria-label="3D smartphone previewing deterministic video render"
      />
    </div>
  );
}
