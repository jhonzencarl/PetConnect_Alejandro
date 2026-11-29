
import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const Vaccination = sequelize.define("Vaccination", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    patientId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    consultationId: {
        type: DataTypes.INTEGER,
        allowNull: true
    },
    vaccineName: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    vaccinationDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    nextDueDate: {
        type: DataTypes.DATEONLY,
        allowNull: true
    },
    veterinarianName: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    batchNumber: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM("Scheduled", "Completed", "Overdue"),
        allowNull: false,
        defaultValue: "Scheduled"
    },
    remarks: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "vaccinations",
    timestamps: true
});

export default Vaccination;
