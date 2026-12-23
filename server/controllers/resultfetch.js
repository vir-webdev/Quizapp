import Result from "../models/Result.js";

export const getAllResults = async (req, res) => {
  try {
    const results = await Result.find()
      .populate("userId", "name email")
      .populate("quizId", "title category")
      .sort({ completedAt: -1 });

    res.status(200).json({
      success: true,
      results
    });

  } catch (error) {
    console.error("Fetch Results Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
