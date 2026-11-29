
import express from "express";

import {
    adminDashboard,
    veterinarianDashboard
} from "../controllers/dashboardController.js";

import {
    isAuthenticated,
    isAdmin,
    allowRoles
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin Dashboard
router.get(
    "/admin/dashboard",
    isAuthenticated,
    isAdmin,
    adminDashboard
);

// Veterinarian Dashboard
router.get(
    "/veterinarian/dashboard",
    isAuthenticated,
    allowRoles("veterinarian"),
    veterinarianDashboard
);

export default router;
