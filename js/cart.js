(function () {
  var KEY = "terrain-cart";

  function read() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return [];
    }
  }

  function write(items) {
    localStorage.setItem(KEY, JSON.stringify(items));
  }

  function count(items) {
    return items.reduce(function (sum, item) {
      return sum + item.qty;
    }, 0);
  }

  function formatCount(value) {
    return "( " + value + " )";
  }

  var countNode = document.querySelector("[data-cart-count]");
  var openButton = document.querySelector("[data-cart-open]");
  var panel = document.createElement("div");
  panel.className = "cart-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Cart");
  document.body.append(panel);

  function renderCount() {
    if (countNode) countNode.textContent = formatCount(count(read()));
  }

  function renderPanel() {
    var items = read();
    panel.replaceChildren();
    var heading = document.createElement("h2");
    heading.textContent = "Cart " + formatCount(count(items));
    panel.append(heading);

    if (!items.length) {
      var empty = document.createElement("p");
      empty.className = "cart-empty";
      empty.textContent = "Empty";
      panel.append(empty);
      return;
    }

    items.forEach(function (item) {
      var line = document.createElement("div");
      line.className = "cart-line";
      var copy = document.createElement("p");
      copy.textContent = item.title + "  × " + item.qty;
      var price = document.createElement("p");
      price.textContent = item.priceLabel;
      var remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.addEventListener("click", function () {
        write(read().filter(function (entry) {
          return entry.id !== item.id;
        }));
        renderCount();
        renderPanel();
      });
      line.append(copy, price, remove);
      panel.append(line);
    });
  }

  if (openButton) {
    openButton.addEventListener("click", function (event) {
      event.preventDefault();
      panel.hidden = !panel.hidden;
      if (!panel.hidden) renderPanel();
    });
  }

  function addItem(id, title, priceLabel, qty) {
    var items = read();
    var existing = items.find(function (item) {
      return item.id === id;
    });
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({
        id: id,
        title: title,
        priceLabel: priceLabel,
        qty: qty,
      });
    }
    write(items);
    renderCount();
    if (!panel.hidden) renderPanel();
  }

  document.querySelectorAll("[data-qty]").forEach(function (qty) {
    var value = qty.querySelector("[data-qty-value]");
    var current = 1;
    qty.querySelector("[data-qty-dec]").addEventListener("click", function () {
      current = Math.max(1, current - 1);
      value.textContent = String(current);
    });
    qty.querySelector("[data-qty-inc]").addEventListener("click", function () {
      current += 1;
      value.textContent = String(current);
    });
  });

  document.querySelectorAll("[data-add]").forEach(function (add) {
    add.addEventListener("click", function (event) {
      event.preventDefault();
      var buy = add.closest(".buy");
      var value = buy ? buy.querySelector("[data-qty-value]") : null;
      var qty = value ? parseInt(value.textContent, 10) : 1;
      if (!qty || qty < 1) qty = 1;
      addItem(
        add.getAttribute("data-id"),
        add.getAttribute("data-title"),
        add.getAttribute("data-price-label"),
        qty
      );
      if (value) value.textContent = "1";
    });
  });

  renderCount();
})();
