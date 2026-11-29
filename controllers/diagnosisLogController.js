
import {
    DiagnosisLog,
    Consultation,
    Patient,
    User
} from "../models/index.js";

// GET ROLE INFORMATION FOR THE SIDEBAR
const getRoleData = (req) => {
    const role = req.currentUser?.role;

    return {
        isAdmin: role === "admin",
        isVeterinarian: role === "veterinarian",
        isStaff: role === "staff",
        showClinicalAnalytics:
            role === "admin" || role === "veterinarian"
    };
};

// GET ACTIVE VETERINARIANS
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

// DISPLAY ALL DIAGNOSIS LOGS
export const getAllDiagnosisLogs = async (req, res) => {
    try {
        const diagnosisLogs = await DiagnosisLog.findAll({
            include: [
                {
                    model: Consultation,
                    include: [
                        {
                            model: Patient
                        }
                    ]
                }
            ],
            order: [["diagnosisDate", "DESC"]]
        });

        res.render("diagnosis-logs/all", {
            title: "All Diagnosis Logs",
            diagnosisLogs,
            ...getRoleData(req)
        });

    } catch (error) {
        console.error("Get all diagnosis logs error:", error);
        res.status(500).send("Unable to load all diagnosis logs.");
    }
};

// DISPLAY DIAGNOSIS LOGS FOR ONE CONSULTATION
export const getDiagnosisLogs = async (req, res) => {
    try {
        const { consultationId } = req.params;

        const consultation = await Consultation.findByPk(consultationId);

        if (!consultation) {
            req.flash("error_msg", "Consultation record not found.");
            return res.redirect("/consultations");
        }

        const diagnosisLogs = await DiagnosisLog.findAll({
            where: { consultationId },
            order: [["diagnosisDate", "DESC"]]
        });

        res.render("diagnosis-logs/index", {
            title: "Diagnosis Logs",
            consultation,
            diagnosisLogs,
            ...getRoleData(req)
        });

    } catch (error) {
        console.error("Get diagnosis logs error:", error);
        res.status(500).send("Unable to load diagnosis logs.");
    }
};

// DISPLAY THE ADD DIAGNOSIS FORM
export const showAddDiagnosisLog = async (req, res) => {
    try {
        const { consultationId } = req.params;

        let consultation = null;
        let consultations = [];

        // IF A CONSULTATION ID IS PROVIDED, LOAD THAT CONSULTATION
        if (consultationId) {
            consultation = await Consultation.findByPk(consultationId);

            if (!consultation) {
                req.flash("error_msg", "Consultation record not found.");
                return res.redirect("/consultations");
            }
        } else {
            // OTHERWISE, LOAD CONSULTATIONS FOR THE DROPDOWN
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

        res.render("diagnosis-logs/create", {
            title: "Add Diagnosis",
            consultation,
            consultations,
            veterinarians,
            ...getRoleData(req)
        });

    } catch (error) {
        console.error("Show diagnosis form error:", error);
        res.status(500).send("Unable to load diagnosis form.");
    }
};

// SAVE A NEW DIAGNOSIS LOG
export const createDiagnosisLog = async (req, res) => {
    try {
        const consultationId =
            req.params.consultationId || req.body.consultationId;

        const {
            diagnosisDate,
            diagnosis,
            veterinarianName,
            remarks
        } = req.body;

        const isGlobalForm = !req.params.consultationId;

        if (!consultationId || !diagnosisDate || !diagnosis || !veterinarianName) {
            req.flash("error_msg", "Please complete all required fields.");

            return res.redirect(
                isGlobalForm
                    ? "/diagnosis-logs/create"
                    : `/consultations/${consultationId}/diagnosis-logs/create`
            );
        }

        const consultation = await Consultation.findByPk(consultationId);

        if (!consultation) {
            req.flash("error_msg", "Consultation record not found.");

            return res.redirect(
                isGlobalForm
                    ? "/diagnosis-logs/create"
                    : "/consultations"
            );
        }

        await DiagnosisLog.create({
            consultationId,
            diagnosisDate,
            diagnosis,
            veterinarianName,
            remarks: remarks || null
        });

        req.flash("success_msg", "Diagnosis log added successfully!");

        if (isGlobalForm) {
            return res.redirect("/diagnosis-logs");
        }

        return res.redirect(
            `/consultations/${consultationId}/diagnosis-logs`
        );

    } catch (error) {
        console.error("Create diagnosis log error:", error);

        req.flash("error_msg", "Unable to save diagnosis log.");

        return res.redirect(
            req.params.consultationId
                ? `/consultations/${req.params.consultationId}/diagnosis-logs/create`
                : "/diagnosis-logs/create"
        );
    }
};
