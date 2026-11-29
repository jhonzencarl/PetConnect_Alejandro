import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const Consultation = sequelize.define("Consultation", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    patientId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    consultationDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    chiefComplaint: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    symptoms: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    diagnosis: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    veterinarianName: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    notes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM("Ongoing", "Completed", "Cancelled"),
        allowNull: false,
        defaultValue: "Ongoing"
    }
}, {
    tableName: "consultations",
    timestamps: true
});

export default Consultation;