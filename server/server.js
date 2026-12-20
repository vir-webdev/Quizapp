
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { GoogleGenAI } from "@google/genai";

import users from "./models/users.js";
import Quizees from "./models/Quizees.js";
import Questions from "./models/Questions.js";
import transporter from "./config/mailer.js";

// Load environment variables
dotenv.config();

// Validate required environment variables
if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing from environment variables");
}

if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing from environment variables");
}

// Initialize Gemini AI

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

console.log("Gemini initialized:", !!ai);

// Initialize Express
const app = express();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cors());

// ================= DATABASE CONNECTION =================

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch((error) => {
        console.error("MongoDB connection error:", error);
    });


// ================= HOME API =================

app.get("/", (req, res) => {
    res.status(200).send("Quiz App Backend is Running Successfully!");
});


// ================= REGISTRATION API =================

app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await users.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new users({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "user"
        });

        await newUser.save();

        return res.status(201).json({
            success: true,
            message: "Registration successful"
        });

    } catch (error) {
        console.error("Registration Error:", error);

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});


// ================= LOGIN API =================

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await users.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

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

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});


// ================= FETCH USERS API =================

app.get("/getdata", async (req, res) => {
    try {
        const data = await users.find().select("-password");

        return res.status(200).json(data);

    } catch (error) {
        console.error("Fetch Users Error:", error);

        return res.status(500).json({
            message: "Fetch users failed"
        });
    }
});


// ================= FETCH QUIZZES API =================

app.get("/getquiz", async (req, res) => {
    try {
        const data = await Quizees.find();

        return res.status(200).json(data);

    } catch (error) {
        console.error("Fetch Quizzes Error:", error);

        return res.status(500).json({
            message: "Fetch quizzes failed"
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
        console.error("Fetch Questions Error:", error);

        return res.status(500).json({
            message: error.message
        });
    }
});


// ================= SUBMIT QUIZ API =================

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

        return res.status(200).json({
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
        console.error("Quiz Submission Error:", error);

        return res.status(500).json({
            message: "Failed to submit quiz"
        });
    }
});


// ================= TEST EMAIL API =================

app.post("/test-email", async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const info = await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: "Quiz App Email Test",
            text: "Your Brevo SMTP integration is working!"
        });

        return res.status(200).json({
            success: true,
            message: "Email sent successfully",
            messageId: info.messageId
        });

    } catch (error) {
        console.error("Email Error:", error);

        return res.status(500).json({
            success: false,
            message: "Email sending failed",
            error: error.message
        });
    }
});


// ================= GEMINI QUIZ TRANSLATION API =================

app.post("/translate-quiz", async (req, res) => {
    try {
        const { questions, targetLanguage } = req.body;

        // Validate request
        if (!Array.isArray(questions) || !targetLanguage) {
            return res.status(400).json({
                success: false,
                message: "Questions and target language are required"
            });
        }

        if (questions.length === 0 || questions.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Provide between 1 and 50 questions"
            });
        }

        const prompt = `
Translate this quiz into ${targetLanguage}.

Rules:
1. Translate questions and options.
2. Preserve the original meaning.
3. Maintain option order.
4. Do not add or remove options.
5. Keep question IDs unchanged.
6. Do not translate question IDs.
7. Return valid JSON only.
8. Do not include Markdown or code fences.

Expected format:
{
    "translations": [
        {
            "questionId": "123",
            "question": "Translated question",
            "options": ["Option 1", "Option 2"]
        }
    ]
}

Questions:
${JSON.stringify(questions)}
`;

        // Generate translation using Gemini
        const response = await ai.models.generateContent({
            model:"gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        // Read Gemini response
        const responseText = response.text;

        if (!responseText) {
            throw new Error("Gemini returned an empty response");
        }

        const result = JSON.parse(responseText);

        // Validate translation response
        if (
            !Array.isArray(result.translations) ||
            result.translations.length !== questions.length
        ) {
            throw new Error("Invalid Gemini translation response");
        }

        return res.status(200).json({
            success: true,
            translations: result.translations
        });

    } catch (error) {
        console.error("Gemini Translation Error:", error);

        return res.status(500).json({
            success: false,
            message: "Translation failed",
            error: error.message
        });
    }
});


// ================= START SERVER =================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
