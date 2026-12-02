(function () {
  var nodes = document.querySelectorAll("[data-countdown]");
  if (!nodes.length) return;

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function label(node) {
    var end = Date.parse(node.getAttribute("data-countdown"));
    var left = Math.max(0, end - Date.now());
    var total = Math.floor(left / 1000);
    var hours = Math.floor(total / 3600);
    var minutes = Math.floor((total % 3600) / 60);
    var seconds = total % 60;
    node.textContent = pad(hours) + "h:" + pad(minutes) + "m:" + pad(seconds) + "s";
  }

  function tick() {
    nodes.forEach(label);
  }

  tick();
  window.setInterval(tick, 1000);
})();
