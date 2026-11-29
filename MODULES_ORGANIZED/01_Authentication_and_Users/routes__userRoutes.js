
import express from "express";

import {
    getUsers,
    showCreateUser,
    createUser,
    showEditUser,
    updateUser,
    deleteUser
} from "../controllers/userController.js";

import {
    isAuthenticated,
    isAdmin
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only Admin can access User Management
router.use(isAuthenticated, isAdmin);

router.get("/", getUsers);

router.get("/create", showCreateUser);

router.post("/", createUser);

router.get("/:id/edit", showEditUser);

router.post("/:id/update", updateUser);

router.post("/:id/delete", deleteUser);

export default router;
