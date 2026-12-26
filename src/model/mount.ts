// Starts the 3D model on pages that have one, after the page is readable. Without WebGL, or with
// reduced motion, the still picture behind each scene is shown instead.
let unmount: (() => void) | undefined;
document.addEventListener('astro:page-load', async () => {
  const root = document.querySelector<HTMLElement>('.scene');
  if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const { mountModel } = await import('./stage');
    if (root.isConnected) unmount = mountModel(root);
  } catch (e) {
    console.warn('The 3D model could not start; showing pictures instead.', e);
  }
});
document.addEventListener('astro:before-swap', () => { unmount?.(); unmount = undefined; });
