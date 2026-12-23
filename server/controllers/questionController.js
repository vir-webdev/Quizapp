
import Questions from "../models/Questions.js";

export const getAllQuestions = async (req, res) => {
  try {
    const questions = await Questions.find()
      .populate("quizId", "title category difficulty");

    res.status(200).json(questions);

  } catch (error) {
    res.status(500).json({
      message: "Error fetching questions",
      error: error.message
    });
  }
};
