
import {
    User,
    Patient,
    Consultation,
    Treatment,
    Vaccination,
    Appointment
} from "../models/index.js";

import { fn, col } from "sequelize";

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export const adminDashboard = async (req, res) => {
    try {

        const [
            totalPatients,
            totalClients,
            totalAppointments,
            totalConsultations,
            totalTreatments,
            totalVaccinations
        ] = await Promise.all([

            Patient.count(),

            User.count({
                where: { role: "client" }
            }),

            Appointment.count(),

            Consultation.count(),

            Treatment.count(),

            Vaccination.count()

        ]);

        // PATIENT SPECIES STATISTICS
        const speciesRows = await Patient.findAll({
            attributes: [
                "species",
                [fn("COUNT", col("id")), "count"]
            ],
            group: ["species"],
            raw: true
        });

        // MONTHLY APPOINTMENT STATISTICS
        const monthRows = await Appointment.findAll({
            attributes: ["appointmentDate"],
            raw: true
        });

        const months = [
            "Jan", "Feb", "Mar", "Apr",
            "May", "Jun", "Jul", "Aug",
            "Sep", "Oct", "Nov", "Dec"
        ];

        const currentYear = new Date().getFullYear();

        const monthlyAppointments = months.map((month, i) => ({
            month,

            count: monthRows.filter(r => {
                const d = new Date(r.appointmentDate);

                return (
                    !isNaN(d.getTime()) &&
                    d.getFullYear() === currentYear &&
                    d.getMonth() === i
                );
            }).length
        }));

        // ALL RECENT CLIENT APPOINTMENTS
        const recentAppointments = await Appointment.findAll({
            order: [["createdAt", "DESC"]],
            raw: true
        });

        // RENDER ADMIN DASHBOARD
        return res.render("dashboard/admin", {

            title: "PetCare Admin Dashboard",

            user: req.currentUser,

            dateLabel: new Date().toLocaleDateString(
                "en-US",
                {
                    month: "short",
                    day: "2-digit",
                    year: "numeric"
                }
            ),

            totalPatients,
            totalClients,
            totalAppointments,
            totalConsultations,
            totalTreatments,
            totalVaccinations,

            speciesJson: JSON.stringify(speciesRows),

            monthlyJson: JSON.stringify(monthlyAppointments),

            recentAppointments

        });

    } catch (error) {

        console.error("Admin Dashboard Error:", error);

        return res.status(500).send(
            "Unable to load admin dashboard. Check your database tables and models."
        );

    }
};


// ==========================================
// VETERINARIAN DASHBOARD
// ==========================================

export const veterinarianDashboard = async (req, res) => {

    try {

        // GET ALL CLIENT APPOINTMENTS
        const appointments = await Appointment.findAll({
            order: [["createdAt", "DESC"]],
            raw: true
        });

        // COUNT PENDING APPOINTMENTS
        const pendingCount = await Appointment.count({
            where: {
                status: "Pending"
            }
        });

        // COUNT ALL APPOINTMENTS
        const totalAppointments = await Appointment.count();

        // COUNT PATIENTS
        const totalPatients = await Patient.count();

        // RENDER VETERINARIAN DASHBOARD
        return res.render("dashboard/veterinarian", {

            title: "PetCare Veterinarian Dashboard",

            user: req.currentUser,

            appointments,

            pendingCount,

            totalAppointments,

            totalPatients

        });

    } catch (error) {

        console.error("Veterinarian Dashboard Error:", error);

        return res.status(500).send(
            "Unable to load veterinarian dashboard. Check your database tables and models."
        );

    }

};

// ==========================================
// ALL APPOINTMENTS PAGE
// ==========================================

export const allAppointments = async (req, res) => {
    try {
        const appointments = await Appointment.findAll({
            order: [["createdAt", "DESC"]],
            raw: true
        });

        return res.render("appointments/index", {
            title: "All Appointments",
            user: req.currentUser,
            appointments
        });

    } catch (error) {
        console.error("All Appointments Error:", error);
        return res.status(500).send(
            "Unable to load appointments."
        );
    }
};

