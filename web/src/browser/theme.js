// Applies the reader's appearance and reference size before the page paints,
// from this browser's own storage (settings.js writes them). A classic script
// in the head, so there is no flash of the wrong theme; it touches nothing
// else and sends nothing anywhere. It also marks a browser that holds a
// reading record (reading.js keeps Today's cards only for one), so Today and
// Progress never show a reader with plans the empty "choose a plan" state
// while their answer is on its way (BUILD.md P29.11; app.css).
(function () {
  try {
    var root = document.documentElement;
    var appearance = localStorage.getItem("dbw.appearance");
    var size = localStorage.getItem("dbw.reference-size");
    if (appearance === "light" || appearance === "dark") {
      root.dataset.theme = appearance;
    }
    if (size === "larger" || size === "largest") {
      root.dataset.referenceSize = size;
    }
    if (localStorage.getItem("dbw.today-ahead")) {
      root.dataset.record = "kept";
    }
  } catch {
    // Storage can be unavailable (private browsing); the defaults apply.
  }
})();
