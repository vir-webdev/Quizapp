
import mongoose from "mongoose";

const resultSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      default: null,
    },

    quizId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quizzes",
      required: true,
    },

    totalQuestions: {
      type: Number,
      required: true,
    },

    correctCount: {
      type: Number,
      default: 0,
    },

    wrongCount: {
      type: Number,
      default: 0,
    },

    unansweredCount: {
      type: Number,
      default: 0,
    },

    score: {
      type: Number,
      default: 0,
    },

    totalMarks: {
      type: Number,
      default: 0,
    },

    percentage: {
      type: Number,
      default: 0,
    },

    timeTaken: {
      type: Number,
      default: 0,
    },

    answers: [
      {
        questionId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Questions",
        },
        selectedAnswer: {
          type: String,
          default: null,
        },
        correctAnswer: String,
        isCorrect: {
          type: Boolean,
          default: false,
        },
      },
    ],

    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const Result = mongoose.model("Result", resultSchema);

export default Result;
