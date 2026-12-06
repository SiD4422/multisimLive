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
    const revealEls = document.querySelectorAll('.msl-static-page .rv');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '250px 0px' },
    );

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight + 250) {
        el.classList.add('in');
      } else {
        observer.observe(el);
      }
    });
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
    const handleStaticPageClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement;

      const filterBtn = el.closest('.msl-static-page .seg button[data-k]') as HTMLElement | null;
      if (filterBtn) {
        const key = filterBtn.getAttribute('data-k') || 'all';
        filterBtn
          .closest('.seg')
          ?.querySelectorAll('button[data-k]')
          .forEach((btn) => btn.setAttribute('aria-pressed', btn === filterBtn ? 'true' : 'false'));
        document.querySelectorAll('.msl-static-page .vgrid [data-k]').forEach((card) => {
          const cardKeys = (card.getAttribute('data-k') || '').split(/\s+/);
          const visible = key === 'all' || cardKeys.includes(key);
          (card as HTMLElement).style.display = visible ? '' : 'none';
          if (visible) card.classList.add('in');
        });
        return;
      }

      const trigger = el.closest('.msl-static-page .vid, .msl-static-page button[data-src]') as HTMLElement | null;
      if (trigger) {
        e.preventDefault();
        e.stopPropagation();
        const src = trigger.getAttribute('data-src');
        if (src) setVideoSrc(src.startsWith('/') ? src : `/${src}`);
      }
    };
    document.addEventListener('click', handleStaticPageClick);
    return () => document.removeEventListener('click', handleStaticPageClick);
  }, []);

  return { videoSrc, clearVideoSrc: () => setVideoSrc(null) };
}
