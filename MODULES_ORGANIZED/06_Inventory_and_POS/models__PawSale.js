import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

export const Sale = sequelize.define("Sale", {
  totalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, validate: { min: 0 } },
  cashTendered: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, validate: { min: 0 } },
  changeAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, validate: { min: 0 } },
  referenceNumber: { type: DataTypes.STRING(100), allowNull: true },
  status: { type: DataTypes.ENUM("completed", "voided", "refunded"), allowNull: false, defaultValue: "completed" },
  paymentMethod: { type: DataTypes.ENUM("cash", "card", "e-wallet", "bank transfer"), allowNull: false, defaultValue: "cash" }
}, { tableName: "sales", timestamps: true });

export const SaleItem = sequelize.define("SaleItem", {
  productName: { type: DataTypes.STRING(120), allowNull: false },
  sku: { type: DataTypes.STRING(64), allowNull: false },
  quantity: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } },
  unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  lineTotal: { type: DataTypes.DECIMAL(12, 2), allowNull: false }
}, { tableName: "sale_items", timestamps: true });
