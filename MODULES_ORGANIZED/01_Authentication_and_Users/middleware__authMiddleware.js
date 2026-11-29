import { User } from "../models/index.js";
export const isAuthenticated = async (req, res, next) => {
  try {
    if (!req.session.userId) return res.redirect("/login");
    const user = await User.findByPk(req.session.userId);
    if (!user || user.status !== "active") {
      return req.session.destroy(() => res.redirect("/login"));
    }
    req.currentUser = user;
    res.locals.user = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(500).send("Authentication error.");
  }
};
export const allowRoles = (...roles) => (req, res, next) => {
  if (!req.currentUser) return res.redirect("/login");
  if (!roles.includes(req.currentUser.role)) return res.status(403).send("Access denied.");
  next();
};
export const isAdmin = allowRoles("admin");
export const isClient = allowRoles("client");
export const isVeterinarian = allowRoles("admin", "veterinarian");
export const isStaff = allowRoles("admin");
export const isMedicalTeam = allowRoles("admin",  "veterinarian");
