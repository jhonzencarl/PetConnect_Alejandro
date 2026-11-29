
import express from "express";

import {
    getAllTreatments,
    getTreatments,
    showAddTreatment,
    createTreatment,
    updateTreatmentStatus
} from "../controllers/treatmentController.js";

import {
    isAuthenticated,
    isVeterinarian
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(isAuthenticated, isVeterinarian);

// MAIN TREATMENT TRACKING PAGE
router.get("/", getAllTreatments);

// GLOBAL ADD TREATMENT PAGE
router.get("/create", showAddTreatment);

// SAVE TREATMENT FROM MAIN PAGE
router.post("/", createTreatment);

// CONSULTATION-SPECIFIC TREATMENTS
router.get(
    "/:consultationId/treatments",
    getTreatments
);

router.get(
    "/:consultationId/treatments/create",
    showAddTreatment
);

router.post(
    "/:consultationId/treatments",
    createTreatment
);

// UPDATE TREATMENT STATUS
router.post(
    "/:consultationId/treatments/:treatmentId/status",
    updateTreatmentStatus
);

export default router;
