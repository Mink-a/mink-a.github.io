/**
 * Marks which Home demo stages are on screen. Slider.astro's CSS pauses every
 * CSS loop inside a stage without `data-inview`; SMIL animations (the
 * architecture pulse) have no CSS switch, so their <svg> timelines are paused here.
 */
let observer: IntersectionObserver | null = null;

function init() {
  observer?.disconnect();
  const stages = document.querySelectorAll<HTMLElement>(".work__stage, .tile__stage");
  if (!stages.length) return;

  observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      target.toggleAttribute("data-inview", isIntersecting);
      for (const svg of target.querySelectorAll<SVGSVGElement>("svg")) {
        if (isIntersecting) svg.unpauseAnimations();
        else svg.pauseAnimations();
      }
    }
  });
  for (const stage of stages) observer.observe(stage);
}

document.addEventListener("astro:page-load", init);
document.addEventListener("astro:before-swap", () => {
  observer?.disconnect();
  observer = null;
});

export {};
