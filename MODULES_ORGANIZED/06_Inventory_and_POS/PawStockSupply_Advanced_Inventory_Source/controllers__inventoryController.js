import { Op } from "sequelize";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Product } from "../models/productModel.js";
import { Sale, SaleItem } from "../models/saleModel.js";
import { User } from "../models/userModel.js";
import { InventoryMovement, recordInventoryMovement } from "../models/inventoryMovementModel.js";

const productImageDirectory = fileURLToPath(new URL("../public/uploads/", import.meta.url));
const money = (amount) => Number(amount || 0).toFixed(2);
const startOfDay = () => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

export const dashboardPage = async (req, res) => {
  const weekStart = startOfDay();
  weekStart.setDate(weekStart.getDate() - 6);
  const monthStart = startOfDay();
  monthStart.setDate(1);
  const completedSales = { status: "completed" };
  const [productCount, lowStockCount, todaySales, todayRevenue, monthRevenue, recentSales, lowStockProducts, featuredProducts, weeklySales, activeProducts] = await Promise.all([
    Product.count({ where: { active: true } }),
    Product.count({ where: { active: true, stock: { [Op.lte]: Product.sequelize.col("reorderLevel") } } }),
    Sale.count({ where: { ...completedSales, createdAt: { [Op.gte]: startOfDay() } } }),
    Sale.sum("totalAmount", { where: { ...completedSales, createdAt: { [Op.gte]: startOfDay() } } }),
    Sale.sum("totalAmount", { where: { ...completedSales, createdAt: { [Op.gte]: monthStart } } }),
    Sale.findAll({
      where: completedSales,
      include: [{ model: User, as: "cashier", attributes: ["name"] }],
      order: [["createdAt", "DESC"]],
      limit: 6
    }),
    Product.findAll({
      where: { active: true, stock: { [Op.lte]: Product.sequelize.col("reorderLevel") } },
      order: [["stock", "ASC"], ["name", "ASC"]],
      limit: 6
    }),
    Product.findAll({
      where: { active: true, stock: { [Op.gt]: 0 } },
      order: [["createdAt", "DESC"], ["name", "ASC"]],
      limit: 4
    }),
    Sale.findAll({
      where: { ...completedSales, createdAt: { [Op.gte]: weekStart } },
      attributes: ["createdAt", "totalAmount"],
      order: [["createdAt", "ASC"]]
    }),
    Product.findAll({
      where: { active: true },
      attributes: ["category", "stock"]
    })
  ]);
  const dailySales = new Map();
  for (let offset = 0; offset < 7; offset++) {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + offset);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    dailySales.set(key, { date, revenueCents: 0, count: 0 });
  }
  for (const sale of weeklySales) {
    const date = sale.createdAt;
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    const day = dailySales.get(key);
    if (day) {
      day.revenueCents += Math.round(Number(sale.totalAmount) * 100);
      day.count++;
    }
  }
  const salesByDay = [...dailySales.values()].map(({ date, revenueCents, count }) => ({
    label: date.toLocaleDateString("en", { weekday: "short" }),
    dateLabel: date.toLocaleDateString(),
    revenueFormatted: (revenueCents / 100).toFixed(2),
    height: 0,
    count
  }));
  const maxDailyRevenue = Math.max(...salesByDay.map((day) => Number(day.revenueFormatted)), 0);
  for (const day of salesByDay) {
    day.height = maxDailyRevenue ? Math.max(8, Math.round(Number(day.revenueFormatted) / maxDailyRevenue * 100)) : 0;
  }
  const categoryCounts = new Map();
  let totalUnits = 0;
  for (const product of activeProducts) {
    const category = product.category || "Other";
    const current = categoryCounts.get(category) || { name: category, productCount: 0, stock: 0 };
    current.productCount++;
    current.stock += product.stock;
    totalUnits += product.stock;
    categoryCounts.set(category, current);
  }
  const categoryStats = [...categoryCounts.values()]
    .sort((left, right) => right.productCount - left.productCount || left.name.localeCompare(right.name))
    .slice(0, 5)
    .map((category) => ({
      ...category,
      share: productCount ? Math.round(category.productCount / productCount * 100) : 0
    }));

  res.render("dashboard", {
    title: "Overview | PawStock",
    productCount,
    lowStockCount,
    todaySales,
    todayRevenue: money(todayRevenue),
    monthRevenue: money(monthRevenue),
    totalUnits,
    todayDate: new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    weeklySales: salesByDay,
    categoryStats,
    recentSales: recentSales.map((sale) => ({
      ...sale.get({ plain: true }),
      totalFormatted: money(sale.totalAmount),
      dateFormatted: sale.createdAt.toLocaleString()
    })),
    lowStockProducts,
    featuredProducts: featuredProducts.map((product) => ({
      ...product.get({ plain: true }),
      priceFormatted: money(product.unitPrice)
    }))
  });
};

const productInput = (body) => ({
  name: String(body.name || "").trim(),
  sku: String(body.sku || "").trim().toUpperCase(),
  category: String(body.category || "").trim() || "Other",
  imageUrl: String(body.imageUrl || "").trim(),
  unitPrice: Number(body.unitPrice),
  stock: Number(body.stock),
  reorderLevel: Number(body.reorderLevel)
});

const validProduct = (product) =>
  product.name.length > 0 &&
  product.name.length <= 120 &&
  product.sku.length > 0 &&
  product.sku.length <= 64 &&
  product.category.length <= 80 &&
  product.imageUrl.length <= 2048 &&
  (!product.imageUrl ||
    (product.imageUrl.startsWith("/") && !product.imageUrl.startsWith("//")) ||
    /^https:\/\/[^\s]+$/i.test(product.imageUrl)) &&
  Number.isFinite(product.unitPrice) &&
  product.unitPrice >= 0 &&
  product.unitPrice <= 99999999.99 &&
  Number.isInteger(product.stock) &&
  product.stock >= 0 &&
  product.stock <= 2147483647 &&
  Number.isInteger(product.reorderLevel) &&
  product.reorderLevel >= 0 &&
  product.reorderLevel <= 2147483647;

const uploadedImageExtension = (buffer) => {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "jpg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "webp";
  return null;
};

const saveProductImage = async (file) => {
  if (!file) return null;
  const extension = uploadedImageExtension(file.buffer);
  if (!extension) return false;
  const filename = `${randomUUID()}.${extension}`;
  await mkdir(productImageDirectory, { recursive: true });
  await writeFile(path.join(productImageDirectory, filename), file.buffer, { flag: "wx" });
  return `/uploads/${filename}`;
};

const removeProductImage = async (imageUrl) => {
  if (!imageUrl || !/^\/uploads\/[0-9a-f-]+\.(?:jpg|png|webp)$/i.test(imageUrl)) return;
  await unlink(path.join(productImageDirectory, path.basename(imageUrl)));
};

const redirectWithError = (req, res, message) => {
  req.flash("error_msg", message);
  return res.redirect("/products");
};

export const productsPage = async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 100);
  const where = { active: true };
  if (search) {
    where[Op.or] = [
      { name: { [Op.like]: `%${search}%` } },
      { sku: { [Op.like]: `%${search}%` } },
      { category: { [Op.like]: `%${search}%` } }
    ];
  }
  const products = await Product.findAll({ where, order: [["name", "ASC"]] });
  res.render("products", {
    title: "Inventory | PawStock",
    products: products.map((product) => ({
      ...product.get({ plain: true }),
      isLowStock: product.stock <= product.reorderLevel
    })),
    search
  });
};

export const createProduct = async (req, res) => {
  const product = productInput(req.body);
  if (req.file) product.imageUrl = "";
  if (!validProduct(product)) return redirectWithError(req, res, "Check the product details, price, stock and reorder level.");
  const uploadedImageUrl = await saveProductImage(req.file);
  if (uploadedImageUrl === false) return redirectWithError(req, res, "The selected file is not a valid JPEG, PNG, or WebP image.");
  if (uploadedImageUrl) product.imageUrl = uploadedImageUrl;
  let transaction;
  try {
    transaction = await Product.sequelize.transaction();
    const record = await Product.create(product, { transaction });
    await recordInventoryMovement({
      product: record,
      movementType: "restock",
      quantityBefore: 0,
      quantityAfter: record.stock,
      transaction
    });
    await transaction.commit();
    req.flash("success_msg", `${product.name} was added to inventory.`);
  } catch (error) {
    if (transaction && !transaction.finished) await transaction.rollback();
    if (uploadedImageUrl) await removeProductImage(uploadedImageUrl);
    if (error.name === "SequelizeUniqueConstraintError") {
      return redirectWithError(req, res, "That SKU is already in use.");
    }
    throw error;
  }
  res.redirect("/products");
};

export const updateProduct = async (req, res) => {
  const product = productInput(req.body);
  if (req.file) product.imageUrl = "";
  if (!validProduct(product)) return redirectWithError(req, res, "Check the product details, price, stock and reorder level.");
  const uploadedImageUrl = await saveProductImage(req.file);
  if (uploadedImageUrl === false) return redirectWithError(req, res, "The selected file is not a valid JPEG, PNG, or WebP image.");
  if (uploadedImageUrl) product.imageUrl = uploadedImageUrl;
  let transaction;
  try {
    transaction = await Product.sequelize.transaction();
    const record = await Product.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!record || !record.active) {
      await transaction.rollback();
      if (uploadedImageUrl) await removeProductImage(uploadedImageUrl);
      return redirectWithError(req, res, "Product not found.");
    }
    const quantityBefore = Number(record.stock);
    await record.update(product, { transaction });
    await recordInventoryMovement({
      product: record,
      movementType: "adjustment",
      quantityBefore,
      quantityAfter: Number(record.stock),
      transaction
    });
    await transaction.commit();
  } catch (error) {
    if (transaction) await transaction.rollback();
    if (uploadedImageUrl) await removeProductImage(uploadedImageUrl);
    if (error.name === "SequelizeUniqueConstraintError") {
      return redirectWithError(req, res, "That SKU is already in use.");
    }
    throw error;
  }
  req.flash("success_msg", `${product.name} was updated.`);
  res.redirect("/products");
};

export const archiveProduct = async (req, res) => {
  const transaction = await Product.sequelize.transaction();
  let record;
  try {
    record = await Product.findByPk(req.params.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!record || !record.active) {
      await transaction.rollback();
      return redirectWithError(req, res, "Product not found.");
    }
    await record.update({ active: false }, { transaction });
    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
  req.flash("success_msg", `${record.name} was removed from active inventory.`);
  res.redirect("/products");
};

export const salesPage = async (req, res) => {
  const dayStart = startOfDay();
  const [products, sales, dailyMovements] = await Promise.all([
    Product.findAll({ where: { active: true }, order: [["name", "ASC"]] }),
    Sale.findAll({
      include: [
        { model: User, as: "cashier", attributes: ["name"] },
        { model: User, as: "voidedBy", attributes: ["name"], required: false },
        { model: SaleItem, as: "items", attributes: ["productName", "sku", "quantity", "unitPrice", "lineTotal"] }
      ],
      order: [["createdAt", "DESC"], ["id", "DESC"]]
    }),
    InventoryMovement.findAll({
      where: { createdAt: { [Op.gte]: dayStart } },
      attributes: ["productId", "movementType", "quantityChange"],
      order: [["createdAt", "ASC"], ["id", "ASC"]]
    })
  ]);
  const formattedProducts = products.map((product) => ({
    ...product.get({ plain: true }),
    priceFormatted: money(product.unitPrice)
  }));
  const dailyMovementTotals = new Map();
  for (const movement of dailyMovements) {
    if (!movement.productId) continue;
    const totals = dailyMovementTotals.get(movement.productId) || {
      netChange: 0,
      stockIn: 0,
      sold: 0,
      voidReturns: 0,
      adjustments: 0
    };
    totals.netChange += movement.quantityChange;
    if (movement.movementType === "restock" && movement.quantityChange > 0) {
      totals.stockIn += movement.quantityChange;
    } else if (movement.movementType === "sale") {
      totals.sold -= movement.quantityChange;
    } else if (movement.movementType === "void") {
      totals.voidReturns += movement.quantityChange;
    } else if (movement.movementType === "adjustment") {
      totals.adjustments += movement.quantityChange;
    }
    dailyMovementTotals.set(movement.productId, totals);
  }
  const dailyStock = formattedProducts.map((product) => {
    const totals = dailyMovementTotals.get(product.id) || {
      netChange: 0,
      stockIn: 0,
      sold: 0,
      voidReturns: 0,
      adjustments: 0
    };
    return {
      name: product.name,
      sku: product.sku,
      openingStock: Number(product.stock) - totals.netChange,
      stockIn: totals.stockIn,
      sold: totals.sold,
      voidReturns: totals.voidReturns,
      adjustmentsFormatted: totals.adjustments > 0 ? `+${totals.adjustments}` : String(totals.adjustments),
      closingStock: product.stock
    };
  });
  res.render("sales", {
    title: "Sales | PawStock",
    stockDateFormatted: dayStart.toLocaleDateString(),
    dailyStock,
    products: formattedProducts,
    stockAlerts: formattedProducts
      .filter((product) => product.stock <= product.reorderLevel)
      .map((product) => ({
        name: product.name,
        sku: product.sku,
        stock: product.stock,
        isOutOfStock: product.stock === 0,
        reorderLevel: product.reorderLevel
      })),
    saleItems: sales.flatMap((sale) => sale.items.map((item, index) => ({
      saleId: sale.id,
      dateFormatted: sale.createdAt.toLocaleString(),
      cashierName: sale.cashier.name,
      paymentMethod: sale.paymentMethod,
      status: sale.status,
      isVoided: sale.status === "voided",
      canVoid: sale.status !== "voided" && index === 0,
      isFirstItem: index === 0,
      voidDetails: sale.voidedAt
        ? `Voided ${sale.voidedAt.toLocaleString()} by ${sale.voidedBy?.name || "staff"}`
        : "",
      productName: item.productName,
      sku: item.sku,
      quantity: item.quantity,
      unitPriceFormatted: money(item.unitPrice),
      lineTotalFormatted: money(item.lineTotal)
    }))),
    voidHistory: sales
      .filter((sale) => sale.status === "voided")
      .map((sale) => ({
        saleId: sale.id,
        dateFormatted: sale.createdAt.toLocaleString(),
        voidedAtFormatted: sale.voidedAt?.toLocaleString() || "",
        cashierName: sale.cashier.name,
        voidedByName: sale.voidedBy?.name || "Staff",
        paymentMethod: sale.paymentMethod,
        totalFormatted: money(sale.totalAmount),
        items: sale.items.map((item) => ({
          productName: item.productName,
          sku: item.sku,
          quantity: item.quantity,
          lineTotalFormatted: money(item.lineTotal)
        }))
      }))
  });
};
