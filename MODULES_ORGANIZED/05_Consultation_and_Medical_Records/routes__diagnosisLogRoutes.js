
import express from "express";

import {
    getAllDiagnosisLogs,
    getDiagnosisLogs,
    showAddDiagnosisLog,
    createDiagnosisLog
} from "../controllers/diagnosisLogController.js";

import {
    isAuthenticated,
    isVeterinarian
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(isAuthenticated, isVeterinarian);

// MAIN DIAGNOSIS LOGS PAGE
router.get("/", getAllDiagnosisLogs);

// GLOBAL ADD DIAGNOSIS PAGE
router.get("/create", showAddDiagnosisLog);

// SAVE DIAGNOSIS FROM THE MAIN PAGE
router.post("/", createDiagnosisLog);

// CONSULTATION-SPECIFIC DIAGNOSIS LOGS
router.get(
    "/:consultationId/diagnosis-logs",
    getDiagnosisLogs
);

// CONSULTATION-SPECIFIC ADD DIAGNOSIS PAGE
router.get(
    "/:consultationId/diagnosis-logs/create",
    showAddDiagnosisLog
);

// SAVE DIAGNOSIS FOR A SPECIFIC CONSULTATION
router.post(
    "/:consultationId/diagnosis-logs",
    createDiagnosisLog
);

export default router;
