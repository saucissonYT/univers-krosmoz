(function () {
  "use strict";

  const TRANSITION_BG = "/assets/jeux/assets-dle/krosmoz-dle-background.webp";
  let isNavigating = false;

  const shouldHandleClick = (event, link) => {
    if (!link || isNavigating || event.defaultPrevented) return false;
    if (event.button !== 0) return false;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (link.target && link.target !== "_self") return false;
    return Boolean(link.href);
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest(".dle-mode-arrow");
    if (!shouldHandleClick(event, link)) return;

    const targetUrl = link.href;
    event.preventDefault();
    isNavigating = true;

    if (window.CascadeTransition && typeof window.CascadeTransition.run === "function") {
      window.CascadeTransition.run({
        bgImageUrl: TRANSITION_BG,
        viewportCover: true,
        applySwap: () => {
          window.location.href = targetUrl;
        }
      });
      return;
    }

    window.location.href = targetUrl;
  });
})();
