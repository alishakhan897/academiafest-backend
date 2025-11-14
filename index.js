import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";


dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());


mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB Connected Successfully"))
    .catch((err) => console.error("MongoDB Connection Error:", err));


const studentsch = new mongoose.Schema({
    interestedin: String,
    name: String,
    gender: String,
    mobile: String,
    whatsapp: String,
    parentMobile: String,
    email: String,
    city: String,
    course: [String],
    eventInterest: String,
    firstReferral: {
        name: String,
        mobile: String,
    },
    secondReferral: {
        name: String,
        mobile: String,
    },
    source: String,
}) 

const Student = mongoose.model("student", studentsch); 
app.post("/api/student", async (req, res) => {
  try {
    const newStudent = new Student(req.body);
    await newStudent.save();
    res.status(201).json({ message: "Student data saved successfully!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error saving student data" });
  }
});

app.get("/api/studentdata" , async(req , res) => {
  try {
    const students = await Student.find({});
    res.json(students);
  } catch (err) {
    console.log("Error fetching student data:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
})
 
app.delete("/api/studentdata/:id", async (req, res) => {
  try {
    await Student.findByIdAndDelete(req.params.id);
    res.json({ message: "Student deleted" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting student" });
  }
});

app.put("/api/studentdata/:id", async (req, res) => {
  try {
    const updated = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Update failed" });
  }
});







app.listen(process.env.PORT || 5000, () => {
    console.log(`Server running on port ${process.env.PORT || 5000}`);
});

