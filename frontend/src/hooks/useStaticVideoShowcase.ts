import { useEffect, useState } from 'react';

/**
 * Shared scroll-reveal, parallax, and `.vid` trigger setup used by static showcase pages.
 */
export function useStaticVideoShowcase(): {
  videoSrc: string | null;
  clearVideoSrc: () => void;
} {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    document.querySelectorAll('.msl-static-page .rv').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sc = document.getElementById('par');
    if (sc && !window.matchMedia('(prefers-reduced-motion:reduce)').matches) {
      let rafId = 0;
      const onScroll = () => {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          sc.style.transform = `translateY(${Math.min(40, window.scrollY * 0.06)}px)`;
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => {
        window.removeEventListener('scroll', onScroll);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }
  }, []);

  useEffect(() => {
    const handleVideoClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('.vid');
      if (target) {
        e.preventDefault();
        e.stopPropagation();
        const src = target.getAttribute('data-src');
        if (src) setVideoSrc('/' + src);
      }
    };
    document.addEventListener('click', handleVideoClick);
    return () => document.removeEventListener('click', handleVideoClick);
  }, []);

  return { videoSrc, clearVideoSrc: () => setVideoSrc(null) };
}
