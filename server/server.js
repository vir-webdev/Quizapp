import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { GoogleGenAI } from "@google/genai";
import OpenAI from "openai";

import users from "./models/users.js";
import Quizees from "./models/Quizees.js";
import Questions from "./models/Questions.js";
import transporter from "./config/mailer.js";
import session from "express-session";
import crypto from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import questionRoutes from "./routes/questionRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";

// ==========  Connection ===============  //

import connectDB from "./config/db.js";
connectDB();
import compression from "compression";



// ================= AI INITIALIZATION =================

// Gemini is optional if OpenAI is configured.
const ai = process.env.GEMINI_API_KEY
    ? new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    })
    : null;

// OpenAI is optional if Gemini is configured.
const openai = process.env.OPENAI_API_KEY
    ? new OpenAI({
        apiKey: process.env.OPENAI_API_KEY
    })
    : null;

const PRIMARY_MODEL =
    process.env.GEMINI_MODEL || "gemini-3.8-flash";

const FALLBACK_MODEL =
    process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite";

const OPENAI_MODEL =
    process.env.OPENAI_MODEL || "gpt-5-mini";

if (!ai && !openai) {
    console.warn("WARNING: No AI provider configured.");
} else {
    console.log("Gemini available:", Boolean(ai));
    console.log("OpenAI available:", Boolean(openai));
}

// ================= COMMON HELPERS =================

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

const isRetryableError = error => {
    const status = Number(error.status || error.statusCode);

    return [
        408, 409, 425, 429,
        500, 502, 503, 504
    ].includes(status);
};

// ================= GEMINI GENERATION =================

const generateGemini = async (prompt, model, maxRetries = 2) => {

    if (!ai) {
        throw new Error("Gemini API key is not configured");
    }

    for (let attempt = 1; attempt <= maxRetries; attempt++) {

        try {
            console.log(
                `Gemini: ${model}, attempt ${attempt}`
            );

            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    responseMimeType: "application/json"
                }
            });

            if (!response.text) {
                throw new Error("Gemini returned an empty response");
            }

            return response.text;

        } catch (error) {

            console.error(
                `Gemini ${model} failed:`,
                error.message
            );

            if (
                !isRetryableError(error) ||
                attempt === maxRetries
            ) {
                throw error;
            }

            const delay = 2000 * Math.pow(2, attempt - 1);

            console.log(`Retrying Gemini after ${delay}ms`);

            await sleep(delay);
        }
    }

    throw new Error("Gemini generation failed");
};

// ================= OPENAI GENERATION =================

const generateOpenAI = async (prompt) => {

    if (!openai) {
        throw new Error("OpenAI API key is not configured");
    }

    console.log(`Trying OpenAI model: ${OPENAI_MODEL}`);

    const response = await openai.responses.create({
        model: OPENAI_MODEL,
        input: prompt
    });

    if (!response.output_text) {
        throw new Error("OpenAI returned an empty response");
    }

    return response.output_text;
};

// ================= TRANSLATION VALIDATION =================

// Both Gemini and GPT must return the same JSON structure.
const validateTranslation = (responseText, questions) => {

    const cleanText = responseText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/, "")
        .replace(/\s*```$/, "")
        .trim();

    const result = JSON.parse(cleanText);

    if (
        !result ||
        !Array.isArray(result.translations) ||
        result.translations.length !== questions.length
    ) {
        throw new Error("Invalid translation response");
    }

    const originalMap = new Map(
        questions.map(q => [
            String(q.questionId),
            q
        ])
    );

    const translatedMap = new Map();

    for (const translated of result.translations) {

        const id = String(translated.questionId);
        const original = originalMap.get(id);

        if (
            !original ||
            translatedMap.has(id) ||
            typeof translated.question !== "string" ||
            !translated.question.trim() ||
            !Array.isArray(translated.options) ||
            translated.options.length !== original.options.length ||
            translated.options.some(
                option =>
                    typeof option !== "string" ||
                    !option.trim()
            )
        ) {
            throw new Error("Invalid translated question or options");
        }

        translatedMap.set(id, {
            questionId: id,
            question: translated.question,
            options: translated.options
        });
    }

    // Keep the original question order.
    const translations = questions.map(question =>
        translatedMap.get(String(question.questionId))
    );

    if (translations.some(item => !item)) {
        throw new Error("Some questions were not translated");
    }

    return translations;
};

// ================= GEMINI + GPT FALLBACK =================

const generateTranslation = async (prompt, questions) => {

    const errors = [];

    // 1. Try Gemini primary model.
    if (ai) {
        try {
            const responseText = await generateGemini(
                prompt,
                PRIMARY_MODEL,
                2
            );

            const translations = validateTranslation(
                responseText,
                questions
            );

            return {
                provider: "Gemini",
                model: PRIMARY_MODEL,
                translations
            };

        } catch (error) {
            console.error(
                "Gemini primary failed:",
                error.message
            );

            errors.push(`Gemini primary: ${error.message}`);
        }

        // 2. Try Gemini fallback model.
        if (FALLBACK_MODEL !== PRIMARY_MODEL) {
            try {
                console.log("Trying Gemini fallback model");

                const responseText = await generateGemini(
                    prompt,
                    FALLBACK_MODEL,
                    2
                );

                const translations = validateTranslation(
                    responseText,
                    questions
                );

                return {
                    provider: "Gemini",
                    model: FALLBACK_MODEL,
                    translations
                };

            } catch (error) {
                console.error(
                    "Gemini fallback failed:",
                    error.message
                );

                errors.push(`Gemini fallback: ${error.message}`);
            }
        }
    }

    // 3. If Gemini fails, try OpenAI GPT.
    if (openai) {
        try {
            console.log("Gemini unavailable. Switching to OpenAI GPT.");

            const responseText = await generateOpenAI(prompt);

            const translations = validateTranslation(
                responseText,
                questions
            );

            return {
                provider: "OpenAI",
                model: OPENAI_MODEL,
                translations
            };

        } catch (error) {
            console.error(
                "OpenAI translation failed:",
                error.message
            );

            errors.push(`OpenAI: ${error.message}`);
        }
    }

    // 4. Both providers failed.
    const finalError = new Error(
        "All translation providers failed: " + errors.join(" | ")
    );

    finalError.status = errors.some(error =>
        /429|quota|rate limit/i.test(error)
    ) ? 429 : 503;

    throw finalError;
};

// ================= EXPRESS INITIALIZATION =================

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cors());
app.use(compression());


// ================= DATABASE CONNECTION =================

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch(error => {
        console.error("MongoDB connection error:", error);
    });

// ================= HOME API =================

app.get("/", (req, res) => {
    res.status(200).send(
        "Quiz App Backend is Running Successfully!"
    );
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

// app.post("/submitquiz/:quizId", async (req, res) => {
//     try {
//         const { quizId } = req.params;
//         const { answers } = req.body;

//         if (!mongoose.Types.ObjectId.isValid(quizId)) {
//             return res.status(400).json({
//                 message: "Invalid quiz ID"
//             });
//         }

//         if (!Array.isArray(answers)) {
//             return res.status(400).json({
//                 message: "Invalid answers format"
//             });
//         }

//         const questions = await Questions.find({
//             quizId: new mongoose.Types.ObjectId(quizId)
//         });

//         if (!questions.length) {
//             return res.status(404).json({
//                 message: "No questions found"
//             });
//         }

//         const answerMap = new Map(
//             answers.map(answer => [
//                 String(answer.questionId),
//                 answer.selectedAnswer
//             ])
//         );

//         let score = 0;
//         let correctCount = 0;
//         let wrongCount = 0;
//         let unansweredCount = 0;

//         const results = questions.map(question => {
//             const selectedAnswer =
//                 answerMap.get(question._id.toString()) || null;

//             const isCorrect =
//                 selectedAnswer === question.correctAnswer;

//             const marks = Number(question.marks || 1);

//             let marksAwarded = 0;

//             if (!selectedAnswer) {
//                 unansweredCount++;
//             } else if (isCorrect) {
//                 correctCount++;
//                 marksAwarded = marks;
//                 score += marks;
//             } else {
//                 wrongCount++;
//             }

//             return {
//                 questionId: question._id,
//                 question: question.question,
//                 options: question.options,
//                 selectedAnswer,
//                 correctAnswer: question.correctAnswer,
//                 isCorrect,
//                 marks,
//                 marksAwarded
//             };
//         });

//         const totalMarks = questions.reduce(
//             (total, question) =>
//                 total + Number(question.marks || 1),
//             0
//         );

//         const percentage = totalMarks > 0
//             ? Number(((score / totalMarks) * 100).toFixed(2))
//             : 0;

//         return res.status(200).json({
//             success: true,
//             message: "Quiz submitted successfully",
//             result: {
//                 totalQuestions: questions.length,
//                 totalMarks,
//                 score,
//                 percentage,
//                 correctCount,
//                 wrongCount,
//                 unansweredCount,
//                 results
//             }
//         });

//     } catch (error) {
//         console.error("Quiz Submission Error:", error);

//         return res.status(500).json({
//             message: "Failed to submit quiz"
//         });
//     }
// });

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

// ================= GEMINI + GPT QUIZ TRANSLATION API =================

app.post("/translate-quiz", async (req, res) => {
    try {
        const { questions, targetLanguage } = req.body;

        // Validate request.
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

        const validQuestions = questions.every(question =>
            question.questionId &&
            typeof question.question === "string" &&
            Array.isArray(question.options) &&
            question.options.every(option => typeof option === "string")
        );

        if (!validQuestions) {
            return res.status(400).json({
                success: false,
                message: "Invalid question data"
            });
        }

        const ids = questions.map(q => String(q.questionId));

        if (new Set(ids).size !== ids.length) {
            return res.status(400).json({
                success: false,
                message: "Duplicate question IDs found"
            });
        }

        const prompt = `
You are a professional quiz translator.

Translate this quiz into ${targetLanguage}.

Rules:
1. Translate every question.
2. Translate every option.
3. Preserve the original meaning.
4. Maintain exact option order.
5. Do not add or remove options.
6. Keep questionId exactly unchanged.
7. Do not translate question IDs.
8. Preserve code, programming keywords, numbers and formulas.
9. Return valid JSON only.
10. Do not include Markdown or code fences.
11. Do not provide explanations outside JSON.

Expected JSON format:
{
    "translations": [
        {
            "questionId": "original_id",
            "question": "Translated question",
            "options": ["Option 1", "Option 2"]
        }
    ]
}

Questions:
${JSON.stringify(questions)}
`;

        // Gemini first, GPT automatically if Gemini fails.
        const result = await generateTranslation(
            prompt,
            questions
        );

        console.log(
            `Translation successful using ${result.provider} (${result.model})`
        );

        return res.status(200).json({
            success: true,
            targetLanguage,
            provider: result.provider,
            translations: result.translations
        });

    } catch (error) {

        console.error("Translation Error:", error);

        const status = Number(error.status);

        const responseStatus =
            status === 429 ? 429 :
            503;

        return res.status(responseStatus).json({
            success: false,
            message:
                responseStatus === 429
                    ? "Both translation providers are rate limited. Please try again later."
                    : "Translation services are temporarily unavailable. Please try again.",
            error: error.message
        });
    }
});




//   google auth




app.set("trust proxy", 1);      
app.use(express.json());

// Google OAuth configuration
const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_CALLBACK_URL
);

// Session configuration
app.use(
  session({
    name: "quizapp.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000
    }
  })
);
// Start Google login
app.get("/auth/google", async (req, res, next) => {
  try {
    const state = crypto.randomBytes(32).toString("hex");
    const nonce = crypto.randomBytes(32).toString("hex");

    const { codeVerifier, codeChallenge } =
      await googleClient.generateCodeVerifierAsync();

    req.session.oauthState = state;
    req.session.oauthNonce = nonce;
    req.session.codeVerifier = codeVerifier;

    const url = googleClient.generateAuthUrl({
      scope: ["openid", "email", "profile"],
      state,
      nonce,
      access_type: "online",
      code_challenge: codeChallenge,
      code_challenge_method: "S256"
    });

    req.session.save(err => {
      if (err) return next(err);
      res.redirect(url);
    });

  } catch (error) {
    next(error);
  }
});

// Google callback
app.get("/auth/google/callback", async (req, res, next) => {
  try {
    const { code, state, error } = req.query;

    if (error) {
      return res.status(401).send("Google login cancelled");
    }

    if (
      !state ||
      state !== req.session.oauthState
    ) {
      return res.status(400).send("Invalid OAuth state");
    }

    const codeVerifier = req.session.codeVerifier;
    const expectedNonce = req.session.oauthNonce;

    delete req.session.oauthState;
    delete req.session.codeVerifier;
    delete req.session.oauthNonce;

    if (!code || !codeVerifier || !expectedNonce) {
      return res.status(400).send("Invalid OAuth callback");
    }

    // Exchange authorization code for tokens
    const { tokens } = await googleClient.getToken({
      code,
      codeVerifier
    });

    if (!tokens.id_token) {
      return res.status(401).send("ID token missing");
    }

    // Verify Google identity
    const ticket = await googleClient.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      payload.nonce !== expectedNonce ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return res.status(401).send("Invalid Google account");
    }

    // Create application session
    req.session.regenerate(err => {
      if (err) return next(err);

      req.session.user = {
        googleId: payload.sub,
        name: payload.name,
        email: payload.email,
        picture: payload.picture
      };

      req.session.save(saveError => {
        if (saveError) return next(saveError);

        res.redirect(process.env.FRONTEND_URL || "/dashboard");
      });
    });

  } catch (error) {
    console.error("Google OAuth error:", error);
    next(error);
  }
});

// Get logged-in user
app.get("/auth/me", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({
      success: false,
      message: "Not logged in"
    });
  }

  res.json({
    success: true,
    user: req.session.user
  });
});

// Protected profile
app.get("/profile", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({
      message: "Please login first"
    });
  }

  res.json({
    success: true,
    user: req.session.user
  });
});

// Logout
app.post("/logout", (req, res, next) => {
  req.session.destroy(err => {
    if (err) return next(err);

    res.clearCookie("quizapp.sid", {
      httpOnly: true,
      secure: true,
      sameSite: "lax"
    });

    res.json({ success: true, message: "Logged out" });
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    success: false,
    message: "Server error"
  });
});


// fetch question

app.use("/api/questions", questionRoutes);

app.use("/api/dashboard", dashboardRoutes);



// RESULT


import resultRoutes from "./routes/resultRoutes.js";

app.use("/api/results", resultRoutes);

app.use(express.json());

app.use("/", resultRoutes);
import resultfetchRoutes from "./routes/resultfetchRoutes.js";

app.use("/api/resultsfetch", resultfetchRoutes);
app.use("/getquestions", questionRoutes);




// ================= START SERVER =================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
