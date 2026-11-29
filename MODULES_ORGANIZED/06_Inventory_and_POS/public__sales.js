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
  const paymentMethod = document.querySelector("#payment-method");
  const cashTendered = document.querySelector("#cash-tendered");
  const cashTenderedWrap = document.querySelector("#cash-tendered-wrap");
  const referenceWrap = document.querySelector("#reference-wrap");
  const changeLabel = document.querySelector("#sale-change");
  const categoryFilters = document.querySelector("#category-filters");
  const noResults = document.querySelector("#catalog-no-results");
  const productCards = [...productGrid.querySelectorAll(".product-card")];
  const products = new Map(productCards.map((card) => [card.dataset.productId, {
    id: card.dataset.productId,
    name: card.dataset.productName,
    sku: card.dataset.productSku,
    category: card.dataset.productCategory,
    imageUrl: card.dataset.productImage,
    priceCents: Math.round(Number(card.dataset.productPrice) * 100),
    stock: Number(card.dataset.productStock)
  }]));
  const formatMoney = (cents) => `₱${(cents / 100).toFixed(2)}`;
  let selectedCategory = "all";

  const refreshProducts = () => {
    const search = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;
    for (const card of productCards) {
      const product = products.get(card.dataset.productId);
      const matchesSearch = `${product.name} ${product.sku} ${product.category}`.toLowerCase().includes(search);
      const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
      card.hidden = !matchesSearch || !matchesCategory;
      if (!card.hidden) visibleCount++;

      const quantity = cart.get(product.id) || 0;
      const addButton = card.querySelector(".product-add");
      addButton.disabled = quantity >= product.stock;
      addButton.textContent = quantity >= product.stock ? "Stock limit" : quantity ? `＋ Add (${quantity})` : "＋ Add";
      card.querySelector(".product-stock").textContent = quantity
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
    if (cashTendered && changeLabel) { const tendered = Math.round(Number(cashTendered.value || 0) * 100); changeLabel.textContent = formatMoney(Math.max(0, tendered - totalCents)); }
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
  // Most USB barcode scanners type the SKU and finish with Enter.
  searchInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const code = searchInput.value.trim().toLowerCase();
    const match = [...products.values()].find((product) => product.sku.toLowerCase() === code);
    if (!match) { message.textContent = "Barcode/SKU not found in active inventory."; return; }
    const next = (cart.get(match.id) || 0) + 1;
    if (next > match.stock) { message.textContent = `Insufficient stock for ${match.name}.`; return; }
    cart.set(match.id, next);
    message.textContent = `${match.name} added.`;
    searchInput.value = "";
    refreshCart();
  });
  const refreshPaymentFields = () => {
    const cash = paymentMethod.value === "cash";
    cashTenderedWrap.hidden = !cash;
    referenceWrap.hidden = cash;
    cashTendered.required = cash;
    referenceWrap.querySelector("input").required = !cash;
    refreshCart();
  };
  paymentMethod.addEventListener("change", refreshPaymentFields);
  cashTendered.addEventListener("input", refreshCart);

  productGrid.addEventListener("click", (event) => {
    const button = event.target.closest(".product-add");
    if (!button) return;
    const productId = button.closest(".product-card").dataset.productId;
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
    if (paymentMethod.value === "cash") {
      const dueCents = [...cart.entries()].reduce((sum, [id, qty]) => sum + products.get(id).priceCents * qty, 0);
      if (Math.round(Number(cashTendered.value || 0) * 100) < dueCents) {
        event.preventDefault(); message.textContent = "Cash received is less than the amount due."; return;
      }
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

  refreshPaymentFields();
  searchInput.focus();
}

for (const image of document.querySelectorAll(".product-image")) {
  image.addEventListener("error", () => {
    image.hidden = true;
    image.nextElementSibling.hidden = false;
  }, { once: true });
}
