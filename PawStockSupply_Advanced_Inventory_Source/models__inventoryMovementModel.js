import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";
import { Product } from "./productModel.js";

export const InventoryMovement = sequelize.define("InventoryMovement", {
  productId: { type: DataTypes.INTEGER, allowNull: true },
  productName: { type: DataTypes.STRING(120), allowNull: false },
  sku: { type: DataTypes.STRING(64), allowNull: false },
  movementType: {
    type: DataTypes.ENUM("baseline", "sale", "void", "restock", "adjustment"),
    allowNull: false
  },
  quantityBefore: { type: DataTypes.INTEGER, allowNull: false },
  quantityChange: { type: DataTypes.INTEGER, allowNull: false },
  quantityAfter: { type: DataTypes.INTEGER, allowNull: false },
  saleId: { type: DataTypes.INTEGER, allowNull: true }
}, {
  indexes: [
    { fields: ["createdAt"] },
    { fields: ["productId", "createdAt"] }
  ]
});

export const recordInventoryMovement = async ({
  product,
  movementType,
  quantityBefore,
  quantityAfter,
  saleId,
  transaction
}) => {
  const quantityChange = quantityAfter - quantityBefore;
  if (!Number.isSafeInteger(quantityBefore) || !Number.isSafeInteger(quantityAfter) || !Number.isSafeInteger(quantityChange)) {
    throw new Error("Inventory movement quantities must be whole numbers.");
  }
  if (quantityChange === 0) return null;

  return InventoryMovement.create({
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    movementType,
    quantityBefore,
    quantityChange,
    quantityAfter,
    saleId: saleId || null
  }, { transaction });
};

export const ensureInventoryMovementBaselines = async () => {
  const [products, existingBaselines] = await Promise.all([
    Product.findAll({ attributes: ["id", "name", "sku", "stock"] }),
    InventoryMovement.findAll({
      where: { movementType: "baseline" },
      attributes: ["productId"],
      raw: true
    })
  ]);
  const baselineProductIds = new Set(existingBaselines.map((movement) => Number(movement.productId)));
  const baselineRows = products
    .filter((product) => !baselineProductIds.has(product.id))
    .map((product) => ({
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      movementType: "baseline",
      quantityBefore: product.stock,
      quantityChange: 0,
      quantityAfter: product.stock
    }));
  if (baselineRows.length) await InventoryMovement.bulkCreate(baselineRows);
};
