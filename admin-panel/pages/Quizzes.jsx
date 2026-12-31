import { useState } from "react";

export default function Quizzes() {
  const [quizzes, setQuizzes] = useState([
    {
      id: 1,
      title: "JavaScript Quiz",
      category: "Programming",
      difficulty: "Easy",
      duration: 30,
      totalQuestions: 10,
      isActive: true,
    },
    {
      id: 2,
      title: "React Quiz",
      category: "Web Development",
      difficulty: "Medium",
      duration: 45,
      totalQuestions: 20,
      isActive: true,
    },
    {
      id: 3,
      title: "Python Quiz",
      category: "Programming",
      difficulty: "Hard",
      duration: 60,
      totalQuestions: 25,
      isActive: false,
    },
  ]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("Easy");
  const [duration, setDuration] = useState("");
  const [totalQuestions, setTotalQuestions] = useState("");

  function addQuiz() {
    if (
      !title.trim() ||
      !category.trim() ||
      Number(duration) <= 0 ||
      Number(totalQuestions) <= 0
    )
      return;

    setQuizzes((prev) => [
      ...prev,
      {
        id: Date.now(),
        title: title.trim(),
        category: category.trim(),
        difficulty,
        duration: Number(duration),
        totalQuestions: Number(totalQuestions),
        isActive: true,
      },
    ]);

    setTitle("");
    setCategory("");
    setDifficulty("Easy");
    setDuration("");
    setTotalQuestions("");
  }

  function deleteQuiz(id) {
    setQuizzes((prev) => prev.filter((quiz) => quiz.id !== id));
  }

  function toggleStatus(id) {
    setQuizzes((prev) =>
      prev.map((quiz) =>
        quiz.id === id ? { ...quiz, isActive: !quiz.isActive } : quiz,
      ),
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Quizzes</h2>
          <p>Manage your quiz collection.</p>
        </div>
      </div>

      {/* Add Quiz */}
      <div className="panel">
        <h3>Add New Quiz</h3>

        <div className="user-form">
          <input
            placeholder="Quiz title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <input
            placeholder="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <input
            type="number"
            placeholder="Duration (minutes)"
            min="1"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
          />

          <input
            type="number"
            placeholder="Total Questions"
            min="1"
            value={totalQuestions}
            onChange={(e) => setTotalQuestions(e.target.value)}
          />

          <button className="primary-btn" onClick={addQuiz}>
            Add Quiz
          </button>
        </div>
      </div>

      {/* Quiz Inventory */}
      <div className="panel">
        <h3>Quiz Management</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Quiz Title</th>
                <th>Category</th>
                <th>Difficulty</th>
                <th>Duration</th>
                <th>Questions</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {quizzes.length > 0 ? (
                quizzes.map((quiz) => (
                  <tr key={quiz.id}>
                    <td>{quiz.title}</td>
                    <td>{quiz.category}</td>
                    <td>{quiz.difficulty}</td>
                    <td>{quiz.duration} min</td>
                    <td>{quiz.totalQuestions}</td>
                    <td>
                      <button
                        onClick={() => toggleStatus(quiz.id)}
                        className="primary-btn"
                      >
                        {quiz.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td>
                      <button
                        className="delete-btn"
                        onClick={() => deleteQuiz(quiz.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7">No quizzes available.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
