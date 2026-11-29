
import express from "express";

import {
    getOwners,
    showAddOwner,
    createOwner,
    getOwnerDetails,
    showEditOwner,
    updateOwner,
    deleteOwner
} from "../controllers/ownerController.js";

import {
    isAuthenticated,
    isMedicalTeam
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Admin, Veterinarian, and Staff can access owner routes
router.use(isAuthenticated, isMedicalTeam);

// Display all owners
router.get("/", getOwners);

// Show registration form
router.get("/create", showAddOwner);

// Register new owner
router.post("/", createOwner);

// View owner details
router.get("/:id", getOwnerDetails);

// Show edit form
router.get("/:id/edit", showEditOwner);

// Update owner
router.post("/:id/update", updateOwner);

// Delete owner
router.post("/:id/delete", deleteOwner);

export default router;
