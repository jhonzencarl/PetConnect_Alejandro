import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

export const Product = sequelize.define("Product", {
  name: { type: DataTypes.STRING(120), allowNull: false, validate: { notEmpty: true } },
  sku: { type: DataTypes.STRING(64), allowNull: false, unique: true, validate: { notEmpty: true } },
  category: { type: DataTypes.STRING(80), allowNull: false, defaultValue: "Other" },
  imageUrl: { type: DataTypes.STRING(2048), allowNull: true },
  unitPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false, validate: { min: 0 } },
  stock: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, validate: { min: 0 } },
  reorderLevel: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5, validate: { min: 0 } },
  active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
});

export const ensureProductImageColumn = async () => {
  const queryInterface = sequelize.getQueryInterface();
  const tableName = Product.getTableName();
  const columns = await queryInterface.describeTable(tableName);
  if (!columns.imageUrl) {
    await queryInterface.addColumn(tableName, "imageUrl", {
      type: DataTypes.STRING(2048),
      allowNull: true
    });
  }
};
