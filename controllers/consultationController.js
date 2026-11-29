
import {
    Consultation,
    Patient,
    User
} from "../models/index.js";

// Display all consultations
export const getConsultations = async (req, res) => {
    try {
        const consultations = await Consultation.findAll({
            include: [{
                model: Patient,
                attributes: ["id", "patientName", "species", "breed"]
            }],
            order: [["consultationDate", "DESC"]]
        });

        res.render("consultations/index", {
            title: "Consultation Management",
            consultations
        });

    } catch (error) {
        console.error("Get consultations error:", error);
        res.status(500).send("Unable to load consultation records.");
    }
};

// Display consultation registration form
export const showAddConsultation = async (req, res) => {
    try {
        const patients = await Patient.findAll({
            order: [["patientName", "ASC"]]
        });

        // Get active veterinarian accounts from User Management
        const veterinarians = await User.findAll({
            where: {
                role: "veterinarian",
                status: "active"
            },
            attributes: ["id", "fullName"],
            order: [["fullName", "ASC"]]
        });

        res.render("consultations/create", {
            title: "New Consultation",
            patients,
            veterinarians
        });

    } catch (error) {
        console.error("Show consultation form error:", error);
        res.status(500).send("Unable to load consultation form.");
    }
};

// Save new consultation
export const createConsultation = async (req, res) => {
    try {
        const {
            patientId,
            consultationDate,
            chiefComplaint,
            symptoms,
            diagnosis,
            veterinarianName,
            notes,
            status
        } = req.body;

        if (!patientId || !consultationDate || !chiefComplaint) {
            req.flash("error_msg", "Please complete all required fields.");
            return res.redirect("/consultations/create");
        }

        const patient = await Patient.findByPk(patientId);

        if (!patient) {
            req.flash("error_msg", "Selected patient does not exist.");
            return res.redirect("/consultations/create");
        }

        await Consultation.create({
            patientId,
            consultationDate,
            chiefComplaint,
            symptoms: symptoms || null,
            diagnosis: diagnosis || null,
            veterinarianName: veterinarianName || null,
            notes: notes || null,
            status: status || "Ongoing"
        });

        req.flash("success_msg", "Consultation recorded successfully!");
        res.redirect("/consultations");

    } catch (error) {
        console.error("Create consultation error:", error);
        req.flash("error_msg", "Unable to record consultation.");
        res.redirect("/consultations/create");
    }
};

// Display consultation details
export const getConsultationDetails = async (req, res) => {
    try {
        const consultation = await Consultation.findByPk(req.params.id, {
            include: [{
                model: Patient,
                attributes: [
                    "id",
                    "patientName",
                    "species",
                    "breed",
                    "sex",
                    "birthDate",
                    "color",
                    "weight",
                    "ownerName",
                    "contactNumber"
                ]
            }]
        });

        if (!consultation) {
            req.flash("error_msg", "Consultation record not found.");
            return res.redirect("/consultations");
        }

        res.render("consultations/show", {
            title: "Consultation Details",
            consultation,
            success_msg: req.flash("success_msg"),
            error_msg: req.flash("error_msg")
        });

    } catch (error) {
        console.error("Consultation details error:", error);
        res.status(500).send("Unable to load consultation details.");
    }
};

// Update consultation status
export const updateConsultationStatus = async (req, res) => {
    try {
        const { status } = req.body;

        const allowedStatuses = [
            "Ongoing",
            "Completed",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            req.flash("error_msg", "Invalid consultation status.");
            return res.redirect(`/consultations/${req.params.id}`);
        }

        const consultation = await Consultation.findByPk(req.params.id);

        if (!consultation) {
            req.flash("error_msg", "Consultation record not found.");
            return res.redirect("/consultations");
        }

        await consultation.update({ status });

        req.flash(
            "success_msg",
            `Consultation status successfully changed to ${status}.`
        );

        res.redirect(`/consultations/${consultation.id}`);

    } catch (error) {
        console.error("Update consultation status error:", error);

        req.flash("error_msg", "Unable to update consultation status.");
        res.redirect(`/consultations/${req.params.id}`);
    }
};
