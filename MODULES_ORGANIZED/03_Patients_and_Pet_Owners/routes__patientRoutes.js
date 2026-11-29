
import express from "express";

import {
    getPatients,
    showAddPatient,
    createPatient,
    getPatientDetails,
    showEditPatient,
    updatePatient,
    deletePatient
} from "../controllers/patientController.js";

import {
    isAuthenticated,
    isMedicalTeam
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin, Veterinarian, and Staff can access patient routes
router.use(isAuthenticated, isMedicalTeam);

// Display all patients
router.get("/", getPatients);

// Display registration form
router.get("/create", showAddPatient);

// Save new patient
router.post("/", createPatient);

// View patient details
router.get("/:id", getPatientDetails);

// Display edit form
router.get("/:id/edit", showEditPatient);

// Update patient
router.post("/:id/update", updatePatient);

// Delete patient
router.post("/:id/delete", deletePatient);

export default router;
