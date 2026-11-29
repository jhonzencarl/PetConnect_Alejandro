
import {
    Treatment,
    Consultation,
    Patient,
    User
} from "../models/index.js";

// Get active veterinarian accounts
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

// Display treatments for a consultation
export const getTreatments = async (req, res) => {
    try {
        const { consultationId } = req.params;

        const consultation = await Consultation.findByPk(consultationId);

        if (!consultation) {
            req.flash("error_msg", "Consultation record not found.");
            return res.redirect("/consultations");
        }

        const treatments = await Treatment.findAll({
            where: { consultationId },
            order: [["treatmentDate", "DESC"]]
        });

        res.render("treatments/index", {
            title: "Treatment Tracking",
            consultation,
            treatments
        });

    } catch (error) {
        console.error("Get treatments error:", error);
        res.status(500).send("Unable to load treatment records.");
    }
};

// Display Add Treatment form
export const showAddTreatment = async (req, res) => {
    try {
        const { consultationId } = req.params;

        let consultation = null;
        let consultations = [];

        // If opened from a specific consultation
        if (consultationId) {
            consultation = await Consultation.findByPk(consultationId);

            if (!consultation) {
                req.flash("error_msg", "Consultation record not found.");
                return res.redirect("/consultations");
            }
        } else {
            // If opened from the main Treatment Tracking page
            consultations = await Consultation.findAll({
                include: [
                    {
                        model: Patient
                    }
                ],
                order: [["consultationDate", "DESC"]]
            });
        }

        const veterinarians = await getActiveVeterinarians();

        res.render("treatments/create", {
            title: "Add Treatment",
            consultation,
            consultations,
            veterinarians
        });

    } catch (error) {
        console.error("Show treatment form error:", error);
        res.status(500).send("Unable to load treatment form.");
    }
};

// Save new treatment
export const createTreatment = async (req, res) => {
    const consultationId =
        req.params.consultationId || req.body.consultationId;

    const isGlobalForm = !req.params.consultationId;

    try {
        const {
            treatmentDate,
            treatmentName,
            description,
            veterinarianName,
            status,
            remarks
        } = req.body;

        const formUrl = isGlobalForm
            ? "/treatments/create"
            : `/consultations/${consultationId}/treatments/create`;

        if (!consultationId || !treatmentDate || !treatmentName) {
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

        await Treatment.create({
            consultationId,
            treatmentDate,
            treatmentName,
            description: description || null,
            veterinarianName: veterinarianName || null,
            status: status || "Pending",
            remarks: remarks || null
        });

        req.flash("success_msg", "Treatment recorded successfully!");

        if (isGlobalForm) {
            return res.redirect("/treatments");
        }

        return res.redirect(
            `/consultations/${consultationId}/treatments`
        );

    } catch (error) {
        console.error("Create treatment error:", error);

        req.flash("error_msg", "Unable to save treatment record.");

        if (isGlobalForm) {
            return res.redirect("/treatments/create");
        }

        return res.redirect(
            `/consultations/${consultationId}/treatments/create`
        );
    }
};

// Update treatment status
export const updateTreatmentStatus = async (req, res) => {
    try {
        const { consultationId, treatmentId } = req.params;
        const { status } = req.body;

        const allowedStatuses = ["Pending", "Ongoing", "Completed"];

        if (!allowedStatuses.includes(status)) {
            req.flash("error_msg", "Invalid treatment status.");
            return res.redirect(
                `/consultations/${consultationId}/treatments`
            );
        }

        const treatment = await Treatment.findOne({
            where: {
                id: treatmentId,
                consultationId
            }
        });

        if (!treatment) {
            req.flash("error_msg", "Treatment record not found.");
            return res.redirect("/consultations");
        }

        await treatment.update({ status });

        req.flash("success_msg", "Treatment status updated successfully!");

        res.redirect(
            `/consultations/${consultationId}/treatments`
        );

    } catch (error) {
        console.error("Update treatment status error:", error);
        res.status(500).send("Unable to update treatment status.");
    }
};

// Display all treatments across every consultation
export const getAllTreatments = async (req, res) => {
    try {
        const treatments = await Treatment.findAll({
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
            order: [["treatmentDate", "DESC"]]
        });

        res.render("treatments/all", {
            title: "Treatment Tracking",
            treatments
        });

    } catch (error) {
        console.error("Get all treatments error:", error);
        res.status(500).send("Unable to load all treatment records.");
    }
};
