import { Transaction } from "sequelize";
import { sequelize, Product, Sale, SaleItem, User } from "../models/index.js";

const money = (cents) => (cents / 100).toFixed(2);

export const createSale = async (req, res) => {
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  const paymentMethod = String(req.body.paymentMethod || "cash");
  const allowedMethods = new Set(["cash", "card", "e-wallet", "bank transfer"]);
  const referenceNumber = String(req.body.referenceNumber || "").trim().slice(0, 100);
  if (!allowedMethods.has(paymentMethod)) {
    req.flash("error_msg", "Choose a valid payment method.");
    return res.redirect("/sales");
  }
  if (paymentMethod !== "cash" && !referenceNumber) {
    req.flash("error_msg", "Enter the payment reference/approval number for non-cash payments.");
    return res.redirect("/sales");
  }
  const quantities = new Map();
  for (const item of rawItems) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0 || quantity > 2147483647) {
      req.flash("error_msg", "Each item needs a valid product and whole-number quantity.");
      return res.redirect("/sales");
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }
  if (!quantities.size || quantities.size > 50) {
    req.flash("error_msg", "Add between 1 and 50 distinct products to the sale.");
    return res.redirect("/sales");
  }
  const tenderedCents = Math.round(Number(req.body.cashTendered || 0) * 100);
  if (paymentMethod === "cash" && (!Number.isSafeInteger(tenderedCents) || tenderedCents < 0)) {
    req.flash("error_msg", "Enter a valid cash amount received.");
    return res.redirect("/sales");
  }

  const transaction = await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED });
  try {
    const items = [];
    let totalCents = 0;
    for (const [productId, quantity] of [...quantities].sort((a, b) => a[0] - b[0])) {
      const product = await Product.findByPk(productId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!product || !product.active) throw new Error("A selected product is no longer available.");
      if (quantity > product.stock) throw new Error(`Not enough stock for ${product.name}. Available: ${product.stock}.`);
      const unitCents = Math.round(Number(product.unitPrice) * 100);
      const lineCents = unitCents * quantity;
      totalCents += lineCents;
      if (!Number.isSafeInteger(totalCents) || totalCents > 999999999999) throw new Error("Sale total exceeds supported amount.");
      items.push({ product, productName: product.name, sku: product.sku, quantity, unitPrice: money(unitCents), lineTotal: money(lineCents) });
    }
    if (paymentMethod === "cash" && tenderedCents < totalCents) throw new Error(`Insufficient cash. Amount due is ₱${money(totalCents)}.`);
    const sale = await Sale.create({
      cashierId: req.currentUser.id,
      paymentMethod,
      referenceNumber: paymentMethod === "cash" ? null : referenceNumber,
      totalAmount: money(totalCents),
      cashTendered: paymentMethod === "cash" ? money(tenderedCents) : money(totalCents),
      changeAmount: paymentMethod === "cash" ? money(tenderedCents - totalCents) : "0.00",
      status: "completed"
    }, { transaction });
    await SaleItem.bulkCreate(items.map(({ product, ...item }) => ({ ...item, saleId: sale.id, productId: product.id })), { transaction });
    for (const { product, quantity } of items) await product.decrement("stock", { by: quantity, transaction });
    await transaction.commit();
    return res.redirect(`/sales/${sale.id}/receipt`);
  } catch (error) {
    await transaction.rollback();
    if (error.name === "SequelizeDatabaseError" || error.name === "SequelizeForeignKeyConstraintError") throw error;
    req.flash("error_msg", error.message);
    return res.redirect("/sales");
  }
};

export const receiptPage = async (req, res) => {
  const sale = await Sale.findByPk(req.params.id, {
    include: [
      { model: User, as: "cashier", attributes: ["fullName"] },
      { model: SaleItem, as: "items", attributes: ["productName", "sku", "quantity", "unitPrice", "lineTotal"] }
    ]
  });
  if (!sale) return res.status(404).send("Receipt not found.");
  if (req.currentUser.role !== "admin" && Number(sale.cashierId) !== Number(req.currentUser.id)) return res.status(403).send("You cannot view another cashier's receipt.");
  res.render("sales/receipt", {
    title: `Receipt #${sale.id} | PetCare PawStock`,
    sale: { ...sale.get({ plain: true }), totalFormatted: money(Math.round(Number(sale.totalAmount) * 100)), tenderedFormatted: money(Math.round(Number(sale.cashTendered) * 100)), changeFormatted: money(Math.round(Number(sale.changeAmount) * 100)), dateFormatted: sale.createdAt.toLocaleString("en-PH"), cashierName: sale.cashier?.fullName || "Cashier" }
  });
};
