import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

export const Appointment = sequelize.define("Appointment", {
  clientName: { type: DataTypes.STRING(100), allowNull: false },
  petName: { type: DataTypes.STRING(100), allowNull: false },
  serviceType: { type: DataTypes.STRING(100), allowNull: false },
  appointmentDate: { type: DataTypes.DATE, allowNull: false },
  status: {
    type: DataTypes.ENUM("Pending", "Approved", "Rejected", "Completed", "Cancelled", "Active"),
    allowNull: false,
    defaultValue: "Pending"
  },
  notes: { type: DataTypes.TEXT, allowNull: true },
  adminNote: { type: DataTypes.TEXT, allowNull: true },
  userId: { type: DataTypes.INTEGER, allowNull: true },
  veterinarianId: { type: DataTypes.INTEGER, allowNull: true }
}, { tableName: "appointments", timestamps: true });
