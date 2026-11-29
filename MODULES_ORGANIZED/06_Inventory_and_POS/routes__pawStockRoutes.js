import express from "express";
import { isAuthenticated, isAdmin, allowRoles } from "../middleware/authMiddleware.js";
import { receiveProductImage } from "../middleware/productImageUpload.js";
import { archiveProduct, createProduct, dashboardPage, productsPage, salesPage, updateProduct } from "../controllers/inventoryController.js";
import { createSale, receiptPage } from "../controllers/salesController.js";

const router = express.Router();
const adminOnly = [isAuthenticated, isAdmin];
const posAccess = [isAuthenticated, allowRoles("admin", "cashier")];

router.get("/inventory/dashboard", ...adminOnly, dashboardPage);
router.get("/products", ...adminOnly, productsPage);
router.post("/products", ...adminOnly, receiveProductImage, createProduct);
router.post("/products/:id/update", ...adminOnly, receiveProductImage, updateProduct);
router.post("/products/:id/archive", ...adminOnly, archiveProduct);
router.get("/sales", ...posAccess, salesPage);
router.post("/sales", ...posAccess, createSale);
router.get("/sales/:id/receipt", ...posAccess, receiptPage);

export default router;
