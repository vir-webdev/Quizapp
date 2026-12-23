import express from "express";
import { submitQuiz } from "../controllers/resultController.js";

const router = express.Router();

router.post("/submitquiz/:quizId", submitQuiz);

export default router;