
import {
    Vaccination,
    Patient,
    Consultation,
    User
} from "../models/index.js";

// Get today's date using local time
const getToday = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

// Validate YYYY-MM-DD without timezone conversion
const isValidDate = (value) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
};


// Display Vaccination Schedule on the main Vaccinations page
export const getVaccinations = async (req, res) => {
    try {
        const today = getToday();
        const selectedDate = req.query.date || today;

        if (!isValidDate(selectedDate)) {
            return res.status(400).send("Invalid vaccination schedule date.");
        }

        const records = await Vaccination.findAll({
            include: [
                {
                    model: Patient,
                    attributes: ["id", "patientName", "species", "breed"]
                },
                {
                    model: Consultation,
                    attributes: ["id", "consultationDate"],
                    required: false
                }
            ],
            order: [["nextDueDate", "ASC"]]
        });

        const scheduledToday = [];
        const completed = [];
        const upcoming = [];
        const overdue = [];

        records.forEach(vaccination => {
            const record = vaccination.toJSON();

            const nextDueDate = record.nextDueDate;
            const vaccinationDate = record.vaccinationDate;
            const status = record.status;

            if (
                status === "Completed" &&
                vaccinationDate === selectedDate
            ) {
                completed.push(record);
                return;
            }

            if (status === "Completed" || !nextDueDate) {
                return;
            }

            if (nextDueDate === selectedDate) {
                scheduledToday.push(record);
            } else if (nextDueDate > selectedDate) {
                upcoming.push(record);
            } else if (nextDueDate < selectedDate) {
                overdue.push(record);
            }
        });

        res.render("vaccinations/index", {
            title: "Vaccination Schedule",
            selectedDate,
            scheduledToday,
            completed,
            upcoming,
            overdue,
            scheduledCount: scheduledToday.length,
            completedCount: completed.length,
            upcomingCount: upcoming.length,
            overdueCount: overdue.length
        });

    } catch (error) {
        console.error("Get vaccinations error:", error);
        res.status(500).send("Unable to load vaccination schedule.");
    }
};


// Display the separate Vaccination Schedule page
export const getVaccinationSchedule = async (req, res) => {
    try {
        const today = getToday();

        const vaccinations = await Vaccination.findAll({
            include: [
                {
                    model: Patient,
                    attributes: ["id", "patientName", "species", "breed"]
                }
            ],
            order: [["nextDueDate", "ASC"]]
        });

        const upcoming = [];
        const dueToday = [];
        const overdue = [];
        const completed = [];

        vaccinations.forEach(vaccination => {
            const record = vaccination.toJSON();

            if (record.status === "Completed") {
                completed.push(record);
            } else if (!record.nextDueDate) {
                return;
            } else if (record.nextDueDate < today) {
                overdue.push(record);
            } else if (record.nextDueDate === today) {
                dueToday.push(record);
            } else {
                upcoming.push(record);
            }
        });

        res.render("vaccinations/schedule", {
            title: "Vaccination Schedule",
            today,
            upcoming,
            dueToday,
            overdue,
            completed,
            totalUpcoming: upcoming.length,
            totalDueToday: dueToday.length,
            totalOverdue: overdue.length,
            totalCompleted: completed.length
        });

    } catch (error) {
        console.error("Vaccination schedule error:", error);
        res.status(500).send("Unable to load vaccination schedule.");
    }
};


// Display Add Vaccination form
export const showAddVaccination = async (req, res) => {
    try {
        const patients = await Patient.findAll({
            order: [["patientName", "ASC"]]
        });

        const consultations = await Consultation.findAll({
            order: [["consultationDate", "DESC"]]
        });

        const veterinarians = await User.findAll({
            where: {
                role: "veterinarian",
                status: "active"
            },
            attributes: ["id", "fullName"],
            order: [["fullName", "ASC"]]
        });

        res.render("vaccinations/create", {
            title: "Add Vaccination",
            patients,
            consultations,
            veterinarians
        });

    } catch (error) {
        console.error("Show vaccination form error:", error);
        res.status(500).send("Unable to load vaccination form.");
    }
};


// Save a new vaccination record
export const createVaccination = async (req, res) => {
    try {
        const {
            patientId,
            consultationId,
            vaccineName,
            vaccinationDate,
            nextDueDate,
            veterinarianName,
            batchNumber,
            status,
            remarks
        } = req.body;

        if (!patientId || !vaccineName || !vaccinationDate) {
            req.flash("error_msg", "Please complete all required fields.");
            return res.redirect("/vaccinations/create");
        }

        const patient = await Patient.findByPk(patientId);

        if (!patient) {
            req.flash("error_msg", "Selected patient was not found.");
            return res.redirect("/vaccinations/create");
        }

        if (consultationId) {
            const consultation = await Consultation.findByPk(consultationId);

            if (
                !consultation ||
                Number(consultation.patientId) !== Number(patientId)
            ) {
                req.flash(
                    "error_msg",
                    "Please select a consultation belonging to this patient."
                );
                return res.redirect("/vaccinations/create");
            }
        }

        await Vaccination.create({
            patientId,
            consultationId: consultationId || null,
            vaccineName,
            vaccinationDate,
            nextDueDate: nextDueDate || null,
            veterinarianName: veterinarianName || null,
            batchNumber: batchNumber || null,
            status: status || "Completed",
            remarks: remarks || null
        });

        req.flash("success_msg", "Vaccination record added successfully!");
        res.redirect("/vaccinations");

    } catch (error) {
        console.error("Create vaccination error:", error);
        req.flash("error_msg", "Unable to save vaccination record.");
        res.redirect("/vaccinations/create");
    }
};


// Update the status of an existing vaccination
export const updateVaccinationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "Scheduled",
            "Completed",
            "Overdue"
        ];

        if (!allowedStatuses.includes(status)) {
            req.flash("error_msg", "Invalid vaccination status.");
            return res.redirect("/vaccinations");
        }

        const vaccination = await Vaccination.findByPk(id);

        if (!vaccination) {
            req.flash("error_msg", "Vaccination record not found.");
            return res.redirect("/vaccinations");
        }

        await vaccination.update({ status });

        req.flash(
            "success_msg",
            "Vaccination status updated successfully!"
        );

        res.redirect(req.get("referer") || "/vaccinations");

    } catch (error) {
        console.error("Update vaccination status error:", error);
        req.flash("error_msg", "Unable to update vaccination status.");
        res.redirect("/vaccinations");
    }
};
