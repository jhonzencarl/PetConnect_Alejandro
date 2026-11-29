
import express from "express";

import {
    getReports
} from "../controllers/reportController.js";

import {
    isAuthenticated,
    isVeterinarian
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get(
    "/",
    isAuthenticated,
    isVeterinarian,
    getReports
);

export default router;
