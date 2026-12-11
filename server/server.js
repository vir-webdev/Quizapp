import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import users from "./models/users.js";
import Quizees from "./models/Quizees.js";
import Questions from "./models/Questions.js";

dotenv.config();

const app = express();

app.use(express.json());
app.use(cors());


// connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch((error) => {
        console.log("MongoDB connection error:", error);
    });


// ================= REGISTRATION API =================

app.post("/api/auth/register", async (req, res) => {

    try {

        const { name, email, password } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Check existing user
        const existingUser = await users.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user
        const newUser = new users({
            name,
            email,
            password: hashedPassword,
            role: "user"
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {

        console.log("Registration Error:", error);

        res.status(500).json({
            message: "Registration failed"
        });

    }

});


// ================= LOGIN API =================

app.post("/api/auth/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        // Check required fields
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find user
        const user = await users.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Compare password
        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user._id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {

        console.log("Login Error:", error);

        res.status(500).json({
            message: "Login failed"
        });

    }

});


// fetch users
app.get("/", (req, res) => {
    res.send("Quiz App Backend is Running Successfully!");
});
app.get("/getdata", async (req, res) => {

    try {

        const data = await users.find().select("-password");

        res.json(data);

    } catch (error) {

        res.status(500).json({
            message: "fetch users failed"
        });

    }

});

// fatch quzees

app.get("/getquiz", async (req, res) => {

    try {

        const data = await Quizees.find();

        res.json(data);

    } catch (error) {

        res.status(500).json({
            message: "fetch users failed"
        });

    }

});




// ================= FETCH QUIZ QUESTIONS =================



app.get("/getquestions/:quizId", async (req, res) => {
    try {
        const { quizId } = req.params;

        const questions = await Questions.find({
            quizId: quizId
        });

        console.log("Database:", mongoose.connection.name);
        console.log("Question collection:", Questions.collection.name);
        console.log("Quiz ID:", quizId);
        console.log("Found:", questions.length);

        return res.status(200).json({
            success: true,
            questions
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: error.message
        });
    }
});




app.post("/submitquiz/:quizId", async (req, res) => {
    try {
        const { quizId } = req.params;
        const { answers } = req.body;

        if (!mongoose.Types.ObjectId.isValid(quizId)) {
            return res.status(400).json({
                message: "Invalid quiz ID"
            });
        }

        if (!Array.isArray(answers)) {
            return res.status(400).json({
                message: "Invalid answers format"
            });
        }

        const questions = await Questions.find({
            quizId: new mongoose.Types.ObjectId(quizId)
        });

        if (!questions.length) {
            return res.status(404).json({
                message: "No questions found"
            });
        }

        const answerMap = new Map(
            answers.map(answer => [
                String(answer.questionId),
                answer.selectedAnswer
            ])
        );

        let score = 0;
        let correctCount = 0;
        let wrongCount = 0;
        let unansweredCount = 0;

        const results = questions.map(question => {
            const selectedAnswer =
                answerMap.get(question._id.toString()) || null;

            const isCorrect =
                selectedAnswer === question.correctAnswer;

            const marks = Number(question.marks || 1);

            let marksAwarded = 0;

            if (!selectedAnswer) {
                unansweredCount++;
            } else if (isCorrect) {
                correctCount++;
                marksAwarded = marks;
                score += marks;
            } else {
                wrongCount++;
            }

            return {
                questionId: question._id,
                question: question.question,
                options: question.options,
                selectedAnswer,
                correctAnswer: question.correctAnswer,
                isCorrect,
                marks,
                marksAwarded
            };
        });

        const totalMarks = questions.reduce(
            (total, question) =>
                total + Number(question.marks || 1),
            0
        );

        const percentage = totalMarks > 0
            ? Number(((score / totalMarks) * 100).toFixed(2))
            : 0;

        res.status(200).json({
            success: true,
            message: "Quiz submitted successfully",
            result: {
                totalQuestions: questions.length,
                totalMarks,
                score,
                percentage,
                correctCount,
                wrongCount,
                unansweredCount,
                results
            }
        });

    } catch (error) {
        console.log("Quiz Submission Error:", error);

        res.status(500).json({
            message: "Failed to submit quiz"
        });
    }
});




// START SERVER

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
