import Users from "../models/users.js";
import Quizzes from "../models/Quizees.js";
import Questions from "../models/Questions.js";
import Result from "../models/Result.js";

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalStudents,
      totalQuizzes,
      totalQuestions,
      totalAttempts
    ] = await Promise.all([
      Users.countDocuments({ role: "user" }),
      Quizzes.countDocuments(),
      Questions.countDocuments(),
      Result.countDocuments()
    ]);

    res.status(200).json({
      success: true,
      totalStudents,
      totalQuizzes,
      totalQuestions,
      totalAttempts
    });

  } catch (error) {
    console.error("Dashboard error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics",
      error: error.message
    });
  }
};