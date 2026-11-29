
import { Op } from "sequelize";
import {
    Patient,
    Owner,
    Consultation,
    DiagnosisLog,
    Treatment,
    Prescription,
    Vaccination
} from "../models/index.js";

// DISPLAY ALL PATIENTS
export const getPatients = async (req, res) => {
    try {
        const search = (req.query.search || "").trim();
        const species = req.query.species || "";
        const sex = req.query.sex || "";

        const where = {};

        if (search) {
            where[Op.or] = [
                { patientName: { [Op.like]: `%${search}%` } },
                { species: { [Op.like]: `%${search}%` } },
                { breed: { [Op.like]: `%${search}%` } },
                { ownerName: { [Op.like]: `%${search}%` } },
                { contactNumber: { [Op.like]: `%${search}%` } }
            ];
        }

        if (species) where.species = species;
        if (sex) where.sex = sex;

        const patients = await Patient.findAll({
            where,
            order: [["createdAt", "DESC"]]
        });

        res.render("patients/index", {
            title: "Patient Management",
            patients,
            search,
            selectedSpecies: species,
            selectedSex: sex
        });

    } catch (error) {
        console.error("Get patients error:", error);
        res.status(500).send("Unable to load patient records.");
    }
};

// DISPLAY REGISTRATION FORM
export const showAddPatient = async (req, res) => {
    try {
        const owners = await Owner.findAll({
            order: [["ownerName", "ASC"]]
        });

        res.render("patients/create", {
            title: "Register New Patient",
            owners
        });

    } catch (error) {
        console.error("Show add patient error:", error);
        res.status(500).send("Unable to load patient registration form.");
    }
};

// SAVE NEW PATIENT
export const createPatient = async (req, res) => {
    try {
        const {
            patientName,
            species,
            breed,
            sex,
            birthDate,
            color,
            weight,
            ownerId
        } = req.body;

        if (!patientName?.trim() || !species || !sex || !ownerId) {
            req.flash("error_msg", "Please complete all required fields.");
            return res.redirect("/patients/create");
        }

        const owner = await Owner.findByPk(ownerId);

        if (!owner) {
            req.flash("error_msg", "Selected owner was not found.");
            return res.redirect("/patients/create");
        }

        await Patient.create({
            patientName: patientName.trim(),
            species,
            breed: breed?.trim() || null,
            sex,
            birthDate: birthDate || null,
            color: color?.trim() || null,
            weight: weight || null,
            ownerId: owner.id,
            ownerName: owner.ownerName,
            contactNumber: owner.contactNumber
        });

        req.flash("success_msg", "Patient registered successfully!");
        res.redirect("/patients");

    } catch (error) {
        console.error("Create patient error:", error);
        req.flash("error_msg", "Unable to register patient.");
        res.redirect("/patients/create");
    }
};

// DISPLAY ONE PATIENT AND COMPLETE MEDICAL HISTORY
export const getPatientDetails = async (req, res) => {
    try {
        const patient = await Patient.findByPk(req.params.id);

        if (!patient) {
            req.flash("error_msg", "Patient record not found.");
            return res.redirect("/patients");
        }

        // Retrieve the registered owner
        const owner = patient.ownerId
            ? await Owner.findByPk(patient.ownerId)
            : null;

        // Retrieve all consultations for this patient
        const consultations = await Consultation.findAll({
            where: {
                patientId: patient.id
            },
            order: [["consultationDate", "DESC"]]
        });

        // Get consultation IDs for related medical records
        const consultationIds = consultations.map(item => item.id);

        // Retrieve diagnoses, treatments, and prescriptions
        let diagnosisLogs = [];
        let treatments = [];
        let prescriptions = [];

        if (consultationIds.length > 0) {
            const consultationWhere = {
                consultationId: {
                    [Op.in]: consultationIds
                }
            };

            const [diagnosisResults, treatmentResults, prescriptionResults] =
                await Promise.all([
                    DiagnosisLog.findAll({
                        where: consultationWhere,
                        order: [["diagnosisDate", "DESC"]]
                    }),

                    Treatment.findAll({
                        where: consultationWhere,
                        order: [["treatmentDate", "DESC"]]
                    }),

                    Prescription.findAll({
                        where: consultationWhere,
                        order: [["prescriptionDate", "DESC"]]
                    })
                ]);

            diagnosisLogs = diagnosisResults;
            treatments = treatmentResults;
            prescriptions = prescriptionResults;
        }

        // Retrieve vaccinations directly through patientId
        const vaccinations = await Vaccination.findAll({
            where: {
                patientId: patient.id
            },
            order: [["vaccinationDate", "DESC"]]
        });

        res.render("patients/show", {
            title: "Patient Details",
            patient,
            owner,

            consultations,
            diagnosisLogs,
            treatments,
            prescriptions,
            vaccinations,

            hasConsultations: consultations.length > 0,
            hasDiagnosisLogs: diagnosisLogs.length > 0,
            hasTreatments: treatments.length > 0,
            hasPrescriptions: prescriptions.length > 0,
            hasVaccinations: vaccinations.length > 0
        });

    } catch (error) {
        console.error("Patient details and medical history error:", error);
        res.status(500).send("Unable to load patient details and medical history.");
    }
};

// DISPLAY EDIT FORM
export const showEditPatient = async (req, res) => {
    try {
        const patient = await Patient.findByPk(req.params.id);

        if (!patient) {
            req.flash("error_msg", "Patient record not found.");
            return res.redirect("/patients");
        }

        const owners = await Owner.findAll({
            order: [["ownerName", "ASC"]]
        });

        res.render("patients/edit", {
            title: "Edit Patient",
            patient,
            owners,
            isDog: patient.species === "Dog",
            isCat: patient.species === "Cat",
            isBird: patient.species === "Bird",
            isRabbit: patient.species === "Rabbit",
            isHamster: patient.species === "Hamster",
            isOthers: patient.species === "Others",
            isMale: patient.sex === "Male",
            isFemale: patient.sex === "Female"
        });

    } catch (error) {
        console.error("Edit patient page error:", error);
        res.status(500).send("Unable to load edit form.");
    }
};

// UPDATE PATIENT
export const updatePatient = async (req, res) => {
    try {
        const patient = await Patient.findByPk(req.params.id);

        if (!patient) {
            req.flash("error_msg", "Patient record not found.");
            return res.redirect("/patients");
        }

        const {
            patientName,
            species,
            breed,
            sex,
            birthDate,
            color,
            weight,
            ownerId
        } = req.body;

        if (!patientName?.trim() || !species || !sex || !ownerId) {
            req.flash("error_msg", "Please complete all required fields.");
            return res.redirect(`/patients/${req.params.id}/edit`);
        }

        const owner = await Owner.findByPk(ownerId);

        if (!owner) {
            req.flash("error_msg", "Selected owner was not found.");
            return res.redirect(`/patients/${req.params.id}/edit`);
        }

        await patient.update({
            patientName: patientName.trim(),
            species,
            breed: breed?.trim() || null,
            sex,
            birthDate: birthDate || null,
            color: color?.trim() || null,
            weight: weight || null,
            ownerId: owner.id,
            ownerName: owner.ownerName,
            contactNumber: owner.contactNumber
        });

        req.flash("success_msg", "Patient information updated successfully!");
        res.redirect(`/patients/${patient.id}`);

    } catch (error) {
        console.error("Update patient error:", error);
        req.flash("error_msg", "Unable to update patient.");
        res.redirect(`/patients/${req.params.id}/edit`);
    }
};

// DELETE PATIENT
export const deletePatient = async (req, res) => {
    try {
        const patient = await Patient.findByPk(req.params.id);

        if (!patient) {
            req.flash("error_msg", "Patient record not found.");
            return res.redirect("/patients");
        }

        await patient.destroy();

        req.flash("success_msg", "Patient record deleted successfully!");
        res.redirect("/patients");

    } catch (error) {
        console.error("Delete patient error:", error);
        req.flash(
            "error_msg",
            "Unable to delete patient. This patient may have existing medical records."
        );
        res.redirect("/patients");
    }
};
