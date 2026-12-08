
const jwt = require("jsonwebtoken");
const Patient = require("../models/Patient");

async function authMiddleware(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const patient = await Patient.findById(decoded.id);

        if (!patient) {
            return res.status(401).json({
                message: "Patient not found"
            });
        }

        req.patient = patient;
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired login session"
        });
    }
}

module.exports = authMiddleware;
