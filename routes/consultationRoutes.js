
import express from "express";

import {
    getConsultations,
    showAddConsultation,
    createConsultation,
    getConsultationDetails,
    updateConsultationStatus
} from "../controllers/consultationController.js";

import {
    isAuthenticated,
    isVeterinarian
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(isAuthenticated, isVeterinarian);

router.get("/", getConsultations);
router.get("/create", showAddConsultation);
router.post("/", createConsultation);

router.post("/:id/status", updateConsultationStatus);

router.get("/:id", getConsultationDetails);

export default router;
