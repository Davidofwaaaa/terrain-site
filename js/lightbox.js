(function () {
  var gallery = document.querySelector("[data-lightbox]");
  if (!gallery) return;

  var variant = gallery.getAttribute("data-lightbox") || "plain";
  var sources = Array.prototype.map.call(gallery.querySelectorAll("img"), function (img) {
    return { src: img.currentSrc || img.src, alt: img.alt };
  });
  if (!sources.length) return;

  var lightbox = document.createElement("div");
  lightbox.className = "lightbox lightbox--" + variant;
  lightbox.hidden = true;
  lightbox.setAttribute("role", "dialog");
  lightbox.setAttribute("aria-modal", "true");
  lightbox.setAttribute("aria-label", "Image preview");

  var frame = document.createElement("div");
  frame.className = "lightbox-frame";

  var script = document.querySelector("script[src*='lightbox.js']");
  var assetRoot = new URL("../", script.src);
  function asset(path) {
    return new URL(path, assetRoot).href;
  }

  var scopeLogo = document.createElement("img");
  scopeLogo.className = "lightbox-logo lightbox-logo--scope";
  scopeLogo.src = asset("images/shop/scope-logo.svg");
  scopeLogo.alt = "";
  scopeLogo.hidden = variant !== "scope";

  var tombLogo = document.createElement("img");
  tombLogo.className = "lightbox-logo lightbox-logo--tomb";
  tombLogo.src = asset("images/shop/tomb-logo.svg");
  tombLogo.alt = "";
  tombLogo.hidden = variant !== "tomb";

  var goldLogo = document.createElement("img");
  goldLogo.className = "lightbox-logo lightbox-logo--goldzone";
  goldLogo.src = asset("images/shop/goldzone-logo.png");
  goldLogo.alt = "";
  goldLogo.hidden = variant !== "goldzone";

  var pickLogo = document.createElement("img");
  pickLogo.className = "lightbox-logo lightbox-logo--pickpocket";
  pickLogo.src = asset("images/shop/pickpocket-logo.svg");
  pickLogo.alt = "";
  pickLogo.hidden = variant !== "pickpocket";

  var photo = document.createElement("img");
  photo.className = "lightbox-photo";
  photo.alt = "";

  var close = document.createElement("button");
  close.className = "lightbox-close";
  close.type = "button";
  close.setAttribute("aria-label", "Close");
  var closeIcon = document.createElement("img");
  closeIcon.src = asset("images/shop/lightbox-close.svg");
  closeIcon.alt = "";
  close.append(closeIcon);

  var count = document.createElement("p");
  count.className = "lightbox-count";

  frame.append(scopeLogo, tombLogo, goldLogo, pickLogo, photo, close, count);
  lightbox.append(frame);
  document.body.append(lightbox);

  var buffer = document.createElement("img");
  buffer.className = "lightbox-photo";
  buffer.alt = "";
  frame.append(buffer);

  var index = 0;
  var scrollY = 0;
  var opener = null;
  var closing = false;
  var showToken = 0;
  var settleTimer = 0;
  var FADE = 1560;

  function fit() {
    var scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    frame.style.setProperty("--lightbox-scale", String(scale));
    frame.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
  }

  function show(next) {
    var total = sources.length;
    index = (next + total) % total;
    var item = sources[index];
    count.textContent = index + 1 + " / " + total;
    var visible = photo.classList.contains("is-current") ? photo : buffer.classList.contains("is-current") ? buffer : null;
    if (!visible) {
      photo.src = item.src;
      photo.alt = item.alt;
      photo.classList.add("is-current");
      return;
    }
    if (visible.getAttribute("src") === item.src) {
      visible.alt = item.alt;
      return;
    }
    var incoming = visible === photo ? buffer : photo;
    var token = ++showToken;
    var applied = false;
    var loader = new Image();
    function apply() {
      if (applied || token !== showToken) return;
      applied = true;
      incoming.src = item.src;
      incoming.alt = item.alt;
      incoming.classList.add("is-current");
      visible.classList.remove("is-current");
    }
    loader.onload = apply;
    loader.src = item.src;
    if (loader.complete && loader.naturalWidth) apply();
  }

  function lockPage() {
    document.body.style.position = "fixed";
    document.body.style.top = "-" + scrollY + "px";
    document.body.style.left = "0";
    document.body.style.right = "0";
  }

  function unlockPage() {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    window.scrollTo(0, scrollY);
    if (opener) opener.focus();
  }

  function open(start, from) {
    opener = from || null;
    closing = false;
    scrollY = window.scrollY;
    show(start);
    fit();
    lightbox.hidden = false;
    lockPage();
    window.clearTimeout(settleTimer);
    lightbox.classList.remove("is-settled");
    void lightbox.offsetWidth;
    lightbox.classList.add("is-open");
    settleTimer = window.setTimeout(function () {
      if (!closing) lightbox.classList.add("is-settled");
    }, 2200);
    close.focus();
  }

  function shut() {
    if (lightbox.hidden || closing) return;
    closing = true;
    window.clearTimeout(settleTimer);
    lightbox.classList.remove("is-settled");
    void lightbox.offsetWidth;
    lightbox.classList.remove("is-open");
    var done = false;
    function finish() {
      if (done || !closing) return;
      done = true;
      lightbox.hidden = true;
      unlockPage();
    }
    window.setTimeout(finish, FADE + 40);
  }

  gallery.addEventListener("click", function (event) {
    var img = event.target.closest("img");
    if (!img || !gallery.contains(img)) return;
    var start = sources.findIndex(function (item) {
      return item.src === (img.currentSrc || img.src);
    });
    if (start < 0) return;
    event.preventDefault();
    open(start, img);
  });

  close.addEventListener("click", function (event) {
    event.stopPropagation();
    shut();
  });

  scopeLogo.draggable = false;
  tombLogo.draggable = false;
  photo.draggable = false;
  buffer.draggable = false;

  lightbox.addEventListener("mousedown", function (event) {
    if (event.target.closest(".lightbox-close")) return;
    event.preventDefault();
  });

  lightbox.addEventListener("mousemove", function (event) {
    lightbox.classList.toggle("is-upper", event.clientY < window.innerHeight / 2);
  });

  lightbox.addEventListener("click", function (event) {
    if (event.target.closest(".lightbox-close")) return;
    if (event.clientY < window.innerHeight / 2) show(index - 1);
    else show(index + 1);
  });

  document.addEventListener("keydown", function (event) {
    if (lightbox.hidden) return;
    if (event.key === "Escape") shut();
    if (event.key === "ArrowUp") show(index - 1);
    if (event.key === "ArrowDown") show(index + 1);
  });

  window.addEventListener("resize", function () {
    if (!lightbox.hidden) fit();
  });
})();
