import { Transaction } from "sequelize";
import { sequelize } from "../models/db.js";
import { Product } from "../models/productModel.js";
import { Sale, SaleItem } from "../models/saleModel.js";
import { User } from "../models/userModel.js";
import { recordInventoryMovement } from "../models/inventoryMovementModel.js";

const money = (amount) => Number(amount || 0).toFixed(2);

export const createSale = async (req, res) => {
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  const paymentMethod = String(req.body.paymentMethod || "cash");
  const allowedMethods = new Set(["cash", "card", "e-wallet", "bank transfer"]);

  if (!allowedMethods.has(paymentMethod)) {
    req.flash("error_msg", "Choose a valid payment method.");
    return res.redirect("/sales");
  }

  const quantities = new Map();
  for (const item of rawItems) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0 || quantity > 2147483647) {
      req.flash("error_msg", "Each sale item needs a product and a whole-number quantity greater than zero.");
      return res.redirect("/sales");
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }
  if (quantities.size === 0 || quantities.size > 50) {
    req.flash("error_msg", "Add between 1 and 50 distinct products to a sale.");
    return res.redirect("/sales");
  }

  const transaction = await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED });
  try {
    const items = [];
    const stockWarnings = [];
    let totalCents = 0;
    for (const [productId, quantity] of [...quantities].sort((left, right) => left[0] - right[0])) {
      const product = await Product.findByPk(productId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!product || !product.active) throw new Error("A selected product is no longer available.");
      if (quantity > product.stock) throw new Error(`Not enough stock for ${product.name}. Available: ${product.stock}.`);
      const unitPriceCents = Math.round(Number(product.unitPrice) * 100);
      const lineTotalCents = unitPriceCents * quantity;
      totalCents += lineTotalCents;
      if (!Number.isSafeInteger(totalCents) || totalCents > 999999999999) {
        throw new Error("The sale total exceeds the supported amount.");
      }
      items.push({
        product,
        productName: product.name,
        sku: product.sku,
        quantity,
        unitPrice: (unitPriceCents / 100).toFixed(2),
        lineTotal: (lineTotalCents / 100).toFixed(2)
      });
    }

    const sale = await Sale.create({
      cashierId: req.session.userId,
      paymentMethod,
      totalAmount: (totalCents / 100).toFixed(2)
    }, { transaction });
    await SaleItem.bulkCreate(items.map(({ product, ...item }) => ({ ...item, saleId: sale.id, productId: product.id })), { transaction });
    for (const { product, quantity } of items) {
      const quantityBefore = Number(product.stock);
      const remainingStock = quantityBefore - quantity;
      await product.decrement("stock", { by: quantity, transaction });
      await recordInventoryMovement({
        product,
        movementType: "sale",
        quantityBefore,
        quantityAfter: remainingStock,
        saleId: sale.id,
        transaction
      });
      if (remainingStock <= product.reorderLevel) {
        stockWarnings.push({ name: product.name, stock: remainingStock });
      }
    }
    await transaction.commit();
    req.flash("success_msg", `Sale #${sale.id} completed successfully.`);
    if (stockWarnings.length) {
      const alerts = stockWarnings.map(({ name, stock }) =>
        stock === 0 ? `${name} is out of stock` : `${name} is low (${stock} left)`
      );
      req.flash("warning_msg", `Restock alert: ${alerts.join("; ")}.`);
    }
    res.redirect(`/sales/${sale.id}/receipt`);
  } catch (error) {
    await transaction.rollback();
    if (error.name === "SequelizeDatabaseError" || error.name === "SequelizeForeignKeyConstraintError") throw error;
    req.flash("error_msg", error.message);
    res.redirect("/sales");
  }
};

export const receiptPage = async (req, res) => {
  const saleId = Number(req.params.id);
  if (!Number.isInteger(saleId) || saleId <= 0) {
    req.flash("error_msg", "Receipt not found.");
    return res.redirect("/sales");
  }

  const sale = await Sale.findByPk(saleId, {
    include: [
      { model: User, as: "cashier", attributes: ["name"] },
      { model: SaleItem, as: "items", attributes: ["productName", "sku", "quantity", "unitPrice", "lineTotal"] }
    ]
  });
  if (!sale) {
    req.flash("error_msg", "Receipt not found.");
    return res.redirect("/sales");
  }

  res.render("receipt", {
    title: `Receipt #${sale.id} | PawStock`,
    sale: {
      id: sale.id,
      dateFormatted: sale.createdAt.toLocaleString(),
      cashierName: sale.cashier.name,
      paymentMethod: sale.paymentMethod,
      status: sale.status,
      isVoided: sale.status === "voided",
      totalFormatted: money(sale.totalAmount),
      items: sale.items.map((item) => ({
        ...item.get({ plain: true }),
        unitPriceFormatted: money(item.unitPrice),
        lineTotalFormatted: money(item.lineTotal)
      }))
    }
  });
};

export const voidSale = async (req, res) => {
  const saleId = Number(req.params.id);
  if (!Number.isInteger(saleId) || saleId <= 0) {
    req.flash("error_msg", "Sale not found.");
    return res.redirect("/sales");
  }

  const transaction = await sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED });
  try {
    const sale = await Sale.findByPk(saleId, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!sale) {
      await transaction.rollback();
      req.flash("error_msg", "Sale not found.");
      return res.redirect("/sales");
    }
    if (sale.status === "voided") {
      await transaction.rollback();
      req.flash("error_msg", `Sale #${sale.id} has already been voided.`);
      return res.redirect("/sales");
    }

    const items = await SaleItem.findAll({
      where: { saleId: sale.id },
      attributes: ["productId", "productName", "quantity"],
      transaction
    });
    const quantities = new Map();
    for (const item of items) {
      if (!item.productId) throw new Error(`Cannot void sale #${sale.id} because ${item.productName} is no longer linked to inventory.`);
      quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity);
    }

    for (const [productId, quantity] of [...quantities].sort((left, right) => left[0] - right[0])) {
      const product = await Product.findByPk(productId, {
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      if (!product) throw new Error("Cannot restore stock because a sale item is no longer in inventory.");
      const restoredStock = Number(product.stock) + quantity;
      if (!Number.isSafeInteger(restoredStock) || restoredStock > 2147483647) {
        throw new Error(`Cannot void sale #${sale.id} because restoring stock for ${product.name} exceeds the inventory limit.`);
      }
      const quantityBefore = Number(product.stock);
      await product.update({ stock: restoredStock }, { transaction });
      await recordInventoryMovement({
        product,
        movementType: "void",
        quantityBefore,
        quantityAfter: restoredStock,
        saleId: sale.id,
        transaction
      });
    }

    await sale.update({
      status: "voided",
      voidedAt: new Date(),
      voidedByUserId: req.session.userId
    }, { transaction });
    await transaction.commit();
    req.flash("success_msg", `Sale #${sale.id} was voided and its stock was restored.`);
    res.redirect("/sales");
  } catch (error) {
    await transaction.rollback();
    if (error.name === "SequelizeDatabaseError" || error.name === "SequelizeForeignKeyConstraintError") throw error;
    req.flash("error_msg", error.message);
    res.redirect("/sales");
  }
};
