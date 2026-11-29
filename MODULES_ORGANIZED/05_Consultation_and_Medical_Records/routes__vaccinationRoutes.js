
import express from "express";

import {
    getVaccinations,
    getVaccinationSchedule,
    showAddVaccination,
    createVaccination,
    updateVaccinationStatus
} from "../controllers/vaccinationController.js";

import {
    isAuthenticated,
    isVeterinarian
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(isAuthenticated, isVeterinarian);

// Vaccination Schedule
router.get("/schedule", getVaccinationSchedule);

// Display Add Vaccination form
router.get("/create", showAddVaccination);

// Update an existing vaccination's status
router.post("/:id/status", updateVaccinationStatus);

// Display all vaccination records
router.get("/", getVaccinations);

// Save vaccination record
router.post("/", createVaccination);

export default router;
