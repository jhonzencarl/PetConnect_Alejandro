
import {
    Prescription,
    Consultation,
    Patient,
    User
} from "../models/index.js";

// Get all active veterinarians from User Management
const getActiveVeterinarians = async () => {
    return await User.findAll({
        where: {
            role: "veterinarian",
            status: "active"
        },
        attributes: ["id", "fullName"],
        order: [["fullName", "ASC"]]
    });
};

// Display prescriptions for a specific consultation
export const getPrescriptions = async (req, res) => {
    try {
        const { consultationId } = req.params;

        const consultation = await Consultation.findByPk(consultationId);

        if (!consultation) {
            req.flash("error_msg", "Consultation record not found.");
            return res.redirect("/consultations");
        }

        const prescriptions = await Prescription.findAll({
            where: { consultationId },
            order: [["prescriptionDate", "DESC"]]
        });

        res.render("prescriptions/index", {
            title: "Prescription Management",
            consultation,
            prescriptions
        });

    } catch (error) {
        console.error("Get prescriptions error:", error);
        res.status(500).send("Unable to load prescription records.");
    }
};

// Display Add Prescription form
export const showAddPrescription = async (req, res) => {
    try {
        const { consultationId } = req.params;

        let consultation = null;
        let consultations = [];

        if (consultationId) {
            consultation = await Consultation.findByPk(consultationId, {
                include: [Patient]
            });

            if (!consultation) {
                req.flash("error_msg", "Consultation record not found.");
                return res.redirect("/consultations");
            }
        } else {
            consultations = await Consultation.findAll({
                include: [Patient],
                order: [["consultationDate", "DESC"]]
            });
        }

        const veterinarians = await getActiveVeterinarians();

        res.render("prescriptions/create", {
            title: "Add Prescription",
            consultation,
            consultations,
            veterinarians
        });

    } catch (error) {
        console.error("Show prescription form error:", error);
        res.status(500).send("Unable to load prescription form.");
    }
};

// Save a new prescription
export const createPrescription = async (req, res) => {
    const consultationId =
        req.params.consultationId || req.body.consultationId;

    const isGlobalForm = !req.params.consultationId;

    try {
        const {
            prescriptionDate,
            medicationName,
            dosage,
            frequency,
            duration,
            quantity,
            instructions,
            veterinarianName,
            status,
            remarks
        } = req.body;

        const formUrl = isGlobalForm
            ? "/prescriptions/create"
            : `/consultations/${consultationId}/prescriptions/create`;

        if (
            !consultationId ||
            !prescriptionDate ||
            !medicationName ||
            !dosage ||
            !frequency ||
            !duration
        ) {
            req.flash(
                "error_msg",
                "Please select a consultation and complete all required fields."
            );
            return res.redirect(formUrl);
        }

        const consultation = await Consultation.findByPk(consultationId);

        if (!consultation) {
            req.flash("error_msg", "Consultation record not found.");
            return res.redirect(formUrl);
        }

        await Prescription.create({
            consultationId,
            prescriptionDate,
            medicationName,
            dosage,
            frequency,
            duration,
            quantity: quantity ? Number(quantity) : null,
            instructions: instructions || null,
            veterinarianName: veterinarianName || null,
            status: status || "Active",
            remarks: remarks || null
        });

        req.flash("success_msg", "Prescription added successfully!");

        if (isGlobalForm) {
            return res.redirect("/prescriptions");
        }

        return res.redirect(
            `/consultations/${consultationId}/prescriptions`
        );

    } catch (error) {
        console.error("Create prescription error:", error);

        req.flash("error_msg", "Unable to save prescription.");

        if (isGlobalForm) {
            return res.redirect("/prescriptions/create");
        }

        return res.redirect(
            `/consultations/${consultationId}/prescriptions/create`
        );
    }
};

// Display all prescriptions
export const getAllPrescriptions = async (req, res) => {
    try {
        const prescriptions = await Prescription.findAll({
            include: [
                {
                    model: Consultation,
                    include: [
                        {
                            model: Patient,
                            attributes: [
                                "id",
                                "patientName",
                                "species",
                                "breed"
                            ]
                        }
                    ]
                }
            ],
            order: [["prescriptionDate", "DESC"]]
        });

        res.render("prescriptions/all", {
            title: "Prescription Management",
            prescriptions
        });

    } catch (error) {
        console.error("Get all prescriptions error:", error);
        res.status(500).send("Unable to load all prescription records.");
    }
};
