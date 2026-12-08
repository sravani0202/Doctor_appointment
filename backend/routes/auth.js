
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Patient = require("../models/Patient");

const router = express.Router();

// Patient registration
router.post("/register", async (req, res) => {
    try {
        const {
            name, dob, gender, phone, email,
            address, bloodGroup, emergency, password
        } = req.body;

        if (
            !name || !dob || !gender || !phone ||
            !email || !address || !bloodGroup ||
            !emergency || !password
        ) {
            return res.status(400).json({
                message: "Please fill all fields"
            });
        }

        if (!/^[0-9]{10}$/.test(phone) ||
            !/^[0-9]{10}$/.test(emergency)) {
            return res.status(400).json({
                message: "Phone numbers must contain 10 digits"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters"
            });
        }

        const existingPatient = await Patient.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingPatient) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const patient = await Patient.create({
            name, dob, gender, phone,
            email: email.toLowerCase().trim(),
            address, bloodGroup, emergency,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Registration successful! Please login.",
            patientId: patient._id
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        console.error(error);
        res.status(500).json({
            message: "Registration failed"
        });
    }
});


// Patient login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Enter email and password"
            });
        }

        const patient = await Patient.findOne({
            email: email.toLowerCase().trim()
        }).select("+password");

        if (!patient) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            patient.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            { id: patient._id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful",
            token,
            patient: {
                id: patient._id,
                name: patient.name,
                dob: patient.dob,
                gender: patient.gender,
                phone: patient.phone,
                email: patient.email,
                address: patient.address,
                bloodGroup: patient.bloodGroup,
                emergency: patient.emergency
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Login failed"
        });
    }
});

module.exports = router;
