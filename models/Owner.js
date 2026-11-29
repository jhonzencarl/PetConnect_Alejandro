import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";
const Owner = sequelize.define("Owner", {
  id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
  ownerName: { type: DataTypes.STRING(100), allowNull: false },
  contactNumber: { type: DataTypes.STRING(30), allowNull: false },
  email: { type: DataTypes.STRING(100), allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: "owners", timestamps: true });
export default Owner;
