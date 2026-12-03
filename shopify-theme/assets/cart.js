(function () {
  var countNode = document.querySelector("[data-cart-count]");
  var openButton = document.querySelector("[data-cart-open]");
  var panel = document.createElement("div");
  panel.className = "cart-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Cart");
  document.body.append(panel);

  var cart = { item_count: 0, items: [] };

  function formatCount(value) {
    return "( " + value + " )";
  }

  function renderCount() {
    if (countNode) countNode.textContent = formatCount(cart.item_count || 0);
  }

  function openPanel() {
    renderPanel();
    panel.hidden = false;
    panel.getBoundingClientRect();
    panel.classList.add("is-open");
  }

  function closePanel() {
    panel.classList.remove("is-open");
  }

  panel.addEventListener("transitionend", function (event) {
    if (event.propertyName === "transform" && !panel.classList.contains("is-open")) {
      panel.hidden = true;
    }
  });

  function rule() {
    var line = document.createElement("hr");
    line.className = "cart-rule";
    return line;
  }

  function itemImage(item) {
    if (item.featured_image && item.featured_image.url) return item.featured_image.url;
    if (typeof item.image === "string" && item.image) return item.image;
    if (item.image && item.image.url) return item.image.url;
    return "";
  }

  function productLines(title) {
    var text = String(title || "");
    var parts = text.split(" - ");
    var name = parts.length > 1 ? parts.pop() : text;
    var mark = name.indexOf(" [");
    if (mark > 0) {
      return { title: name.slice(0, mark).toUpperCase(), subtitle: name.slice(mark + 1) };
    }
    if (parts.length > 0 && text.indexOf(" - ") !== -1) {
      return { title: name.toUpperCase(), subtitle: parts.join(" - ") };
    }
    return { title: name.toUpperCase(), subtitle: "" };
  }

  function lineTitle(raw) {
    var lines = productLines(raw);
    if (lines.subtitle && lines.subtitle.charAt(0) === "[") return lines.title + " " + lines.subtitle;
    return lines.title;
  }

  function money(cents) {
    var amount = Number(cents) / 100;
    if (!isFinite(amount)) return "";
    var text = amount.toFixed(2).replace(".", ",");
    if (text.slice(-3) === ",00") text = text.slice(0, -3);
    return "€" + text;
  }

  function removeButton(onClick) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "cart-remove";
    button.setAttribute("aria-label", "Remove");
    button.innerHTML = '<svg width="10.7509" height="10.7509" viewBox="0 0 10.7509 10.7509" aria-hidden="true"><path d="M4.80906 0H5.94186V4.80906H10.7509V5.94186H5.94186V10.7509H4.80906V5.94186H0V4.80906H4.80906V0Z" fill="currentColor"/></svg>';
    button.addEventListener("click", onClick);
    return button;
  }

  function renderPanel() {
    var items = cart.items || [];
    var count = cart.item_count || 0;
    panel.replaceChildren();

    var head = document.createElement("div");
    head.className = "cart-head";
    var heading = document.createElement("p");
    heading.className = "cart-title";
    heading.textContent = "cart " + formatCount(count);
    var close = document.createElement("button");
    close.type = "button";
    close.className = "cart-close";
    close.textContent = "Close";
    close.addEventListener("click", closePanel);
    head.append(heading, close);
    panel.append(head, rule());

    var list = document.createElement("div");
    list.className = "cart-items";

    if (!items.length) {
      var empty = document.createElement("p");
      empty.className = "cart-empty";
      empty.textContent = "Empty";
      list.append(empty);
      panel.append(list);
      return;
    }

    items.forEach(function (item) {
      var row = document.createElement("div");
      row.className = "cart-row";

      var line = document.createElement("div");
      line.className = "cart-line";
      var title = document.createElement("p");
      title.className = "cart-name";
      title.textContent = lineTitle(item.product_title || item.title);
      line.append(title, removeButton(function () { change(item.key, 0); }));
      row.append(line);

      var src = itemImage(item);
      if (src) {
        var image = document.createElement("img");
        image.src = src;
        image.alt = "";
        row.append(image);
      } else {
        var blank = document.createElement("span");
        blank.className = "cart-thumb";
        row.append(blank);
      }

      var qtyCol = document.createElement("div");
      var qtyLabel = document.createElement("span");
      qtyLabel.className = "cart-label";
      qtyLabel.textContent = "Qty";
      var qty = document.createElement("div");
      qty.className = "cart-qty";
      var dec = document.createElement("button");
      dec.type = "button";
      dec.setAttribute("aria-label", "Decrease quantity");
      dec.textContent = "−";
      dec.addEventListener("click", function () {
        change(item.key, Math.max(0, item.quantity - 1));
      });
      var value = document.createElement("span");
      value.textContent = String(item.quantity);
      var inc = document.createElement("button");
      inc.type = "button";
      inc.setAttribute("aria-label", "Increase quantity");
      inc.textContent = "+";
      inc.addEventListener("click", function () {
        change(item.key, item.quantity + 1);
      });
      qty.append(dec, value, inc);
      qtyCol.append(qtyLabel, qty);

      var priceCol = document.createElement("div");
      var priceLabel = document.createElement("span");
      priceLabel.className = "cart-label";
      priceLabel.textContent = "Price";
      var price = document.createElement("span");
      price.className = "cart-price";
      price.textContent = money(item.final_price != null ? item.final_price : item.price);
      priceCol.append(priceLabel, price);

      row.append(qtyCol, priceCol);
      list.append(row, rule());
    });
    panel.append(list);

    var foot = document.createElement("div");
    foot.className = "cart-foot";
    var meta = document.createElement("div");
    meta.className = "cart-meta";
    var tally = document.createElement("p");
    tally.textContent = count + (count === 1 ? " item" : " items");
    var keep = document.createElement("button");
    keep.type = "button";
    keep.textContent = "Continue shopping";
    keep.addEventListener("click", closePanel);
    meta.append(tally, keep);
    var checkout = document.createElement("button");
    checkout.type = "button";
    checkout.className = "cart-checkout";
    checkout.textContent = "Checkout";
    checkout.addEventListener("click", function () {
      window.location.href = "/checkout";
    });
    foot.append(meta, checkout);
    panel.append(foot);
  }

  function load() {
    return fetch("/cart.js")
      .then(function (response) { return response.json(); })
      .then(function (data) {
        cart = data;
        renderCount();
        if (!panel.hidden) renderPanel();
      });
  }

  function change(key, quantity) {
    return fetch("/cart/change.js", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: key, quantity: quantity }),
    }).then(function () { return load(); });
  }

  if (openButton) {
    openButton.addEventListener("click", function (event) {
      event.preventDefault();
      if (panel.classList.contains("is-open")) closePanel();
      else load().then(openPanel);
    });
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
      var variant = add.getAttribute("data-variant");
      if (!variant) return;
      var buy = add.closest(".buy");
      var value = buy ? buy.querySelector("[data-qty-value]") : null;
      var qty = value ? parseInt(value.textContent, 10) : 1;
      if (!qty || qty < 1) qty = 1;
      add.disabled = true;
      fetch("/cart/add.js", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ id: Number(variant), quantity: qty }] }),
      })
        .then(function (response) {
          if (!response.ok) throw new Error("This product is not available.");
          return load();
        })
        .then(function () {
          add.disabled = false;
          if (value) value.textContent = "1";
          openPanel();
        })
        .catch(function () {
          add.disabled = false;
        });
    });
  });

  load();
})();

(function () {
  document.querySelectorAll(".specs-label").forEach(function (label) {
    label.setAttribute("role", "button");
    label.tabIndex = 0;
    function toggle() {
      var info = label.closest(".info");
      if (!info || !window.matchMedia("(max-width: 700px)").matches) return;
      var open = info.classList.toggle("is-specs-open");
      label.setAttribute("aria-expanded", open ? "true" : "false");
    }
    label.addEventListener("click", toggle);
    label.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      toggle();
    });
  });
})();
