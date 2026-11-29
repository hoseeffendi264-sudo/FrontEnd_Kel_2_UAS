"use client";
import { useEffect } from "react";

// Menjalankan halaman HTML/CSS/JS murni (lib/engine.js) di dalam rute Next.js.
export default function Page({ name }) {
  useEffect(() => {
    let off, dead = false;
    (async () => {
      const mod = await import("bootstrap/dist/js/bootstrap.bundle.min.js");
      const { mount } = await import("../lib/engine");
      if (dead) return;
      off = mount(name, () => {
        const el = document.getElementById("heroCarousel");
        if (el) (mod.default || mod).Carousel.getOrCreateInstance(el, { ride: "carousel" });
      });
    })();
    return () => { dead = true; if (off) off(); };
  }, [name]);
  return <div id="app" />;
}
