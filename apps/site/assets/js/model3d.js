/* Tap to load 3D viewers.
   Each <figure class="model3d" data-model="…glb"> shows a still render and a
   "View in 3D" button. The viewer script (about 1 MB) and the model download
   only after the tap, so the page stays light for everyone else. */
(function () {
  var SRC = "/assets/vendor/model-viewer/model-viewer.min.js";
  var loading = null;

  function loadViewer() {
    if (window.customElements && customElements.get("model-viewer")) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.type = "module";
      s.src = SRC;
      s.onload = function () { customElements.whenDefined("model-viewer").then(resolve); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return loading;
  }

  function open(fig) {
    var stage = fig.querySelector(".model3d__stage");
    var btn = fig.querySelector(".model3d__load");
    var poster = stage.querySelector("img");
    btn.disabled = true;
    btn.textContent = "Loading 3D…";
    loadViewer().then(function () {
      var mv = document.createElement("model-viewer");
      mv.setAttribute("src", fig.getAttribute("data-model"));
      if (poster) mv.setAttribute("poster", poster.currentSrc || poster.src);
      mv.setAttribute("alt", fig.getAttribute("data-alt") || "3D model");
      mv.setAttribute("camera-controls", "");
      mv.setAttribute("touch-action", "pan-y");
      mv.setAttribute("shadow-intensity", "0.6");
      mv.setAttribute("exposure", "1");
      mv.setAttribute("interaction-prompt", "auto");
      if (fig.hasAttribute("data-orbit")) mv.setAttribute("camera-orbit", fig.getAttribute("data-orbit"));
      mv.addEventListener("load", function () { btn.remove(); }, { once: true });
      mv.addEventListener("error", function () {
        btn.disabled = false;
        btn.textContent = "Could not load, tap to retry";
      });
      stage.innerHTML = "";
      stage.appendChild(mv);
      stage.appendChild(btn);
    }, function () {
      btn.disabled = false;
      btn.textContent = "Could not load, tap to retry";
    });
  }

  document.querySelectorAll(".model3d").forEach(function (fig) {
    var btn = fig.querySelector(".model3d__load");
    if (btn) btn.addEventListener("click", function () { open(fig); });
  });
})();
