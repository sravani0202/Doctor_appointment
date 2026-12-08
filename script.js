
const API = "http://localhost:5000/api";

// =====================================
// DOCTOR DETAILS
// =====================================

const doctors = {
    Cardiologist: ["Dr. Kumar", "Dr. Priya"],
    Dermatologist: ["Dr. Anjali", "Dr. Rahul"],
    Dentist: ["Dr. Suresh", "Dr. Meena"],
    Neurologist: ["Dr. Arjun", "Dr. Divya"]
};

// =====================================
// SESSION FUNCTIONS
// =====================================

function getCurrentPatient() {
    return JSON.parse(localStorage.getItem("currentPatient") || "null");
}

function getToken() {
    return localStorage.getItem("token");
}

// =====================================
// API REQUEST FUNCTION
// =====================================

async function apiRequest(path, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    const token = getToken();

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API}${path}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        if (response.status === 401) {
            localStorage.removeItem("token");
            localStorage.removeItem("currentPatient");
        }

        throw new Error(data.message || "Something went wrong");
    }

    return data;
}

// =====================================
// PAGE NAVIGATION
// =====================================

function showPage(pageId) {
    const patient = getCurrentPatient();

    const protectedPages = ["booking", "appointments", "profile"];

    if (protectedPages.includes(pageId) && !patient) {
        alert("Please login first!");
        pageId = "login";
    }

    if (["login", "register"].includes(pageId) && patient) {
        pageId = "home";
    }

    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    document.getElementById(pageId).classList.remove("hidden");

    document.getElementById("logoutBtn").classList.toggle("hidden", !patient);
    document.getElementById("loginLink").classList.toggle("hidden", !!patient);

    if (pageId === "booking" && patient) {
        document.getElementById("patientName").value = patient.name;
    }

    if (pageId === "appointments") {
        displayAppointments();
    }

    if (pageId === "profile") {
        displayProfile();
    }

    window.scrollTo(0, 0);
}

// =====================================
// PATIENT REGISTRATION
// =====================================

document.getElementById("registrationForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const patient = {
        name: document.getElementById("regName").value.trim(),
        dob: document.getElementById("regDob").value,
        gender: document.getElementById("regGender").value,
        phone: document.getElementById("regPhone").value.trim(),
        email: document.getElementById("regEmail").value.trim().toLowerCase(),
        address: document.getElementById("regAddress").value.trim(),
        bloodGroup: document.getElementById("regBlood").value,
        emergency: document.getElementById("regEmergency").value.trim(),
        password: document.getElementById("regPassword").value,
        confirmPassword: document.getElementById("regConfirmPassword").value
    };

    const birthDate = new Date(patient.dob + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (birthDate > today) {
        alert("Date of birth cannot be in the future!");
        return;
    }

    if (!/^[0-9]{10}$/.test(patient.phone) ||
        !/^[0-9]{10}$/.test(patient.emergency)) {
        alert("Enter valid 10-digit phone numbers!");
        return;
    }

    if (patient.password.length < 6) {
        alert("Password must contain at least 6 characters!");
        return;
    }

    if (patient.password !== patient.confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    delete patient.confirmPassword;

    try {
        await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify(patient)
        });

        alert("Registration successful! Please login.");
        document.getElementById("registrationForm").reset();
        showPage("login");

    } catch (error) {
        alert(error.message);
    }
});

// =====================================
// PATIENT LOGIN
// =====================================

document.getElementById("loginForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    try {
        const data = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });

        localStorage.setItem("token", data.token);
        localStorage.setItem("currentPatient", JSON.stringify(data.patient));

        alert("Welcome " + data.patient.name + "!");

        document.getElementById("loginForm").reset();
        showPage("home");

    } catch (error) {
        alert(error.message);
    }
});

// =====================================
// PATIENT LOGOUT
// =====================================

function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("currentPatient");

    alert("Logged out successfully!");
    showPage("home");
}

// =====================================
// LOAD DOCTORS
// =====================================

function loadDoctors() {
    const specialization = document.getElementById("specialization").value;
    const doctorSelect = document.getElementById("doctor");

    doctorSelect.innerHTML = '<option value="">Select Doctor</option>';

    if (doctors[specialization]) {
        doctors[specialization].forEach(doctor => {
            const option = document.createElement("option");
            option.value = doctor;
            option.textContent = doctor;
            doctorSelect.appendChild(option);
        });
    }
}

// =====================================
// BOOK APPOINTMENT
// =====================================

async function bookAppointment() {
    const patient = getCurrentPatient();

    if (!patient || !getToken()) {
        alert("Please login first!");
        showPage("login");
        return;
    }

    const specialization = document.getElementById("specialization").value;
    const doctor = document.getElementById("doctor").value;
    const date = document.getElementById("date").value;
    const time = document.getElementById("time").value;

    if (!specialization || !doctor || !date || !time) {
        alert("Please fill all appointment details!");
        return;
    }

    const selectedDate = new Date(date + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
        alert("Please select today or a future date!");
        return;
    }

    try {
        await apiRequest("/appointments", {
            method: "POST",
            body: JSON.stringify({
                specialization,
                doctor,
                date,
                time
            })
        });

        alert("Appointment booked successfully!");

        document.getElementById("specialization").value = "";
        document.getElementById("doctor").innerHTML =
            '<option value="">Select Doctor</option>';
        document.getElementById("date").value = "";
        document.getElementById("time").value = "";

        showPage("appointments");

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// DISPLAY APPOINTMENTS
// =====================================

async function displayAppointments() {
    const list = document.getElementById("appointmentList");
    list.innerHTML = "Loading appointments...";

    if (!getToken()) {
        list.textContent = "Please login to view appointments.";
        return;
    }

    try {
        const appointments = await apiRequest("/appointments");

        list.innerHTML = "";

        if (appointments.length === 0) {
            list.textContent = "No appointments booked yet.";
            return;
        }

        appointments.forEach(appointment => {
            const card = document.createElement("div");
            card.className = "appointment-card";

            const heading = document.createElement("h3");
            heading.textContent = appointment.doctor;

            const details = document.createElement("p");
            details.textContent =
                "Patient: " + appointment.patientName +
                " | Specialization: " + appointment.specialization +
                " | Date: " + appointment.date +
                " | Time: " + appointment.time +
                " | Status: " + appointment.status;

            card.appendChild(heading);
            card.appendChild(details);

            if (appointment.status === "Booked") {
                const cancelButton = document.createElement("button");
                cancelButton.className = "cancel-btn";
                cancelButton.textContent = "Cancel Appointment";

                cancelButton.onclick = function() {
                    cancelAppointment(appointment._id);
                };

                card.appendChild(cancelButton);
            }

            list.appendChild(card);
        });

    } catch (error) {
        list.textContent = error.message;
    }
}

// =====================================
// CANCEL APPOINTMENT
// =====================================

async function cancelAppointment(id) {
    const confirmCancel = confirm(
        "Are you sure you want to cancel this appointment?"
    );

    if (!confirmCancel) return;

    try {
        await apiRequest(`/appointments/${id}`, {
            method: "DELETE"
        });

        alert("Appointment cancelled successfully!");
        displayAppointments();

    } catch (error) {
        alert(error.message);
    }
}

// =====================================
// PATIENT PROFILE
// =====================================

function displayProfile() {
    const patient = getCurrentPatient();
    const profile = document.getElementById("profileDetails");

    profile.innerHTML = "";

    if (!patient) {
        profile.textContent = "Patient profile not found.";
        return;
    }

    const fields = [
        ["Full Name", patient.name],
        ["Email Address", patient.email],
        ["Date of Birth", patient.dob],
        ["Gender", patient.gender],
        ["Phone Number", patient.phone],
        ["Address", patient.address],
        ["Blood Group", patient.bloodGroup],
        ["Emergency Contact", patient.emergency]
    ];

    fields.forEach(([label, value]) => {
        const row = document.createElement("div");
        row.className = "profile-row";

        const strong = document.createElement("strong");
        strong.textContent = label + ": ";

        row.appendChild(strong);
        row.appendChild(document.createTextNode(value || ""));

        profile.appendChild(row);
    });
}

// =====================================
// SET MINIMUM APPOINTMENT DATE
// =====================================

const dateInput = document.getElementById("date");

if (dateInput) {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.min = `${year}-${month}-${day}`;
}

// =====================================
// INITIAL PAGE
// =====================================

showPage("home");
