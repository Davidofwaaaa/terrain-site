(function () {
  var root = document.documentElement;

  function apply(theme) {
    var light = theme === "light";
    if (light) root.dataset.theme = "light";
    else delete root.dataset.theme;

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#e8eaf0" : "#000000");

    var buttons = document.querySelectorAll("[data-theme-set]");
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute("data-theme-set") === (light ? "light" : "dark");
      buttons[i].setAttribute("aria-pressed", on ? "true" : "false");
    }

    try {
      localStorage.setItem("terrain-theme", light ? "light" : "dark");
    } catch (error) {}
  }

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-theme-set]");
    if (!button) return;
    apply(button.getAttribute("data-theme-set"));
  });
})();
