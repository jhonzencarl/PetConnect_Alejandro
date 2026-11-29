import express from "express";
import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import patientRoutes from "./patientRoutes.js";
import ownerRoutes from "./ownerRoutes.js";
import consultationRoutes from "./consultationRoutes.js";
import diagnosisLogRoutes from "./diagnosisLogRoutes.js";
import treatmentRoutes from "./treatmentRoutes.js";
import prescriptionRoutes from "./prescriptionRoutes.js";
import vaccinationRoutes from "./vaccinationRoutes.js";
import reportRoutes from "./reportRoutes.js";
import userRoutes from "./userRoutes.js";
import pawStockRoutes from "./pawStockRoutes.js";
import {
    isAuthenticated,
    isClient,
    isAdmin
} from "../middleware/authMiddleware.js";
import { getClientAppointments, bookAppointment, adminAppointments, approveAppointment, rejectAppointment, updateAppointmentStatus } from "../controllers/appointmentController.js";

const router = express.Router();
router.use("/", authRoutes);
router.use("/", dashboardRoutes);
router.use("/patients", patientRoutes);
router.use("/owners", ownerRoutes);
router.use("/consultations", consultationRoutes);
router.use("/consultations", diagnosisLogRoutes);
router.use("/diagnosis-logs", diagnosisLogRoutes);
router.use("/consultations", treatmentRoutes);
router.use("/treatments", treatmentRoutes);
router.use("/consultations", prescriptionRoutes);
router.use("/prescriptions", prescriptionRoutes);
router.use("/vaccinations", vaccinationRoutes);
router.use("/reports", reportRoutes);
router.use("/users", userRoutes);
router.use("/", pawStockRoutes);
router.get("/client/dashboard", isAuthenticated, isClient, getClientAppointments);
router.post("/appointments/book", isAuthenticated, isClient, bookAppointment);
router.get("/admin", (req,res) => res.redirect("/admin/dashboard"));
// Appointment scheduling and approval - Admin only
router.get("/appointments", isAuthenticated, isAdmin, adminAppointments);
router.post("/appointments/:id/approve", isAuthenticated, isAdmin, approveAppointment);
router.post("/appointments/:id/reject", isAuthenticated, isAdmin, rejectAppointment);
router.post("/appointments/:id/status", isAuthenticated, isAdmin, updateAppointmentStatus);
export default router;
