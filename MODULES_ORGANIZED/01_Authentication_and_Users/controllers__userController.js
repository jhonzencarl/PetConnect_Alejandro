
import bcrypt from "bcrypt";
import { User } from "../models/index.js";

// DISPLAY ALL USERS
export const getUsers = async (req, res) => {
    try {
        const users = await User.findAll({
            order: [["createdAt", "DESC"]]
        });

        res.render("users/index", {
            title: "User Management",
            users
        });

    } catch (error) {
        console.error("Get users error:", error);
        res.status(500).send("Unable to load user accounts.");
    }
};

// DISPLAY CREATE USER FORM
export const showCreateUser = (req, res) => {
    res.render("users/create", {
        title: "Add User"
    });
};

// CREATE USER
export const createUser = async (req, res) => {
    try {
        const { fullName, email, password, role } = req.body;

        if (!fullName || !email || !password || !role) {
            req.flash("error_msg", "Please complete all required fields.");
            return res.redirect("/users/create");
        }

        if (!["admin", "client", "veterinarian", "cashier"].includes(role)) {
            req.flash("error_msg", "Invalid user role.");
            return res.redirect("/users/create");
        }

        if (password.length < 8) {
            req.flash("error_msg", "Password must contain at least 8 characters.");
            return res.redirect("/users/create");
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            where: { email: normalizedEmail }
        });

        if (existingUser) {
            req.flash("error_msg", "This email address is already registered.");
            return res.redirect("/users/create");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await User.create({
            fullName: fullName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role,
            status: "active"
        });

        req.flash("success_msg", "User account created successfully.");
        res.redirect("/users");

    } catch (error) {
        console.error("Create user error:", error);
        req.flash("error_msg", "Unable to create user account.");
        res.redirect("/users/create");
    }
};

// DISPLAY EDIT USER FORM
export const showEditUser = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);

        if (!user) {
            return res.status(404).send("User account not found.");
        }

        res.render("users/edit", {
            title: "Edit User",
            editUser: user
        });

    } catch (error) {
        console.error("Show edit user error:", error);
        res.status(500).send("Unable to load user account.");
    }
};

// UPDATE USER
export const updateUser = async (req, res) => {
    try {
        const { fullName, email, role, status, password } = req.body;

        const user = await User.findByPk(req.params.id);

        if (!user) {
            return res.status(404).send("User account not found.");
        }

        if (!fullName || !email || !role || !status) {
            req.flash("error_msg", "Please complete all required fields.");
            return res.redirect(`/users/${user.id}/edit`);
        }

        if (!["admin", "client", "veterinarian", "cashier"].includes(role)) {
            req.flash("error_msg", "Invalid user role.");
            return res.redirect(`/users/${user.id}/edit`);
        }

        if (!["active", "inactive"].includes(status)) {
            req.flash("error_msg", "Invalid account status.");
            return res.redirect(`/users/${user.id}/edit`);
        }

        if (Number(user.id) === Number(req.currentUser.id) &&
            (role !== "admin" || status !== "active")) {
            req.flash("error_msg", "You cannot remove your own admin access or deactivate your account.");
            return res.redirect(`/users/${user.id}/edit`);
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            where: { email: normalizedEmail }
        });

        if (existingUser && Number(existingUser.id) !== Number(user.id)) {
            req.flash("error_msg", "This email address is already used by another account.");
            return res.redirect(`/users/${user.id}/edit`);
        }

        const updateData = {
            fullName: fullName.trim(),
            email: normalizedEmail,
            role,
            status
        };

        if (password && password.trim() !== "") {
            if (password.length < 8) {
                req.flash("error_msg", "New password must contain at least 8 characters.");
                return res.redirect(`/users/${user.id}/edit`);
            }

            updateData.password = await bcrypt.hash(password, 10);
        }

        await user.update(updateData);

        req.flash("success_msg", "User account updated successfully.");
        res.redirect("/users");

    } catch (error) {
        console.error("Update user error:", error);
        req.flash("error_msg", "Unable to update user account.");
        res.redirect("/users");
    }
};

// DELETE USER
export const deleteUser = async (req, res) => {
    try {
        const user = await User.findByPk(req.params.id);

        if (!user) {
            return res.status(404).send("User account not found.");
        }

        if (Number(user.id) === Number(req.currentUser.id)) {
            req.flash("error_msg", "You cannot delete your own account.");
            return res.redirect("/users");
        }

        await user.destroy();

        req.flash("success_msg", "User account deleted successfully.");
        res.redirect("/users");

    } catch (error) {
        console.error("Delete user error:", error);
        req.flash("error_msg", "Unable to delete user account.");
        res.redirect("/users");
    }
};
