"use client";

import { useEffect, useRef } from "react";

export function WorkSculpture() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;

    const motion = window.matchMedia("(prefers-reduced-motion: no-preference)");
    let disposed = false;
    let release: (() => void) | undefined;

    async function mount() {
      if (!surface || !surface.getContext("webgl2", { alpha: true, antialias: true })) return;
      const THREE = await import("three");
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas: surface, alpha: true, antialias: true });
      renderer.setSize(360, 280, false);
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-2.7, 2.7, 2.1, -2.1, 0.1, 12);
      camera.position.z = 6;
      const geometry = new THREE.TorusKnotGeometry(1.1, 0.4, 144, 20);
      const wire = new THREE.WireframeGeometry(geometry);
      const colors = [];
      const cyan = new THREE.Color("#28dccb");
      const violet = new THREE.Color("#906bff");
      const vertices = wire.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const t = (vertices.getX(i) + 2.1) / 4.2;
        colors.push(...cyan.clone().lerp(violet, t).toArray());
      }
      wire.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      const material = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.52 });
      const knot = new THREE.LineSegments(wire, material);
      knot.rotation.set(0.55, 0.2, -0.25);
      scene.add(knot);
      let visible = false;
      function update() {
        renderer.setAnimationLoop(null);
        renderer.render(scene, camera);
        if (visible && motion.matches && !document.hidden) {
          renderer.setAnimationLoop((time) => {
            knot.rotation.y = 0.2 + time * 0.00025;
            knot.rotation.x = 0.55 + Math.sin(time * 0.0006) * 0.25;
            renderer.render(scene, camera);
          });
        }
      }

      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      observer.observe(surface);
      motion.addEventListener("change", update);
      document.addEventListener("visibilitychange", update);
      release = () => {
        observer.disconnect();
        motion.removeEventListener("change", update);
        document.removeEventListener("visibilitychange", update);
        renderer.setAnimationLoop(null);
        geometry.dispose();
        wire.dispose();
        material.dispose();
        renderer.dispose();
      };
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void mount().catch(() => { surface.hidden = true; });
    });
    observer.observe(surface);
    return () => {
      disposed = true;
      observer.disconnect();
      release?.();
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      width="360"
      height="280"
      className="pointer-events-none absolute top-1/2 right-0 hidden w-[23%] max-w-36 -translate-y-1/2 min-[375px]:block sm:w-32 lg:right-auto lg:left-full lg:ml-4 lg:w-[8.5rem] xl:w-44 xl:max-w-none"
    />
  );
}
