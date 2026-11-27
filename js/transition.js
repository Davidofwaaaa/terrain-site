(function () {
  var FADE = 450;
  var leaving = false;

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest("a[href]");
    if (!link) return;
    var path = new URL(link.href, window.location.href).pathname;
    if (!/\/products\/[^/]+\.html$/.test(path)) return;

    event.preventDefault();
    if (leaving) return;
    leaving = true;

    var veil = document.createElement("div");
    veil.className = "page-veil";
    document.body.append(veil);
    void veil.offsetWidth;
    veil.classList.add("is-visible");

    window.setTimeout(function () {
      try {
        sessionStorage.setItem("terrain-fade", "1");
      } catch (error) {}
      window.location.href = link.href;
    }, FADE);
  });
})();
