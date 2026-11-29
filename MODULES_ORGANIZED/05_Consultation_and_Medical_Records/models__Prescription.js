
import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const Prescription = sequelize.define("Prescription", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    consultationId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    prescriptionDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    medicationName: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    dosage: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    frequency: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    duration: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    instructions: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    veterinarianName: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM("Active", "Completed", "Discontinued"),
        allowNull: false,
        defaultValue: "Active"
    },
    remarks: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "prescriptions",
    timestamps: true
});

export default Prescription;
