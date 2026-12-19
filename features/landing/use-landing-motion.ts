"use client";

import type { RefObject } from "react";
import { useEffect } from "react";
import { formattingLocale } from "@/lib/utils";

export function useLandingMotion(rootRef: RefObject<HTMLDivElement | null>, locale: string) {
  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([gsapModule, triggerModule]) => {
        if (cancelled) return;
        const gsap = gsapModule.gsap;
        const ScrollTrigger = triggerModule.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);
        const root = rootRef.current;
        if (!root) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const ctx = gsap.context(() => {
          root.querySelectorAll<HTMLElement>("[data-count]").forEach((element) => {
            const target = Number(element.dataset.count) || 0;
            const plain = element.dataset.plain === "1";
            const finalLabel =
              element.dataset.finalLabel ?? element.textContent?.trim() ?? String(target);
            element.dataset.finalLabel = finalLabel;
            const proxy = { value: 0 };
            element.setAttribute("title", finalLabel);
            element.textContent = "0";
            gsap.to(proxy, {
              value: target,
              duration: 1.5,
              ease: "power3.out",
              scrollTrigger: { trigger: element, start: "top 92%", once: true },
              onUpdate: () => {
                const value = Math.round(proxy.value);
                element.textContent = plain
                  ? String(value)
                  : value.toLocaleString(formattingLocale(locale));
              },
            });
          });

          root.querySelectorAll<HTMLElement>(".rv").forEach((element) => {
            gsap.from(element, {
              opacity: 0,
              y: 28,
              duration: 0.9,
              ease: "power3.out",
              immediateRender: false,
              scrollTrigger: { trigger: element, start: "top 92%", once: true },
            });
          });

          root.querySelectorAll<HTMLElement>(".bars").forEach((group) => {
            gsap.from(Array.from(group.querySelectorAll("i")), {
              scaleY: 0,
              transformOrigin: "bottom center",
              duration: 0.7,
              ease: "power3.out",
              stagger: 0.045,
              immediateRender: false,
              scrollTrigger: { trigger: group, start: "top 94%", once: true },
            });
          });

          root.querySelectorAll<SVGCircleElement>(".pring").forEach((circle) => {
            const length = Number.parseFloat(circle.getAttribute("stroke-dasharray") ?? "");
            const offset = Number.parseFloat(circle.getAttribute("stroke-dashoffset") ?? "");
            if (!Number.isFinite(length)) return;
            gsap.fromTo(
              circle,
              { strokeDashoffset: length },
              {
                strokeDashoffset: Number.isFinite(offset) ? offset : 0,
                duration: 1.2,
                ease: "power3.out",
                immediateRender: false,
                scrollTrigger: { trigger: circle, start: "top 95%", once: true },
              },
            );
          });

          root.querySelectorAll<SVGPathElement>(".pline").forEach((path) => {
            const length = path.getTotalLength();
            if (!length) return;
            gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
            gsap.to(path, {
              strokeDashoffset: 0,
              duration: 1.3,
              ease: "power3.out",
              scrollTrigger: { trigger: path, start: "top 95%", once: true },
            });
          });

          const media = gsap.matchMedia();
          media.add("(min-width: 981px)", () => {
            const stage = root.querySelector<HTMLElement>(".panwrap");
            const track = root.querySelector<HTMLElement>(".pantrack");
            if (!stage || !track) return;
            const distance = () => Math.max(0, track.scrollWidth - stage.clientWidth);
            if (!distance()) return;
            stage.classList.add("is-pinned");
            const direction = () => (document.documentElement.dir === "rtl" ? 1 : -1);
            gsap.to(track, {
              x: () => direction() * distance(),
              ease: "none",
              scrollTrigger: {
                trigger: stage,
                start: "top 64px",
                end: () => `+=${distance()}`,
                pin: true,
                anticipatePin: 1,
                scrub: 0.6,
                invalidateOnRefresh: true,
              },
            });
            return () => stage.classList.remove("is-pinned");
          });

          const refresh = () => ScrollTrigger.refresh();
          window.addEventListener("load", refresh);
          if (document.fonts?.ready) {
            void document.fonts.ready.then(() => {
              if (!cancelled) refresh();
            });
          }
          cleanup = () => {
            window.removeEventListener("load", refresh);
            media.revert();
          };
        }, root);
        const previousCleanup = cleanup;
        cleanup = () => {
          previousCleanup?.();
          ctx.revert();
        };
      },
    );
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [locale, rootRef]);
}
