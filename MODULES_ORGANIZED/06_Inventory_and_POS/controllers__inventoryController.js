import { Op } from "sequelize";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Product } from "../models/index.js";
import { Sale, SaleItem } from "../models/index.js";
import { User } from "../models/index.js";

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
  const [productCount, lowStockCount, todaySales, todayRevenue, recentSales, lowStockProducts, featuredProducts, weeklySales, activeProducts] = await Promise.all([
    Product.count({ where: { active: true } }),
    Product.count({ where: { active: true, stock: { [Op.lte]: Product.sequelize.col("reorderLevel") } } }),
    Sale.count({ where: { createdAt: { [Op.gte]: startOfDay() } } }),
    Sale.sum("totalAmount", { where: { createdAt: { [Op.gte]: startOfDay() } } }),
    Sale.findAll({
      include: [{ model: User, as: "cashier", attributes: ["fullName"] }],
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
      where: { createdAt: { [Op.gte]: weekStart } },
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

  res.render("inventory/dashboard", {
    title: "Inventory Overview | PetCare",
    user: req.currentUser,
    userName: req.currentUser?.fullName || "Admin",
    productCount,
    lowStockCount,
    todaySales,
    todayRevenue: money(todayRevenue),
    totalUnits,
    todayDate: new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    weeklySales: salesByDay,
    categoryStats,
    recentSales: recentSales.map((sale) => ({
      ...sale.get({ plain: true }),
      cashier: { name: sale.cashier?.fullName || "Unknown" },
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
  res.render("inventory/index", {
    title: "Inventory | PetCare",
    user: req.currentUser,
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
  try {
    await Product.create(product);
    req.flash("success_msg", `${product.name} was added to inventory.`);
  } catch (error) {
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
    await record.update(product, { transaction });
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
  const [products, sales] = await Promise.all([
    Product.findAll({ where: { active: true, stock: { [Op.gt]: 0 } }, order: [["name", "ASC"]] }),
    Sale.findAll({
      where: req.currentUser?.role === "cashier" ? { cashierId: req.currentUser.id } : {},
      include: [
        { model: User, as: "cashier", attributes: ["fullName"] },
        { model: SaleItem, as: "items", attributes: ["productName", "sku", "quantity", "unitPrice", "lineTotal"] }
      ],
      order: [["createdAt", "DESC"]],
      limit: 30
    })
  ]);
  res.render("sales/index", {
    title: "Sales | PetCare",
    user: req.currentUser,
    products: products.map((product) => ({ ...product.get({ plain: true }), priceFormatted: money(product.unitPrice) })),
    sales: sales.map((sale) => ({
      ...sale.get({ plain: true }),
      cashier: { name: sale.cashier?.fullName || "Unknown" },
      totalFormatted: money(sale.totalAmount),
      dateFormatted: sale.createdAt.toLocaleString()
    }))
  });
};
