const productGrid = document.querySelector("#product-grid");
const cartItems = document.querySelector("#cart-items");
const cartTemplate = document.querySelector("#cart-item-template");
const saleForm = document.querySelector("#sale-form");

if (productGrid && cartItems && cartTemplate && saleForm) {
  const cart = new Map();
  const totalLabel = document.querySelector("#sale-total");
  const countLabel = document.querySelector("#cart-count");
  const completeButton = document.querySelector("#complete-sale");
  const message = document.querySelector("#cart-message");
  const searchInput = document.querySelector("#product-search");
  const categoryFilters = document.querySelector("#category-filters");
  const noResults = document.querySelector("#catalog-no-results");
  const productRows = [...productGrid.querySelectorAll(".pos-product-row")];
  const products = new Map(productRows.map((row) => [row.dataset.productId, {
    id: row.dataset.productId,
    name: row.dataset.productName,
    sku: row.dataset.productSku,
    category: row.dataset.productCategory,
    priceCents: Math.round(Number(row.dataset.productPrice) * 100),
    stock: Number(row.dataset.productStock)
  }]));
  const formatMoney = (cents) => `₱${(cents / 100).toFixed(2)}`;
  let selectedCategory = "all";

  const refreshProducts = () => {
    const search = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;
    for (const row of productRows) {
      const product = products.get(row.dataset.productId);
      const matchesSearch = `${product.name} ${product.sku} ${product.category}`.toLowerCase().includes(search);
      const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
      row.hidden = !matchesSearch || !matchesCategory;
      if (!row.hidden) visibleCount++;

      const quantity = cart.get(product.id) || 0;
      const addButton = row.querySelector(".product-add");
      addButton.disabled = quantity >= product.stock;
      addButton.textContent = quantity >= product.stock ? "Stock limit" : quantity ? `＋ Add (${quantity})` : "＋ Add";
      row.querySelector(".product-stock").textContent = quantity
        ? `${product.stock - quantity} available · ${quantity} in cart`
        : `${product.stock} in stock`;
    }
    noResults.hidden = visibleCount > 0;
  };

  const refreshCart = () => {
    cartItems.replaceChildren();
    let totalCents = 0;
    let itemCount = 0;

    for (const [index, [productId, quantity]] of [...cart.entries()].entries()) {
      const product = products.get(productId);
      const fragment = cartTemplate.content.cloneNode(true);
      const item = fragment.querySelector(".cart-item");
      const image = item.querySelector(".cart-item-image");
      const placeholder = item.querySelector(".cart-item-placeholder");
      const lineTotal = product.priceCents * quantity;

      item.dataset.productId = productId;
      item.querySelector(".cart-item-name").textContent = product.name;
      item.querySelector(".cart-item-price").textContent = `${formatMoney(product.priceCents)} each`;
      item.querySelector(".cart-item-quantity").textContent = String(quantity);
      item.querySelector(".cart-item-total").textContent = formatMoney(lineTotal);
      item.querySelector(".cart-product-id").name = `items[${index}][productId]`;
      item.querySelector(".cart-product-id").value = productId;
      item.querySelector(".cart-product-quantity").name = `items[${index}][quantity]`;
      item.querySelector(".cart-product-quantity").value = String(quantity);

      if (product.imageUrl) {
        image.addEventListener("error", () => {
          image.hidden = true;
          placeholder.hidden = false;
        }, { once: true });
        image.src = product.imageUrl;
        image.hidden = false;
        placeholder.hidden = true;
      }

      cartItems.append(fragment);
      totalCents += lineTotal;
      itemCount += quantity;
    }

    if (cart.size === 0) {
      const empty = document.createElement("div");
      empty.className = "cart-empty";
      empty.innerHTML = '<span class="cart-empty-icon">🛒</span><p>Your cart is empty</p><span>Add a product to get started.</span>';
      cartItems.append(empty);
    }

    totalLabel.textContent = formatMoney(totalCents);
    countLabel.textContent = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
    completeButton.disabled = cart.size === 0;
    refreshProducts();
  };

  const filterButton = (category, label) => {
    const button = document.createElement("button");
    button.className = "category-filter";
    button.type = "button";
    button.dataset.category = category;
    button.textContent = label;
    categoryFilters.append(button);
  };

  for (const category of new Set([...products.values()].map((product) => product.category).filter(Boolean))) {
    filterButton(category, category);
  }

  categoryFilters.addEventListener("click", (event) => {
    const button = event.target.closest(".category-filter");
    if (!button) return;
    selectedCategory = button.dataset.category;
    for (const filter of categoryFilters.querySelectorAll(".category-filter")) {
      filter.classList.toggle("is-active", filter === button);
    }
    refreshProducts();
  });

  searchInput.addEventListener("input", refreshProducts);

  productGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".product-add");
    if (!button) return;
    const productId = button.closest(".pos-product-row").dataset.productId;
    const product = products.get(productId);
    if (!cart.has(productId) && cart.size >= 50) {
      message.textContent = "A sale can include at most 50 different products.";
      return;
    }
    const nextQuantity = (cart.get(productId) || 0) + 1;
    if (nextQuantity > product.stock) return;
    cart.set(productId, nextQuantity);
    message.textContent = "";
    refreshCart();
  });

  cartItems.addEventListener("click", (event) => {
    const item = event.target.closest(".cart-item");
    if (!item) return;
    const productId = item.dataset.productId;
    const quantity = cart.get(productId);
    if (event.target.closest(".cart-remove")) {
      cart.delete(productId);
    } else {
      const changeButton = event.target.closest("[data-cart-change]");
      if (!changeButton) return;
      const nextQuantity = quantity + Number(changeButton.dataset.cartChange);
      if (nextQuantity <= 0) cart.delete(productId);
      else if (nextQuantity <= products.get(productId).stock) cart.set(productId, nextQuantity);
    }
    message.textContent = "";
    refreshCart();
  });

  saleForm.addEventListener("submit", (event) => {
    if (cart.size === 0) {
      event.preventDefault();
      message.textContent = "Add at least one product to the sale.";
      return;
    }
    for (const [productId, quantity] of cart) {
      const product = products.get(productId);
      if (quantity > product.stock) {
        event.preventDefault();
        message.textContent = `Not enough stock for ${product.name}.`;
        return;
      }
    }
  });

  refreshCart();
}

for (const image of document.querySelectorAll(".product-image")) {
  image.addEventListener("error", () => {
    image.hidden = true;
    image.nextElementSibling.hidden = false;
  }, { once: true });
}
