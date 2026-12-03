/**
 * Pointer-following glow for elements with the `spotlight` utility and
 * [data-spotlight]. Writes CSS custom properties through the CSSOM
 * (allowed by the CSP, unlike inline style attributes). Fine pointers only.
 */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.addEventListener(
    'pointermove',
    (event) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>('[data-spotlight]');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--glow-x', `${((event.clientX - rect.left) / rect.width) * 100}%`);
      el.style.setProperty('--glow-y', `${((event.clientY - rect.top) / rect.height) * 100}%`);
    },
    { passive: true },
  );
}
