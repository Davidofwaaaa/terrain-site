(function () {
  var blocks = [
    "M3.9735 0H0V16.9874H3.9735V0Z",
    "M3.97356 19.2793H5.40316e-05V34.7697H3.97356V19.2793Z",
    "M3.97356 49.1622V38.0095H5.40316e-05V54.9114C2.30785 54.145 3.97356 52.0778 3.97356 49.1622Z",
    "M3.97356 69.6683V58.5156H5.40316e-05V75.4174C2.30785 74.6547 3.97356 72.5838 3.97356 69.6683Z",
    "M3.97356 89.3496V84.6732L5.40316e-05 83.2439V90.7574L3.97356 89.3496Z",
    "M3.97356 98.459H5.40316e-05V103.011H3.97356V98.459Z",
    "M3.97356 111.08V106.561H5.40316e-05V113.418L3.97356 111.08Z",
    "M3.97356 119.791H5.40316e-05V124.04H3.97356V119.791Z",
  ];

  function svg(name) {
    return document.createElementNS("http://www.w3.org/2000/svg", name);
  }

  function mark() {
    var el = svg("svg");
    el.setAttribute("class", "loader-mark");
    el.setAttribute("viewBox", "0 0 124.04 3.97356");
    el.setAttribute("aria-hidden", "true");
    var group = svg("g");
    group.setAttribute("transform", "translate(0 3.97356) rotate(-90)");
    blocks.forEach(function (d) {
      var path = svg("path");
      path.setAttribute("class", "loader-block");
      path.setAttribute("d", d);
      path.setAttribute("fill", "#fff");
      group.appendChild(path);
    });
    el.appendChild(group);
    return el;
  }

  function overlay() {
    var el = document.createElement("span");
    el.className = "loader";
    el.setAttribute("aria-hidden", "true");
    el.appendChild(mark());
    return el;
  }

  function frameOf(img) {
    return img.closest(".gallery .spread, .catalog .cover, .more .cover");
  }

  function finish(frame) {
    var el = frame.querySelector(".loader");
    frame.classList.remove("is-loading");
    if (!el) return;
    el.classList.add("is-leaving");
    window.setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 500);
  }

  function watch(img) {
    if (!img || img.dataset.loadWatch === "1") return;
    if (img.closest(".lightbox, .mark, .cart-panel")) return;
    var frame = frameOf(img);
    if (!frame) return;
    img.dataset.loadWatch = "1";
    if (img.complete) return;

    frame.classList.add("is-loading");
    if (!frame.querySelector(".loader")) frame.appendChild(overlay());

    function done() {
      finish(frame);
    }

    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
    if (img.complete) done();
  }

  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(".gallery .spread img, .catalog .cover img, .more .cover img").forEach(watch);
  }

  scan(document);

  new MutationObserver(function (records) {
    records.forEach(function (record) {
      record.addedNodes.forEach(function (node) {
        if (!node || node.nodeType !== 1) return;
        if (node.matches && node.matches("img")) watch(node);
        scan(node);
      });
    });
  }).observe(document.body, { childList: true, subtree: true });
})();
