import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import { Server } from "socket.io";
import http from "http";

dotenv.config();

const app = express();
app.use(express.json());

app.use(
  cors({
    origin: "*",
  })
);

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

io.on("connection", (socket) => {
  console.log("User connected: " + socket.id);

  socket.on("disconnect", () => {
    console.log("User disconnected: " + socket.id);
  });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected Successfully"))
  .catch((err) => console.error("MongoDB Connection Error:", err));

// Schema
const studentsch = new mongoose.Schema(
  {
    studyLocation: { type: [String], default: [] },

    studentName: { type: String, required: true, trim: true },
    gender: { type: String, required: true },

    mobileNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      validate: {
        validator: (v) => /^[0-9]{10}$/.test(v),
        message: "Invalid mobile number",
      },
    },

    whatsappNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      validate: {
        validator: (v) => /^[0-9]{10}$/.test(v),
        message: "Invalid WhatsApp number",
      },
    },

    parentMobileNumber: String,
    email: String,
    city: { type: String, required: true, trim: true },

    courses: { type: [String], default: [] },

    event: { type: String, required: true },

    referral1Name: String,
    referral1Mobile: String,
    referral2Name: String,
    referral2Mobile: String,

    source: String,
  },
  { timestamps: true }
);

const Student = mongoose.model("student", studentsch);

// POST Student
app.post("/api/student", async (req, res) => {
  try {
    const { mobileNumber, whatsappNumber } = req.body;

    // Correct Duplicate Check
    const exists = await Student.findOne({
      $or: [
        { mobileNumber: { $in: [mobileNumber, whatsappNumber] } },
        { whatsappNumber: { $in: [mobileNumber, whatsappNumber] } },
      ],
    });

    if (exists) {
      return res.status(400).json({
        message: "This mobile number or WhatsApp number is already registered!",
      });
    }

    const newStudent = new Student(req.body);
    await newStudent.save();

    io.emit("new-student", newStudent);

    return res.status(201).json({
      message: "Student data saved successfully!",
      data: newStudent,
    });
  } catch (error) {
    console.error(error);

    if (error.code === 11000) {
      return res.status(400).json({
        message: "This mobile number or WhatsApp number is already registered!",
      });
    }

    return res.status(500).json({ message: "Error saving student data" });
  }
});

// GET Student Data
app.get("/api/studentdata", async (req, res) => {
  try {
    const students = await Student.find({}).sort({ createdAt: -1 });
    res.json(students);
  } catch (err) {
    console.log("Error fetching student data:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// DELETE Student
app.delete("/api/studentdata/:id", async (req, res) => {
  try {
    await Student.findByIdAndDelete(req.params.id);

    io.emit("delete-student", req.params.id);

    res.json({ message: "Student deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting student" });
  }
});

// UPDATE Student
app.put("/api/studentdata/:id", async (req, res) => {
  try {
    const { mobileNumber, whatsappNumber } = req.body;

    // Duplicate Check (Self record exclude)
    const exists = await Student.findOne({
      _id: { $ne: req.params.id },
      $or: [
        { mobileNumber: { $in: [mobileNumber, whatsappNumber] } },
        { whatsappNumber: { $in: [mobileNumber, whatsappNumber] } },
      ],
    });

    if (exists) {
      return res.status(400).json({
        message: "This mobile number or WhatsApp number is already registered!",
      });
    }

    const updated = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    io.emit("update-student", updated);

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Update failed" });
  }
});

// Start Server
server.listen(process.env.PORT || 5000, () => {
  console.log(`Server running on port ${process.env.PORT || 5000}`);
});
