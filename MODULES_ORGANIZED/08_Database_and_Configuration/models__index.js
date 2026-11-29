import { sequelize } from "./db.js";
import User from "./User.js";
import Owner from "./Owner.js";
import Patient from "./Patient.js";
import Consultation from "./Consultation.js";
import DiagnosisLog from "./DiagnosisLog.js";
import Treatment from "./Treatment.js";
import Prescription from "./Prescription.js";
import Vaccination from "./Vaccination.js";
import { Appointment } from "./appointmentModel.js";
import { Product } from "./PawProduct.js";
import { Sale, SaleItem } from "./PawSale.js";

Owner.hasMany(Patient, { foreignKey: "ownerId", as: "patients", onDelete: "RESTRICT" });
Patient.belongsTo(Owner, { foreignKey: "ownerId", as: "owner" });
Patient.hasMany(Consultation, { foreignKey: "patientId", onDelete: "CASCADE" });
Consultation.belongsTo(Patient, { foreignKey: "patientId" });
Consultation.hasMany(DiagnosisLog, { foreignKey: "consultationId", onDelete: "CASCADE" });
DiagnosisLog.belongsTo(Consultation, { foreignKey: "consultationId" });
Treatment.belongsTo(Consultation, { foreignKey: "consultationId" });
Prescription.belongsTo(Consultation, { foreignKey: "consultationId" });
Vaccination.belongsTo(Patient, { foreignKey: "patientId" });
Vaccination.belongsTo(Consultation, { foreignKey: "consultationId" });
User.hasMany(Appointment, { foreignKey: "userId", as: "clientAppointments" });
Appointment.belongsTo(User, { foreignKey: "userId", as: "client" });
User.hasMany(Appointment, { foreignKey: "veterinarianId", as: "veterinarianAppointments" });
Appointment.belongsTo(User, { foreignKey: "veterinarianId", as: "veterinarian" });

// PawStock modules use the existing PetCare User and Sequelize connection.
User.hasMany(Sale, { foreignKey: { name: "cashierId", allowNull: false } });
Sale.belongsTo(User, { as: "cashier", foreignKey: "cashierId" });
Sale.hasMany(SaleItem, { as: "items", foreignKey: { name: "saleId", allowNull: false }, onDelete: "CASCADE" });
SaleItem.belongsTo(Sale, { foreignKey: "saleId" });
Product.hasMany(SaleItem, { foreignKey: "productId" });
SaleItem.belongsTo(Product, { foreignKey: "productId", allowNull: true });

export { sequelize, User, Owner, Patient, Consultation, DiagnosisLog, Treatment, Prescription, Vaccination, Appointment, Product, Sale, SaleItem };
