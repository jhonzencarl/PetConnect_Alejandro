
import { Op } from "sequelize";

import {
    Consultation,
    Patient,
    Treatment,
    Prescription,
    Vaccination
} from "../models/index.js";

// Convert a date into YYYY-MM-DD using local time
const formatLocalDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// Validate dates without UTC timezone conversion
const isValidDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);

    const date = new Date(Date.UTC(year, month - 1, day));

    return date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;
};

const getStatusCounts = (records) => {
    const counts = {};

    records.forEach(record => {
        const status = record.status || "Unknown";
        counts[status] = (counts[status] || 0) + 1;
    });

    return Object.entries(counts).map(([status, count]) => ({
        status,
        count
    }));
};

const safeJSON = (data) => {
    return JSON.stringify(data).replace(/</g, "\\u003c");
};

export const getReports = async (req, res) => {
    try {
        const today = formatLocalDate(new Date());
        const currentYear = new Date().getFullYear();

        const startDate = req.query.startDate || `${currentYear}-01-01`;
        const endDate = req.query.endDate || today;

        // Validate date range
        if (
            !isValidDate(startDate) ||
            !isValidDate(endDate) ||
            startDate > endDate
        ) {
            return res.status(400).send("Invalid report date range.");
        }

        const dateFilter = {
            [Op.between]: [startDate, endDate]
        };

        // CONSULTATION REPORTS
        const consultations = await Consultation.findAll({
            where: {
                consultationDate: dateFilter
            },
            include: [{
                model: Patient
            }],
            order: [["consultationDate", "DESC"]]
        });

        // TREATMENT REPORTS
        const treatments = await Treatment.findAll({
            where: {
                treatmentDate: dateFilter
            },
            include: [{
                model: Consultation,
                include: [{
                    model: Patient
                }]
            }],
            order: [["treatmentDate", "DESC"]]
        });

        // PRESCRIPTION REPORTS
        const prescriptions = await Prescription.findAll({
            where: {
                prescriptionDate: dateFilter
            },
            include: [{
                model: Consultation,
                include: [{
                    model: Patient
                }]
            }],
            order: [["prescriptionDate", "DESC"]]
        });

        // VACCINATION REPORTS
        const vaccinations = await Vaccination.findAll({
            where: {
                vaccinationDate: dateFilter
            },
            include: [{
                model: Patient
            }],
            order: [["vaccinationDate", "DESC"]]
        });

        // SUMMARY COUNTS
        const totalConsultations = consultations.length;
        const totalTreatments = treatments.length;
        const totalPrescriptions = prescriptions.length;
        const totalVaccinations = vaccinations.length;

        // STATUS STATISTICS
        const consultationStatuses = getStatusCounts(consultations);
        const treatmentStatuses = getStatusCounts(treatments);
        const prescriptionStatuses = getStatusCounts(prescriptions);
        const vaccinationStatuses = getStatusCounts(vaccinations);

        // MONTHLY CONSULTATION STATISTICS
        const monthlyData = {};

        consultations.forEach(record => {
            const date = new Date(`${record.consultationDate}T00:00:00`);

            const month = date.toLocaleString("en-US", {
                month: "long"
            });

            monthlyData[month] = (monthlyData[month] || 0) + 1;
        });

        const monthlyConsultations = Object.entries(monthlyData).map(
            ([month, count]) => ({
                month,
                count
            })
        );

        // RENDER REPORTS
        res.render("reports/index", {
            title: "Reports and Analytics",
            user: req.currentUser,

            startDate,
            endDate,

            totalConsultations,
            totalTreatments,
            totalPrescriptions,
            totalVaccinations,

            consultations,
            treatments,
            prescriptions,
            vaccinations,

            consultationStatusesJson: safeJSON(consultationStatuses),
            treatmentStatusesJson: safeJSON(treatmentStatuses),
            prescriptionStatusesJson: safeJSON(prescriptionStatuses),
            vaccinationStatusesJson: safeJSON(vaccinationStatuses),
            monthlyConsultationsJson: safeJSON(monthlyConsultations)
        });

    } catch (error) {
        console.error("Reports error:", error);
        res.status(500).send("Unable to generate reports.");
    }
};
