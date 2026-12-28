import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * Create a soft radial sprite texture via offscreen canvas (zero external assets).
 */
function createGlowSpriteTexture() {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.28, "rgba(243, 247, 244, 0.85)");
  grad.addColorStop(0.6, "rgba(16, 185, 129, 0.25)");
  grad.addColorStop(1, "rgba(5, 10, 8, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * CaloriX interactive 3D macro-energy orbital ring & luminescent bio-core canvas.
 * - 3 calibrated intersecting macro rings: Protein (#10b981), Carbs (#f59e0b), Fats (#2dd4bf)
 * - Organic breathing core + geodesic telemetry lattice + floating particle shell
 * - Pointer-reactive parallax tilt (fine pointers), clean WebGL disposal, reduced-motion aware
 * - Graceful CSS/SVG fallback if WebGL context cannot be initialized
 */
export default function NutritionOrbCanvas({
  activeMacro = null,
  className = "",
}) {
  const containerRef = useRef(null);
  const activeMacroRef = useRef(activeMacro);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    activeMacroRef.current = activeMacro;
  }, [activeMacro]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const hasFinePointer =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    if (!renderer || !renderer.getContext()) {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 280);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    const canvas = renderer.domElement;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);

    // Track disposable GPU resources
    const geometries = [];
    const materials = [];
    const textures = [];

    const trackGeo = (g) => {
      geometries.push(g);
      return g;
    };
    const trackMat = (m) => {
      materials.push(m);
      return m;
    };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.65);

    // ── Lighting ──────────────────────────────────────────────────
    const ambientLight = new THREE.AmbientLight(0xd9f5e8, 1.05);
    scene.add(ambientLight);

    const emeraldKey = new THREE.PointLight(0x10b981, 6.2, 22);
    emeraldKey.position.set(3.4, 2.8, 4.6);
    scene.add(emeraldKey);

    const amberRim = new THREE.PointLight(0xf59e0b, 4.6, 20);
    amberRim.position.set(-3.8, -2.1, 3.6);
    scene.add(amberRim);

    const tealBack = new THREE.PointLight(0x2dd4bf, 3.2, 18);
    tealBack.position.set(0.2, 3.6, -4.0);
    scene.add(tealBack);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // ── Central Organic Bio-Core ──────────────────────────────────
    const coreGroup = new THREE.Group();
    rootGroup.add(coreGroup);

    // Inner luminous plasma core
    const innerCoreGeo = trackGeo(new THREE.IcosahedronGeometry(0.92, 4));
    const basePositions = new Float32Array(
      innerCoreGeo.attributes.position.array
    );
    const innerCoreMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0c3d2c,
        emissive: 0x10b981,
        emissiveIntensity: 0.72,
        roughness: 0.24,
        metalness: 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.15,
      })
    );
    const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    coreGroup.add(innerCoreMesh);

    // Outer crystalline geodesic wireframe lattice
    const latticeGeo = trackGeo(new THREE.IcosahedronGeometry(1.18, 2));
    const latticeWireGeo = trackGeo(new THREE.WireframeGeometry(latticeGeo));
    const latticeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.42,
      })
    );
    const latticeLines = new THREE.LineSegments(latticeWireGeo, latticeMat);
    coreGroup.add(latticeLines);

    // Glowing radial halo sprite behind core
    const glowTex = createGlowSpriteTexture();
    if (glowTex) {
      textures.push(glowTex);
      const haloMat = trackMat(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0x10b981,
          transparent: true,
          opacity: 0.46,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.scale.set(4.1, 4.1, 1);
      coreGroup.add(haloSprite);
    }

    // ── 3 Intersecting Calibrated Macro Orbital Rings ─────────────
    const ringConfigs = [
      {
        id: "protein",
        radius: 1.92,
        tube: 0.032,
        color: 0x10b981,
        emissive: 0x10b981,
        tiltX: 1.08,
        tiltY: 0.34,
        tiltZ: -0.22,
        speed: 0.52,
        ticks: 48,
      },
      {
        id: "carbs",
        radius: 2.34,
        tube: 0.028,
        color: 0xf59e0b,
        emissive: 0xd97706,
        tiltX: 1.24,
        tiltY: -0.62,
        tiltZ: 0.58,
        speed: -0.39,
        ticks: 56,
      },
      {
        id: "fats",
        radius: 2.74,
        tube: 0.024,
        color: 0x2dd4bf,
        emissive: 0x0d9488,
        tiltX: 0.68,
        tiltY: 0.78,
        tiltZ: -0.45,
        speed: 0.29,
        ticks: 64,
      },
    ];

    const ringNodes = ringConfigs.map((cfg, idx) => {
      const holder = new THREE.Group();
      holder.rotation.set(cfg.tiltX, cfg.tiltY, cfg.tiltZ);
      rootGroup.add(holder);

      const spinner = new THREE.Group();
      holder.add(spinner);

      // Main metallic-emissive torus
      const torusGeo = trackGeo(
        new THREE.TorusGeometry(cfg.radius, cfg.tube * 1.15, 24, 140)
      );
      const torusMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.emissive,
          emissiveIntensity: 0.95,
          roughness: 0.22,
          metalness: 0.5,
          transparent: true,
          opacity: 0.94,
        })
      );
      const torusMesh = new THREE.Mesh(torusGeo, torusMat);
      spinner.add(torusMesh);

      // Subtle hairline calibration ring slightly offset
      const hairlineGeo = trackGeo(
        new THREE.TorusGeometry(cfg.radius + 0.095, 0.006, 8, 120)
      );
      const hairlineMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: 0.24,
        })
      );
      spinner.add(new THREE.Mesh(hairlineGeo, hairlineMat));

      // Calibrated tick dots along the orbit
      const tickPositions = new Float32Array(cfg.ticks * 3);
      for (let i = 0; i < cfg.ticks; i++) {
        const theta = (i / cfg.ticks) * Math.PI * 2;
        tickPositions[i * 3] = Math.cos(theta) * (cfg.radius - 0.09);
        tickPositions[i * 3 + 1] = Math.sin(theta) * (cfg.radius - 0.09);
        tickPositions[i * 3 + 2] = 0;
      }
      const tickGeo = trackGeo(new THREE.BufferGeometry());
      tickGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(tickPositions, 3)
      );
      const tickMat = trackMat(
        new THREE.PointsMaterial({
          color: cfg.color,
          size: 0.042,
          transparent: true,
          opacity: 0.52,
          sizeAttenuation: true,
        })
      );
      spinner.add(new THREE.Points(tickGeo, tickMat));

      // Orbiting satellite sphere + companion glow
      const satGeo = trackGeo(new THREE.SphereGeometry(0.11, 20, 20));
      const satMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf3f7f4,
          emissive: cfg.color,
          emissiveIntensity: 1.5,
          roughness: 0.15,
          metalness: 0.2,
        })
      );
      const satMesh = new THREE.Mesh(satGeo, satMat);
      const initAngle = idx * 2.15 + 0.55;
      satMesh.position.set(
        Math.cos(initAngle) * cfg.radius,
        Math.sin(initAngle) * cfg.radius,
        0
      );
      spinner.add(satMesh);

      if (glowTex) {
        const satGlowMat = trackMat(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: cfg.color,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        const satGlow = new THREE.Sprite(satGlowMat);
        satGlow.scale.set(0.68, 0.68, 1);
        satMesh.add(satGlow);
      }

      return {
        id: cfg.id,
        holder,
        spinner,
        torusMat,
        hairlineMat,
        tickMat,
        satMesh,
        speed: cfg.speed,
        baseEmissive: 0.72,
      };
    });

    // ── Luminescent Floating Data Particle Field ──────────────────
    const particleCount = 240;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x10b981),
      new THREE.Color(0x34d399),
      new THREE.Color(0xf59e0b),
      new THREE.Color(0x2dd4bf),
      new THREE.Color(0xf3f7f4),
    ];

    for (let i = 0; i < particleCount; i++) {
      // Deterministic golden-angle shell distribution for crisp organic balance
      const u = ((i * 0.61803398875) % 1) * 2 - 1;
      const theta = i * 2.3999632297;
      const radius = 1.65 + ((i * 19.37) % 1) * 2.15;
      const sinPhi = Math.sqrt(Math.max(0, 1 - u * u));

      pPositions[i * 3] = radius * sinPhi * Math.cos(theta);
      pPositions[i * 3 + 1] = radius * u * 0.85;
      pPositions[i * 3 + 2] = radius * sinPhi * Math.sin(theta);

      const c = palette[i % palette.length];
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }

    const particlesGeo = trackGeo(new THREE.BufferGeometry());
    particlesGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(pPositions, 3)
    );
    particlesGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));

    const particlesMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.13,
        map: glowTex || undefined,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    const particleField = new THREE.Points(particlesGeo, particlesMat);
    rootGroup.add(particleField);

    // ── Pointer-Reactive Parallax State ───────────────────────────
    const pointer = { targetX: 0, targetY: 0, x: 0, y: 0 };

    const handlePointerMove = (e) => {
      if (!hasFinePointer) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointer.targetX = Math.max(-1, Math.min(1, nx));
      pointer.targetY = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      pointer.targetX = 0;
      pointer.targetY = 0;
    };

    const handleContextLost = (e) => {
      e.preventDefault();
      setWebglFailed(true);
    };

    if (hasFinePointer) {
      window.addEventListener("pointermove", handlePointerMove, {
        passive: true,
      });
      container.addEventListener("pointerleave", handlePointerLeave);
    }
    canvas.addEventListener("webglcontextlost", handleContextLost, false);

    // ── ResizeObserver ────────────────────────────────────────────
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 200);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (prefersReducedMotion) {
          renderer.render(scene, camera);
        }
      }
    });
    resizeObserver.observe(container);

    // ── Render / Animation Loop ───────────────────────────────────
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (dt) => {
      elapsed += dt;

      // Smooth pointer lerping
      pointer.x += (pointer.targetX - pointer.x) * Math.min(1, dt * 4.5);
      pointer.y += (pointer.targetY - pointer.y) * Math.min(1, dt * 4.5);

      rootGroup.rotation.y = elapsed * 0.14 + pointer.x * 0.36;
      rootGroup.rotation.x = Math.sin(elapsed * 0.35) * 0.08 - pointer.y * 0.28;

      // Organic bio-core vertex displacement
      const posAttr = innerCoreGeo.attributes.position;
      const arr = posAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = basePositions[i];
        const by = basePositions[i + 1];
        const bz = basePositions[i + 2];
        const wave =
          Math.sin(bx * 3.1 + elapsed * 1.45) *
          Math.cos(by * 2.7 - elapsed * 1.15) *
          0.052;
        const scale = 1 + wave;
        arr[i] = bx * scale;
        arr[i + 1] = by * scale;
        arr[i + 2] = bz * scale;
      }
      posAttr.needsUpdate = true;
      innerCoreGeo.computeVertexNormals();

      coreGroup.rotation.y = -elapsed * 0.22;
      latticeLines.rotation.z = elapsed * 0.18;

      // Animate orbital rings & react to activeMacro selection
      const currentMacro = activeMacroRef.current;
      for (const node of ringNodes) {
        const isHighlighted = currentMacro === node.id;
        const isDimmed = Boolean(currentMacro) && !isHighlighted;
        const speedMul = isHighlighted ? 1.85 : isDimmed ? 0.55 : 1.0;

        node.spinner.rotation.z += dt * node.speed * speedMul;

        const targetEmissive = isHighlighted ? 1.55 : isDimmed ? 0.25 : 0.75;
        const targetOpacity = isHighlighted ? 1.0 : isDimmed ? 0.32 : 0.9;
        const targetScale = isHighlighted ? 1.045 : 1.0;

        node.torusMat.emissiveIntensity +=
          (targetEmissive - node.torusMat.emissiveIntensity) * 0.1;
        node.torusMat.opacity += (targetOpacity - node.torusMat.opacity) * 0.1;
        node.hairlineMat.opacity +=
          ((isHighlighted ? 0.52 : isDimmed ? 0.08 : 0.24) -
            node.hairlineMat.opacity) *
          0.1;
        node.tickMat.opacity +=
          ((isHighlighted ? 0.92 : isDimmed ? 0.18 : 0.52) -
            node.tickMat.opacity) *
          0.1;

        const nextScale =
          node.holder.scale.x + (targetScale - node.holder.scale.x) * 0.1;
        node.holder.scale.setScalar(nextScale);
      }

      particleField.rotation.y = -elapsed * 0.06;
      particleField.rotation.x = elapsed * 0.025;

      renderer.render(scene, camera);
    };

    // Always paint frame 0 synchronously so the canvas is never blank on mount
    renderFrame(0.55);

    let inViewport = true;
    let tabVisible = document.visibilityState !== "hidden";

    const tick = (now) => {
      if (!inViewport || !tabVisible) {
        rafId = null;
        return;
      }
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt);
    };

    const syncLoop = () => {
      if (prefersReducedMotion) return;
      if (inViewport && tabVisible && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      } else if ((!inViewport || !tabVisible) && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const handleVisibilityChange = () => {
      tabVisible = document.visibilityState !== "hidden";
      syncLoop();
    };

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          inViewport = entries[0]?.isIntersecting ?? true;
          syncLoop();
        },
        { threshold: 0.01 }
      );
      intersectionObserver.observe(container);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    // ── Complete GPU & Listener Cleanup ───────────────────────────
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (intersectionObserver) intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver.disconnect();
      if (hasFinePointer) {
        window.removeEventListener("pointermove", handlePointerMove);
        container.removeEventListener("pointerleave", handlePointerLeave);
      }
      canvas.removeEventListener("webglcontextlost", handleContextLost);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();

      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className={`relative flex items-center justify-center ${className}`}
        aria-hidden="true"
      >
        <div className="relative h-64 w-64 sm:h-72 sm:w-72">
          <div className="absolute inset-0 rounded-full bg-primary-500/15 blur-3xl" />
          <svg
            viewBox="0 0 320 320"
            className="relative h-full w-full"
            fill="none"
          >
            <g className="cx-orb-fallback-ring-1" style={{ transformOrigin: "160px 160px" }}>
              <ellipse
                cx="160"
                cy="160"
                rx="132"
                ry="54"
                transform="rotate(-24 160 160)"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeOpacity="0.85"
              />
              <circle cx="280" cy="108" r="6" fill="#34d399" />
            </g>
            <g className="cx-orb-fallback-ring-2" style={{ transformOrigin: "160px 160px" }}>
              <ellipse
                cx="160"
                cy="160"
                rx="124"
                ry="48"
                transform="rotate(32 160 160)"
                stroke="#f59e0b"
                strokeWidth="2.2"
                strokeOpacity="0.8"
              />
              <circle cx="66" cy="102" r="5.5" fill="#fbbf24" />
            </g>
            <ellipse
              cx="160"
              cy="160"
              rx="108"
              ry="44"
              transform="rotate(86 160 160)"
              stroke="#2dd4bf"
              strokeWidth="1.8"
              strokeOpacity="0.7"
            />
            <circle cx="160" cy="160" r="46" fill="url(#cxFallbackCore)" />
            <defs>
              <radialGradient id="cxFallbackCore" cx="35%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#6ee7b7" />
                <stop offset="55%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#064e3b" />
              </radialGradient>
            </defs>
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full ${className}`}
      aria-label="Interactive 3D CaloriX macronutrient orbital visualization"
      role="img"
    />
  );
}
