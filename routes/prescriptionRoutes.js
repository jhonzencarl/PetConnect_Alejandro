
import express from "express";

import {
    getAllPrescriptions,
    getPrescriptions,
    showAddPrescription,
    createPrescription
} from "../controllers/prescriptionController.js";

import {
    isAuthenticated,
    isVeterinarian
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(isAuthenticated, isVeterinarian);

// MAIN PRESCRIPTION MANAGEMENT PAGE
router.get("/", getAllPrescriptions);

// GLOBAL ADD PRESCRIPTION PAGE
router.get("/create", showAddPrescription);

// SAVE PRESCRIPTION FROM MAIN PAGE
router.post("/", createPrescription);

// CONSULTATION-SPECIFIC PRESCRIPTION RECORDS
router.get(
    "/:consultationId/prescriptions",
    getPrescriptions
);

// CONSULTATION-SPECIFIC ADD PRESCRIPTION PAGE
router.get(
    "/:consultationId/prescriptions/create",
    showAddPrescription
);

// SAVE PRESCRIPTION FOR A SPECIFIC CONSULTATION
router.post(
    "/:consultationId/prescriptions",
    createPrescription
);

export default router;
