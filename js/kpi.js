(function () {
  const root = document.querySelector("#kpi");
  if (!root) return;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let played = false;

  function paint(node, target, progress) {
    const value = Math.round(target * progress);
    const pad = Number(node.dataset.pad || 0);
    node.textContent = pad ? String(value).padStart(pad, "0") : String(value);
  }

  function run() {
    if (played) return;
    played = true;
    root.querySelectorAll("[data-count]").forEach((node) => {
      const target = Number(node.dataset.count);
      if (reduce) {
        paint(node, target, 1);
        return;
      }
      const started = performance.now();
      const duration = 900;
      function frame(now) {
        const progress = Math.min(1, (now - started) / duration);
        const eased = 1 - (1 - progress) ** 3;
        paint(node, target, eased);
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  if (reduce || !("IntersectionObserver" in window)) {
    run();
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        run();
        observer.disconnect();
      }
    },
    { threshold: 0.45 }
  );
  observer.observe(root);
})();