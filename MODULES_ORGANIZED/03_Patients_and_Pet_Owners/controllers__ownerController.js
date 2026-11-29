import { Op } from "sequelize";
import { Owner, Patient } from "../models/index.js";

// DISPLAY ALL OWNERS
export const getOwners = async (req, res) => {
    try {
        const search = req.query.search || "";

        const owners = await Owner.findAll({
            where: search
                ? {
                    [Op.or]: [
                        { ownerName: { [Op.like]: `%${search}%` } },
                        { contactNumber: { [Op.like]: `%${search}%` } },
                        { email: { [Op.like]: `%${search}%` } }
                    ]
                }
                : {},
            include: [{
                model: Patient,
                as: "patients",
                attributes: ["id", "patientName", "species", "breed"]
            }],
            order: [["ownerName", "ASC"]]
        });

        res.render("owners/index", {
            title: "Owner Management",
            owners,
            search
        });

    } catch (error) {
        console.error("Get owners error:", error);
        req.flash("error_msg", "Unable to load owners.");
        res.redirect("/admin/dashboard");
    }
};

// SHOW ADD OWNER PAGE
export const showAddOwner = (req, res) => {
    res.render("owners/create", {
        title: "Register New Owner"
    });
};

// CREATE OWNER
export const createOwner = async (req, res) => {
    try {
        const {
            ownerName,
            contactNumber,
            email,
            address
        } = req.body;

        if (!ownerName?.trim() || !contactNumber?.trim()) {
            req.flash("error_msg", "Owner name and contact number are required.");
            return res.redirect("/owners/create");
        }

        await Owner.create({
            ownerName: ownerName.trim(),
            contactNumber: contactNumber.trim(),
            email: email?.trim() || null,
            address: address?.trim() || null
        });

        req.flash("success_msg", "Owner registered successfully!");
        res.redirect("/owners");

    } catch (error) {
        console.error("Create owner error:", error);
        req.flash("error_msg", "Unable to register owner.");
        res.redirect("/owners/create");
    }
};

// VIEW OWNER DETAILS
export const getOwnerDetails = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.params.id, {
            include: [{
                model: Patient,
                as: "patients"
            }]
        });

        if (!owner) {
            req.flash("error_msg", "Owner not found.");
            return res.redirect("/owners");
        }

        res.render("owners/show", {
            title: "Owner Details",
            owner
        });

    } catch (error) {
        console.error("Owner details error:", error);
        req.flash("error_msg", "Unable to load owner details.");
        res.redirect("/owners");
    }
};

// SHOW EDIT OWNER PAGE
export const showEditOwner = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.params.id);

        if (!owner) {
            req.flash("error_msg", "Owner not found.");
            return res.redirect("/owners");
        }

        res.render("owners/edit", {
            title: "Edit Owner",
            owner
        });

    } catch (error) {
        console.error("Edit owner page error:", error);
        req.flash("error_msg", "Unable to load owner.");
        res.redirect("/owners");
    }
};

// UPDATE OWNER
export const updateOwner = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.params.id);

        if (!owner) {
            req.flash("error_msg", "Owner not found.");
            return res.redirect("/owners");
        }

        const {
            ownerName,
            contactNumber,
            email,
            address
        } = req.body;

        if (!ownerName?.trim() || !contactNumber?.trim()) {
            req.flash("error_msg", "Owner name and contact number are required.");
            return res.redirect(`/owners/${owner.id}/edit`);
        }

        await owner.update({
            ownerName: ownerName.trim(),
            contactNumber: contactNumber.trim(),
            email: email?.trim() || null,
            address: address?.trim() || null
        });

        // Keep old patient owner information synchronized
        await Patient.update({
            ownerName: owner.ownerName,
            contactNumber: owner.contactNumber
        }, {
            where: { ownerId: owner.id }
        });

        req.flash("success_msg", "Owner information updated successfully!");
        res.redirect(`/owners/${owner.id}`);

    } catch (error) {
        console.error("Update owner error:", error);
        req.flash("error_msg", "Unable to update owner.");
        res.redirect("/owners");
    }
};

// DELETE OWNER
export const deleteOwner = async (req, res) => {
    try {
        const owner = await Owner.findByPk(req.params.id);

        if (!owner) {
            req.flash("error_msg", "Owner not found.");
            return res.redirect("/owners");
        }

        const petCount = await Patient.count({
            where: { ownerId: owner.id }
        });

        if (petCount > 0) {
            req.flash(
                "error_msg",
                "This owner cannot be deleted because they still have registered pets."
            );
            return res.redirect(`/owners/${owner.id}`);
        }

        await owner.destroy();

        req.flash("success_msg", "Owner deleted successfully!");
        res.redirect("/owners");

    } catch (error) {
        console.error("Delete owner error:", error);
        req.flash("error_msg", "Unable to delete owner.");
        res.redirect("/owners");
    }
};