
import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const DiagnosisLog = sequelize.define("DiagnosisLog", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    consultationId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    diagnosisDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    diagnosis: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    veterinarianName: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    remarks: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "diagnosis_logs",
    timestamps: true
});

export default DiagnosisLog;
