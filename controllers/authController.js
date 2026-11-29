
import bcrypt from "bcrypt";
import { User } from "../models/index.js";

// LOGIN PAGE
export const loginPage = (req, res) => {
  if (req.session.userId) {
    if (req.session.role === "admin") {
      return res.redirect("/admin/dashboard");
    }

    if (req.session.role === "veterinarian") {
      return res.redirect("/veterinarian/dashboard");
    }

    return res.redirect("/client/dashboard");
  }

  res.render("login", {
    title: "PetCare Login",
    error: req.flash ? req.flash("error_msg") : []
  });
};

// LOGIN FUNCTION
export const login = async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    const user = await User.findOne({
      where: { email }
    });

    if (
      !user ||
      user.status !== "active" ||
      !(await bcrypt.compare(password, user.password))
    ) {
      if (req.flash) {
        req.flash("error_msg", "Invalid email or password.");
      }

      return res.status(401).render("login", {
        title: "PetCare Login",
        error: "Invalid email or password."
      });
    }

    // SAVE USER SESSION
    req.session.userId = user.id;
    req.session.role = user.role;

    // REDIRECT BASED ON USER ROLE
    req.session.save((err) => {
      if (err) {
        console.error("Session save error:", err);

        return res.status(500).render("login", {
          title: "PetCare Login",
          error: "Unable to save login session."
        });
      }

      if (user.role === "admin") {
        return res.redirect("/admin/dashboard");
      }

      if (user.role === "veterinarian") {
        return res.redirect("/veterinarian/dashboard");
      }

      return res.redirect("/client/dashboard");
    });

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).render("login", {
      title: "PetCare Login",
      error: "Unable to sign in. Check your database connection."
    });
  }
};

export const postLogin = login;

// REGISTER FUNCTION
export const postRegister = async (req, res) => {
  try {
    const { fullName, name, email, password } = req.body;

    const displayName = (fullName || name || "").trim();
    const normalizedEmail = (email || "").trim().toLowerCase();

    if (
      !displayName ||
      !normalizedEmail ||
      !password ||
      password.length < 8
    ) {
      return res.status(400).render("register", {
        error: "Complete all fields. Password must be at least 8 characters."
      });
    }

    const exists = await User.findOne({
      where: { email: normalizedEmail }
    });

    if (exists) {
      return res.status(409).render("register", {
        error: "Email is already registered."
      });
    }

    // PUBLIC REGISTRATION DEFAULTS TO CLIENT
    await User.create({
      fullName: displayName,
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      role: "client",
      status: "active"
    });

    return res.redirect("/login");

  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).render("register", {
      error: "Unable to register account."
    });
  }
};

// LOGOUT FUNCTION
export const logout = (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.redirect("/login");
  });
};

export const logoutUser = logout;
