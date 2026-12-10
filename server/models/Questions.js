
import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
    quizId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Quizzes",
        required: true
    },

    question: {
        type: String,
        required: true
    },

    options: {
        type: [String],
        required: true
    },

    correctAnswer: {
        type: String,
        required: true
    },

    marks: {
        type: Number,
        default: 1
    }
});

const Questions = mongoose.model(
    "Questions",
    questionSchema,
    "Questions"
);

export default Questions;
