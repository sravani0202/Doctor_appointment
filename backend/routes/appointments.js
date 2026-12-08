
const express = require("express");
const Appointment = require("../models/Appointment");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Book appointment
router.post("/", authMiddleware, async (req, res) => {
    try {
        const { specialization, doctor, date, time } = req.body;

        if (!specialization || !doctor || !date || !time) {
            return res.status(400).json({
                message: "Please fill all appointment details"
            });
        }

        // Check appointment date
        const selectedDate = new Date(date + "T00:00:00");
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (
            Number.isNaN(selectedDate.getTime()) ||
            selectedDate < today
        ) {
            return res.status(400).json({
                message: "Please select a valid future date or today"
            });
        }

        // Check doctor availability for this time
        const existingAppointment = await Appointment.findOne({
            doctor,
            date,
            time,
            status: "Booked"
        });

        if (existingAppointment) {
            return res.status(409).json({
                message: "Doctor is already booked at this time"
            });
        }

        const appointment = await Appointment.create({
            patient: req.patient._id,
            patientName: req.patient.name,
            specialization,
            doctor,
            date,
            time
        });

        res.status(201).json({
            message: "Appointment booked successfully",
            appointment
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Unable to book appointment"
        });
    }
});


// View logged-in patient's appointments
router.get("/", authMiddleware, async (req, res) => {
    try {
        const appointments = await Appointment.find({
            patient: req.patient._id
        }).sort({ createdAt: -1 });

        res.json(appointments);

    } catch (error) {
        res.status(500).json({
            message: "Unable to load appointments"
        });
    }
});


// Cancel appointment
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const appointment = await Appointment.findOneAndUpdate(
            {
                _id: req.params.id,
                patient: req.patient._id,
                status: "Booked"
            },
            {
                status: "Cancelled"
            },
            { new: true }
        );

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found or already cancelled"
            });
        }

        res.json({
            message: "Appointment cancelled successfully",
            appointment
        });

    } catch (error) {
        res.status(500).json({
            message: "Unable to cancel appointment"
        });
    }
});

module.exports = router;
