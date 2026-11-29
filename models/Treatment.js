
import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const Treatment = sequelize.define("Treatment", {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
    },
    consultationId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    treatmentDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    treatmentName: {
        type: DataTypes.STRING(150),
        allowNull: false
    },
    description: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    veterinarianName: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM("Pending", "Ongoing", "Completed"),
        allowNull: false,
        defaultValue: "Pending"
    },
    remarks: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: "treatments",
    timestamps: true
});

export default Treatment;

