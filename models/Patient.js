import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const Patient = sequelize.define("Patient", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    patientName: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    species: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    breed: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    sex: {
        type: DataTypes.ENUM("Male", "Female"),
        allowNull: false
    },
    birthDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    color: {
        type: DataTypes.STRING(50),
        allowNull: true
    },
    weight: {
        type: DataTypes.DECIMAL(6, 2),
        allowNull: true
    },

    // New relationship with Owner
    ownerId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },

    // Existing fields retained for compatibility
    ownerName: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    contactNumber: {
        type: DataTypes.STRING(30),
        allowNull: false
    }
}, {
    tableName: "patients",
    timestamps: true
});

export default Patient;