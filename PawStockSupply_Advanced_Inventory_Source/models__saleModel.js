import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";
import { Product } from "./productModel.js";
import { User } from "./userModel.js";

export const Sale = sequelize.define("Sale", {
  totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, validate: { min: 0 } },
  paymentMethod: {
    type: DataTypes.ENUM("cash", "card", "e-wallet", "bank transfer"),
    allowNull: false,
    defaultValue: "cash"
  },
  status: { type: DataTypes.ENUM("completed", "voided"), allowNull: false, defaultValue: "completed" },
  voidedAt: { type: DataTypes.DATE, allowNull: true },
  voidedByUserId: { type: DataTypes.INTEGER, allowNull: true }
});

export const SaleItem = sequelize.define("SaleItem", {
  productName: { type: DataTypes.STRING(120), allowNull: false },
  sku: { type: DataTypes.STRING(64), allowNull: false },
  quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
  unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  lineTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false }
});

User.hasMany(Sale, { foreignKey: { name: "cashierId", allowNull: false } });
Sale.belongsTo(User, { as: "cashier", foreignKey: "cashierId" });
Sale.belongsTo(User, { as: "voidedBy", foreignKey: "voidedByUserId" });
Sale.hasMany(SaleItem, { as: "items", foreignKey: { name: "saleId", allowNull: false }, onDelete: "CASCADE" });
SaleItem.belongsTo(Sale, { foreignKey: "saleId" });
Product.hasMany(SaleItem, { foreignKey: "productId" });
SaleItem.belongsTo(Product, { foreignKey: "productId", allowNull: true });

export const ensureSaleVoidColumns = async () => {
  const queryInterface = sequelize.getQueryInterface();
  const tableName = Sale.getTableName();
  const columns = await queryInterface.describeTable(tableName);
  if (!columns.status) {
    await queryInterface.addColumn(tableName, "status", {
      type: DataTypes.ENUM("completed", "voided"),
      allowNull: false,
      defaultValue: "completed"
    });
  }
  if (!columns.voidedAt) {
    await queryInterface.addColumn(tableName, "voidedAt", {
      type: DataTypes.DATE,
      allowNull: true
    });
  }
  if (!columns.voidedByUserId) {
    await queryInterface.addColumn(tableName, "voidedByUserId", {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: { model: User.getTableName(), key: "id" },
      onDelete: "SET NULL"
    });
  }
};
