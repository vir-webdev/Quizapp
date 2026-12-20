import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import users from "./models/users.js";
import Quizees from "./models/Quizees.js";
import Questions from "./models/Questions.js";

import transporter from "./config/mailer.js";

import Otp from "./models/Otp.js";
import crypto from "crypto";

dotenv.config();

const app = express();
app.use(express.urlencoded({ extended: true }));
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

// ================= TEST EMAIL API =================

app.post("/test-email", async (req, res) => {

    try {

        console.log("Received:", req.body);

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

        res.status(200).json({
            message: "Email sent successfully",
            messageId: info.messageId
        });

    } catch (error) {

        console.log("Email Error:", error);

        res.status(500).json({
            message: "Email sending failed",
            error: error.message
        });

    }

});



// // ================= SEND REGISTRATION OTP =================

// app.post("/api/auth/send-otp", async (req, res) => {
//     try {
//         const { name, email, password } = req.body;

//         if (!name || !email || !password) {
//             return res.status(400).json({
//                 message: "Name, email and password are required"
//             });
//         }

//         const normalizedEmail = email.trim().toLowerCase();

//         if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
//             return res.status(400).json({
//                 message: "Invalid email address"
//             });
//         }

//         if (password.length < 8) {
//             return res.status(400).json({
//                 message: "Password must be at least 8 characters"
//             });
//         }

//         // Check whether user already exists
//         const existingUser = await users.findOne({
//             email: normalizedEmail
//         });

//         if (existingUser) {
//             return res.status(409).json({
//                 message: "Email already registered"
//             });
//         }

//         // Generate 6-digit OTP
//         const otp = crypto.randomInt(100000, 1000000).toString();

//         // Hash OTP and password
//         const otpHash = await bcrypt.hash(otp, 10);
//         const hashedPassword = await bcrypt.hash(password, 10);

//         // Save temporary registration data
//         await Otp.findOneAndUpdate(
//             { email: normalizedEmail },
//             {
//                 name: name.trim(),
//                 password: hashedPassword,
//                 otpHash,
//                 expiresAt: new Date(Date.now() + 5 * 60 * 1000),
//                 attempts: 0
//             },
//             {
//                 upsert: true,
//                 new: true,
//                 setDefaultsOnInsert: true
//             }
//         );

//         // Send OTP email
//         try {
//             await transporter.sendMail({
//                 from: process.env.EMAIL_USER,
//                 to: normalizedEmail,
//                 subject: "Quiz App - Email Verification OTP",
//                 text: `Your Quiz App verification OTP is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`
//             });
//         } catch (emailError) {
//             await Otp.deleteOne({ email: normalizedEmail });
//             throw emailError;
//         }

//         return res.status(200).json({
//             message: "OTP sent successfully. Please check your email."
//         });

//     } catch (error) {
//         console.log("Send OTP Error:", error);

//         return res.status(500).json({
//             message: "Failed to send OTP"
//         });
//     }
// });




// // ================= VERIFY OTP AND REGISTER =================

// app.post("/api/auth/verify-otp", async (req, res) => {
//     try {
//         const { email, otp } = req.body;

//         if (!email || !otp) {
//             return res.status(400).json({
//                 message: "Email and OTP are required"
//             });
//         }

//         const normalizedEmail = email.trim().toLowerCase();

//         if (!/^\d{6}$/.test(String(otp))) {
//             return res.status(400).json({
//                 message: "Enter a valid 6-digit OTP"
//             });
//         }

//         const pendingUser = await Otp.findOne({
//             email: normalizedEmail
//         });

//         if (!pendingUser) {
//             return res.status(400).json({
//                 message: "OTP not found. Please request a new OTP."
//             });
//         }

//         if (pendingUser.expiresAt <= new Date()) {
//             await Otp.deleteOne({ _id: pendingUser._id });

//             return res.status(400).json({
//                 message: "OTP expired. Please request a new OTP."
//             });
//         }

//         if (pendingUser.attempts >= 5) {
//             await Otp.deleteOne({ _id: pendingUser._id });

//             return res.status(429).json({
//                 message: "Too many incorrect attempts. Request a new OTP."
//             });
//         }

//         const isValid = await bcrypt.compare(
//             String(otp),
//             pendingUser.otpHash
//         );

//         if (!isValid) {
//             pendingUser.attempts += 1;
//             await pendingUser.save();

//             return res.status(400).json({
//                 message: "Incorrect OTP",
//                 attemptsLeft: 5 - pendingUser.attempts
//             });
//         }

//         // Check again before creating account
//         const existingUser = await users.findOne({
//             email: normalizedEmail
//         });

//         if (existingUser) {
//             await Otp.deleteOne({ _id: pendingUser._id });

//             return res.status(409).json({
//                 message: "Email already registered"
//             });
//         }

//         // Create verified user
//         const newUser = new users({
//             name: pendingUser.name,
//             email: normalizedEmail,
//             password: pendingUser.password,
//             role: "student"
//         });

//         await newUser.save();

//         // Delete temporary OTP record
//         await Otp.deleteOne({ _id: pendingUser._id });

//         return res.status(201).json({
//             message: "Email verified and registration successful"
//         });

//     } catch (error) {
//         console.log("Verify OTP Error:", error);

//         return res.status(500).json({
//             message: "OTP verification failed"
//         });
//     }
// });

//  translate




app.post("/translate-quiz", async (req, res) => {
    try {
        const { questions, targetLanguage } = req.body;

        if (!Array.isArray(questions) || !targetLanguage) {
            return res.status(400).json({
                message: "Questions and target language are required"
            });
        }

        if (questions.length === 0 || questions.length > 50) {
            return res.status(400).json({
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
            6. Return JSON only.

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

        const response = await ai.models.generateContent({
            model: "gemini-3.8-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json"
            }
        });

        const result = JSON.parse(response.text);

        if (!Array.isArray(result.translations) ||
            result.translations.length !== questions.length) {
            throw new Error("Invalid Gemini translation response");
        }

        return res.status(200).json(result);

    } catch (error) {
        console.error("Gemini Translation Error:", error);

        return res.status(500).json({
            message: "Translation failed",
            error: error.message
        });
    }
});

app.get("/check-translation-route", (req, res) => {
    res.json({
        success: true,
        message: "Latest backend code is deployed"
    });
});

// START SERVER

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
