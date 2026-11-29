import { Appointment } from "../models/index.js";
export const getClientDashboard = async (req, res) => {
  try {
    const appointments = await Appointment.findAll({ where: { userId: req.currentUser.id }, order: [["appointmentDate", "DESC"]] });
    res.render("client-dashboard", { user: req.currentUser, appointments, appointmentCount: appointments.length });
  } catch (error) {
    console.error(error); res.status(500).send("Unable to load client portal.");
  }
};
export const bookAppointment = async (req, res) => {
  try {
    const { petName, serviceType, appointmentDate, notes } = req.body;
    if (!petName || !serviceType || !appointmentDate) return res.status(400).send("Please complete the appointment form.");
    await Appointment.create({ clientName: req.currentUser.fullName, petName, serviceType, appointmentDate, notes, status: "Pending", userId: req.currentUser.id });
    res.redirect("/client/dashboard");
  } catch (error) { console.error(error); res.status(500).send("Unable to book appointment."); }
};
