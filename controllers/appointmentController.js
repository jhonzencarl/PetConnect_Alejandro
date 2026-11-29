import { Op, Transaction } from "sequelize";
import { Appointment, User } from "../models/index.js";

const parseDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const redirectError = (req, res, path, message) => {
  req.flash("error_msg", message);
  return res.redirect(path);
};

export const getClientAppointments = async (req, res) => {
  try {
    const [appointments, veterinarians] = await Promise.all([
      Appointment.findAll({
        where: { userId: req.currentUser.id },
        include: [{ model: User, as: "veterinarian", attributes: ["fullName"] }],
        order: [["appointmentDate", "DESC"]]
      }),
      User.findAll({ where: { role: "veterinarian", status: "active" }, attributes: ["id", "fullName"], order: [["fullName", "ASC"]] })
    ]);
    res.render("client-dashboard", {
      title: "Client Appointment Dashboard",
      user: req.currentUser,
      appointments: appointments.map(a => ({
        ...a.get({ plain: true }),
        appointmentDateLabel: new Date(a.appointmentDate).toLocaleString(),
        veterinarianName: a.veterinarian?.fullName || "To be assigned"
      })),
      appointmentCount: appointments.length,
      veterinarians
    });
  } catch (error) {
    console.error("Client appointments:", error);
    res.status(500).send("Unable to load client appointments.");
  }
};

export const bookAppointment = async (req, res) => {
  try {
    const petName = String(req.body.petName || "").trim();
    const serviceType = String(req.body.serviceType || "").trim();
    const appointmentDate = parseDate(req.body.appointmentDate);
    const veterinarianId = req.body.veterinarianId ? Number(req.body.veterinarianId) : null;
    const notes = String(req.body.notes || "").trim().slice(0, 2000);

    if (!petName || !serviceType || !appointmentDate || appointmentDate <= new Date()) {
      return redirectError(req, res, "/client/dashboard#appointments", "Please enter your pet, service, and a future date and time.");
    }
    if (veterinarianId !== null) {
      if (!Number.isInteger(veterinarianId)) return redirectError(req, res, "/client/dashboard#appointments", "Please select a valid veterinarian.");
      const vet = await User.findOne({ where: { id: veterinarianId, role: "veterinarian", status: "active" } });
      if (!vet) return redirectError(req, res, "/client/dashboard#appointments", "The selected veterinarian is unavailable.");
    }

    await Appointment.create({
      clientName: req.currentUser.fullName,
      petName,
      serviceType,
      appointmentDate,
      veterinarianId,
      notes,
      status: "Pending",
      userId: req.currentUser.id
    });
    req.flash("success_msg", "Appointment request submitted. Wait for admin approval.");
    res.redirect("/client/dashboard#appointments");
  } catch (error) {
    console.error("Book appointment:", error);
    res.status(500).send("Unable to submit appointment request.");
  }
};

export const adminAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.findAll({
      include: [
        { model: User, as: "client", attributes: ["fullName", "email"] },
        { model: User, as: "veterinarian", attributes: ["fullName"] }
      ],
      order: [["appointmentDate", "ASC"]]
    });
    const veterinarians = await User.findAll({
      where: { role: "veterinarian", status: "active" },
      attributes: ["id", "fullName"],
      order: [["fullName", "ASC"]]
    });
    res.render("appointments/index", {
      title: "Appointment Scheduling",
      user: req.currentUser,
      appointments: appointments.map(a => ({
        ...a.get({ plain: true }),
        appointmentDateLocal: (() => { const d = new Date(a.appointmentDate); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0,16); })(),
        appointmentDateLabel: new Date(a.appointmentDate).toLocaleString(),
        clientEmail: a.client?.email || "",
        veterinarianName: a.veterinarian?.fullName || "Not assigned"
      })),
      veterinarians
    });
  } catch (error) {
    console.error("Admin appointments:", error);
    res.status(500).send("Unable to load appointment schedule.");
  }
};

export const approveAppointment = async (req, res) => {
  const appointmentId = Number(req.params.id);
  const appointmentDate = parseDate(req.body.appointmentDate);
  const veterinarianId = Number(req.body.veterinarianId);
  if (!Number.isInteger(appointmentId) || !appointmentDate || appointmentDate <= new Date() || !Number.isInteger(veterinarianId)) {
    return redirectError(req, res, "/appointments", "Choose a valid future schedule and veterinarian.");
  }

  const transaction = await Appointment.sequelize.transaction({ isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED });
  try {
    const vet = await User.findOne({ where: { id: veterinarianId, role: "veterinarian", status: "active" }, transaction });
    if (!vet) throw new Error("Selected veterinarian is not active.");

    const appointment = await Appointment.findByPk(appointmentId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!appointment || appointment.status !== "Pending") throw new Error("Only pending appointments can be approved.");

    const conflict = await Appointment.findOne({
      where: {
        id: { [Op.ne]: appointment.id },
        veterinarianId,
        status: "Approved",
        appointmentDate: {
          [Op.gte]: new Date(appointmentDate.getTime() - 30 * 60 * 1000),
          [Op.lt]: new Date(appointmentDate.getTime() + 30 * 60 * 1000)
        }
      },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (conflict) throw new Error("This veterinarian already has an approved appointment at that exact time.");

    await appointment.update({
      appointmentDate,
      veterinarianId,
      status: "Approved",
      adminNote: String(req.body.adminNote || "").trim().slice(0, 2000) || null
    }, { transaction });
    await transaction.commit();
    req.flash("success_msg", "Appointment approved and schedule confirmed.");
    res.redirect("/appointments");
  } catch (error) {
    await transaction.rollback();
    req.flash("error_msg", error.message || "Unable to approve appointment.");
    res.redirect("/appointments");
  }
};

export const rejectAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findByPk(req.params.id);
    if (!appointment || appointment.status !== "Pending") {
      return redirectError(req, res, "/appointments", "Only pending appointments can be rejected.");
    }
    await appointment.update({
      status: "Rejected",
      adminNote: String(req.body.adminNote || "").trim().slice(0, 2000) || "Appointment request rejected by clinic."
    });
    req.flash("success_msg", "Appointment request rejected.");
    res.redirect("/appointments");
  } catch (error) {
    console.error("Reject appointment:", error);
    res.status(500).send("Unable to reject appointment.");
  }
};

export const updateAppointmentStatus = async (req, res) => {
  const allowed = new Set(["Completed", "Cancelled"]);
  const status = String(req.body.status || "");
  if (!allowed.has(status)) return redirectError(req, res, "/appointments", "Invalid appointment status.");
  try {
    const appointment = await Appointment.findByPk(req.params.id);
    if (!appointment || appointment.status !== "Approved") return redirectError(req, res, "/appointments", "Only approved appointments can be completed or cancelled.");
    await appointment.update({ status });
    req.flash("success_msg", `Appointment marked ${status.toLowerCase()}.`);
    res.redirect("/appointments");
  } catch (error) {
    console.error("Update appointment status:", error);
    res.status(500).send("Unable to update appointment.");
  }
};
