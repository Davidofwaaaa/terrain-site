(function () {
  var API = "2026-10";

  var config = {
    domain: "tombseries.myshopify.com",
    token: "",
    products: {
      tomb: "7584411648257",
      scope: "15473379639619",
      pickpocket: "15500979601731",
      goldzone: "15498228597059",
    },
  };

  function shopDomain() {
    return String(config.domain || "")
      .trim()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "");
  }

  function productGid(value) {
    var id = String(value || "").trim();
    if (!id) return "";
    var fromUrl = id.match(/products\/(\d+)/);
    if (fromUrl) return "gid://shopify/Product/" + fromUrl[1];
    if (id.indexOf("gid://shopify/ProductVariant/") === 0) return id;
    if (id.indexOf("gid://shopify/Product/") === 0) return id;
    if (/^\d+$/.test(id)) return "gid://shopify/Product/" + id;
    return "";
  }

  function storefront(shop, query, variables) {
    var headers = { "Content-Type": "application/json" };
    if (config.token) headers["X-Shopify-Storefront-Access-Token"] = config.token;
    return fetch("https://" + shop + "/api/" + API + "/graphql.json", {
      method: "POST",
      headers: headers,
      body: JSON.stringify({ query: query, variables: variables }),
    }).then(function (response) {
      if (!response.ok) {
        throw new Error("Shopify did not accept the cart (" + response.status + ").");
      }
      return response.json();
    }).then(function (payload) {
      if (payload.errors && payload.errors.length) {
        throw new Error(payload.errors[0].message);
      }
      return payload.data;
    });
  }

  function variantFor(shop, gid) {
    if (gid.indexOf("ProductVariant/") !== -1) return Promise.resolve(gid);
    return storefront(
      shop,
      "query ProductVariant($id: ID!) { product(id: $id) { title variants(first: 10) { nodes { id availableForSale } } } }",
      { id: gid }
    ).then(function (data) {
      var product = data && data.product;
      if (!product) {
        throw new Error("Shopify could not find that product. Set it to Active and publish it to the Online Store.");
      }
      var nodes = product.variants.nodes;
      var chosen = nodes.filter(function (node) { return node.availableForSale; })[0] || nodes[0];
      if (!chosen) throw new Error(product.title + " has no purchasable version.");
      return chosen.id;
    });
  }

  function checkout(items) {
    var shop = shopDomain();
    if (!shop) {
      return Promise.reject(new Error("Add your Shopify store domain in js/shopify.js."));
    }

    var missing = [];
    var pending = items.map(function (item) {
      var gid = productGid(config.products[item.id]);
      if (!gid) {
        missing.push(item.title);
        return null;
      }
      return variantFor(shop, gid).then(function (variantId) {
        return { merchandiseId: variantId, quantity: item.qty };
      });
    });

    if (missing.length) {
      return Promise.reject(
        new Error(missing.join(", ") + " still needs the product number from the Shopify address bar.")
      );
    }

    return Promise.all(pending).then(function (lines) {
      return storefront(
        shop,
        "mutation CartCreate($input: CartInput!) { cartCreate(input: $input) { cart { checkoutUrl } userErrors { message } } }",
        { input: { lines: lines } }
      ).then(function (data) {
        var created = data && data.cartCreate;
        var userError = created && created.userErrors && created.userErrors[0];
        if (userError) throw new Error(userError.message);
        var url = created && created.cart && created.cart.checkoutUrl;
        if (!url) throw new Error("Shopify did not return a checkout link.");
        return url;
      });
    });
  }

  function money(amount) {
    var number = Number(amount);
    if (!isFinite(number)) return "";
    var text = number.toFixed(2).replace(".", ",");
    return "€" + text.replace(/,00$/, "");
  }

  var railPages = {
    "tomb-index": "tomb.html",
    scope: "scope.html",
    pickpocket: "pickpocket.html",
    goldzone: "goldzone.html",
    "yale-thesis-atlas-ii": "atlas.html",
  };

  function moreLink(product) {
    var image = product.images && product.images[0] && product.images[0].src;
    if (!image) return null;
    var variants = product.variants || [];
    var available = variants.some(function (variant) { return variant.available; });
    var link = document.createElement("a");
    link.className = "more-item";
    link.href = railPages[product.handle] || "https://shop.terra.in/products/" + product.handle;
    var cover = document.createElement("span");
    cover.className = "cover cover--product";
    cover.insertAdjacentHTML("beforeend", '<svg class="corners" viewBox="0 0 478 626" fill="none" aria-hidden="true"><g transform="translate(0 0)"><g class="c c-tl"><path d="M22 1H10A9 9 0 0 0 1 10"/><path d="M1 22V10A9 9 0 0 1 10 1"/></g></g><g transform="translate(478 0) scale(-1 1)"><g class="c c-tr"><path d="M22 1H10A9 9 0 0 0 1 10"/><path d="M1 22V10A9 9 0 0 1 10 1"/></g></g><g transform="translate(0 626) scale(1 -1)"><g class="c c-bl"><path d="M22 1H10A9 9 0 0 0 1 10"/><path d="M1 22V10A9 9 0 0 1 10 1"/></g></g><g transform="translate(478 626) scale(-1 -1)"><g class="c c-br"><path d="M22 1H10A9 9 0 0 0 1 10"/><path d="M1 22V10A9 9 0 0 1 10 1"/></g></g></svg>');
    var frame = document.createElement("span");
    frame.className = "cover-frame";
    var img = document.createElement("img");
    img.src = image;
    img.alt = "";
    frame.appendChild(img);
    cover.appendChild(frame);
    var caption = document.createElement("span");
    caption.className = "more-caption";
    caption.textContent = available
      ? product.title + ", " + money(variants[0] && variants[0].price)
      : product.title;
    link.appendChild(cover);
    link.appendChild(caption);
    return link;
  }

  function fillRail() {
    var rail = document.querySelector("[data-more]");
    if (!rail) return;
    var current = rail.getAttribute("data-more") || "";
    var shop = shopDomain();
    if (!shop) return;
    fetch("https://" + shop + "/collections/shop/products.json?limit=50")
      .then(function (response) {
        if (!response.ok) throw new Error("rail");
        return response.json();
      })
      .then(function (data) {
        var products = ((data && data.products) || []).filter(function (product) {
          return product.handle && product.handle !== current;
        });
        if (!products.length) return;
        rail.querySelectorAll(".more-item").forEach(function (node) {
          node.remove();
        });
        products.forEach(function (product) {
          var link = moreLink(product);
          if (link) rail.appendChild(link);
        });
      })
      .catch(function () {});
  }

  fillRail();

  window.TerrainShopify = {
    config: config,
    checkout: checkout,
  };
})();
