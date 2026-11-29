import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// Split text into chars and animate
export function splitTextReveal(el, opts = {}) {
  if (!el) return;
  const text = el.textContent;
  el.innerHTML = text.split('').map(c => `<span class="char" style="display:inline-block">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  const chars = el.querySelectorAll('.char');
  gsap.fromTo(chars, { opacity: 0, y: 40, rotationX: -90 }, {
    opacity: 1, y: 0, rotationX: 0, duration: 0.8, stagger: 0.03, ease: 'back.out(1.7)', ...opts,
  });
}

// Magnetic button effect
export function magnetic(el, strength = 0.3) {
  if (!el) return () => {};
  const onMove = (e) => {
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    gsap.to(el, { x: x * strength, y: y * strength, duration: 0.3, ease: 'power2.out' });
  };
  const onLeave = () => gsap.to(el, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)' });
  el.addEventListener('mousemove', onMove);
  el.addEventListener('mouseleave', onLeave);
  return () => { el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseleave', onLeave); };
}

// 3D tilt on hover
export function tilt3D(el, intensity = 15) {
  if (!el) return () => {};
  const onMove = (e) => {
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(el, { rotationY: x * intensity, rotationX: -y * intensity, transformPerspective: 800, duration: 0.4, ease: 'power2.out' });
  };
  const onLeave = () => gsap.to(el, { rotationY: 0, rotationX: 0, duration: 0.6, ease: 'elastic.out(1, 0.6)' });
  el.addEventListener('mousemove', onMove);
  el.addEventListener('mouseleave', onLeave);
  return () => { el.removeEventListener('mousemove', onMove); el.removeEventListener('mouseleave', onLeave); };
}

// Parallax scroll
export function parallax(el, speed = 0.5) {
  if (!el) return;
  gsap.to(el, { yPercent: speed * 100, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
}

// Heavy stagger entrance for a list
export function staggerEntrance(container, itemSelector, opts = {}) {
  if (!container) return;
  const items = container.querySelectorAll(itemSelector);
  gsap.fromTo(items, { opacity: 0, y: 60, rotationX: -15, scale: 0.95 }, {
    opacity: 1, y: 0, rotationX: 0, scale: 1, duration: 0.8, stagger: 0.1, ease: 'power3.out',
    scrollTrigger: { trigger: container, start: 'top 80%' }, ...opts,
  });
}