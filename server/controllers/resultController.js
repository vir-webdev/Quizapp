import mongoose from "mongoose";
import Result from "../models/Result.js";
import Questions from "../models/Questions.js";

export const submitQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { answers, timeTaken } = req.body;

    // 1. Validate quiz ID
    if (!mongoose.Types.ObjectId.isValid(quizId)) {
      return res.status(400).json({
        message: "Invalid quiz ID",
      });
    }

    // 2. Validate answers
    if (!Array.isArray(answers)) {
      return res.status(400).json({
        message: "Answers must be an array",
      });
    }

    // 3. Get questions from MongoDB
    const questions = await Questions.find({ quizId });

    if (!questions.length) {
      return res.status(404).json({
        message: "No questions found for this quiz",
      });
    }

    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let score = 0;
    let totalMarks = 0;

    // 4. Calculate result
    const answerDetails = questions.map((question) => {
      const submittedAnswer = answers.find(
        (answer) =>
          answer.questionId?.toString() === question._id.toString()
      );

      const selectedAnswer =
        submittedAnswer?.selectedAnswer ?? null;

      const marks = Number(question.marks) || 1;

      totalMarks += marks;

      const isAnswered =
        selectedAnswer !== null &&
        selectedAnswer !== undefined &&
        selectedAnswer !== "";

      // Compare answers as strings
      const isCorrect =
        isAnswered &&
        String(selectedAnswer).trim() ===
          String(question.correctAnswer).trim();

      if (!isAnswered) {
        unansweredCount++;
      } else if (isCorrect) {
        correctCount++;
        score += marks;
      } else {
        wrongCount++;
      }

      return {
        questionId: question._id,
        selectedAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect: Boolean(isCorrect),
      };
    });

    // 5. Calculate percentage
    const percentage =
      totalMarks > 0
        ? Number(((score / totalMarks) * 100).toFixed(2))
        : 0;

    // 6. Save result in MongoDB
    const result = await Result.create({
      userId: req.user?._id || null,
      quizId,
      totalQuestions: questions.length,
      correctCount,
      wrongCount,
      unansweredCount,
      score,
      totalMarks,
      percentage,
      timeTaken: Math.max(0, Number(timeTaken) || 0),
      answers: answerDetails,
    });

    console.log("Quiz result saved:", result._id);

    // 7. Send response
    return res.status(201).json({
      success: true,
      message: "Quiz result saved successfully",
      result,
    });

  } catch (error) {
    console.error("SUBMIT QUIZ ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to save quiz result",
      error: error.message,
    });
  }
};
