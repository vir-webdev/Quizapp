import { useEffect, useState } from "react";
import "../css/question.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://quizapp-22.onrender.com"
).replace(/\/$/, "");

export default function Questions() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter states
  const [quizFilter, setQuizFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [search, setSearch] = useState("");

  // Fetch questions from backend

  useEffect(() => {
    const fetchQuestions = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(`${API_URL}/api/questions`);

        // Check HTTP status
        if (!res.ok) {
          throw new Error(`HTTP Error: ${res.status}`);
        }

        // Check response content type
        const contentType = res.headers.get("content-type");

        if (!contentType?.includes("application/json")) {
          throw new Error("API did not return valid JSON");
        }

        const data = await res.json();

        console.log("Questions API Response:", data);

        // Handle different API response formats
        let questionList = [];

        if (Array.isArray(data)) {
          questionList = data;
        } else if (Array.isArray(data.questions)) {
          questionList = data.questions;
        } else if (Array.isArray(data.data)) {
          questionList = data.data;
        } else {
          throw new Error("API did not return a questions array");
        }

        setQuestions(questionList);
      } catch (err) {
        console.error("Error fetching questions:", err);
        setError(err.message);
        setQuestions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, []);

  // Ensure questions is always an array
  const safeQuestions = Array.isArray(questions) ? questions : [];

  // Unique quiz names
  const quizNames = [
    ...new Set(safeQuestions.map((q) => q.quizId?.title).filter(Boolean)),
  ];

  // Unique categories
  const categories = [
    ...new Set(safeQuestions.map((q) => q.quizId?.category).filter(Boolean)),
  ];

  // Unique difficulties
  const difficulties = [
    ...new Set(safeQuestions.map((q) => q.quizId?.difficulty).filter(Boolean)),
  ];

  // Search and filter questions
  const filteredQuestions = safeQuestions.filter((q) => {
    const matchesQuiz = quizFilter === "All" || q.quizId?.title === quizFilter;

    const matchesCategory =
      categoryFilter === "All" || q.quizId?.category === categoryFilter;

    const matchesDifficulty =
      difficultyFilter === "All" || q.quizId?.difficulty === difficultyFilter;

    const matchesSearch = q.question
      ?.toLowerCase()
      .includes(search.toLowerCase());

    return matchesQuiz && matchesCategory && matchesDifficulty && matchesSearch;
  });

  // Reset filters
  const resetFilters = () => {
    setQuizFilter("All");
    setCategoryFilter("All");
    setDifficultyFilter("All");
    setSearch("");
  };

  return (
    <div className="questions-container">
      <div className="questions-header">
        <h2>Manage Questions</h2>
        <p>View and manage all quiz questions.</p>
      </div>

      {/* Filters */}
      <div className="question-filters">
        <input
          type="text"
          placeholder="Search question..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={quizFilter}
          onChange={(e) => setQuizFilter(e.target.value)}
        >
          <option value="All">All Quizzes</option>
          {quizNames.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="All">All Categories</option>
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
        >
          <option value="All">All Difficulties</option>
          {difficulties.map((difficulty) => (
            <option key={difficulty} value={difficulty}>
              {difficulty}
            </option>
          ))}
        </select>

        <button onClick={resetFilters}>Reset Filters</button>
      </div>

      {/* Loading */}
      {loading && <p className="questions-message">Loading questions...</p>}

      {/* Error */}
      {!loading && error && <p className="questions-error">{error}</p>}

      {/* Questions Table */}
      {!loading && !error && (
        <>
          <div className="questions-table-wrapper">
            <table className="questions-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Question</th>
                  <th>Options</th>
                  <th>Correct Answer</th>
                  <th>Quiz Name</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th>Marks</th>
                </tr>
              </thead>

              <tbody>
                {filteredQuestions.length > 0 ? (
                  filteredQuestions.map((q, index) => (
                    <tr key={q._id}>
                      <td>{index + 1}</td>

                      <td>{q.question}</td>

                      <td>
                        {Array.isArray(q.options)
                          ? q.options.map((option, i) => (
                              <div key={i}>{option}</div>
                            ))
                          : "No options"}
                      </td>

                      <td>{q.correctAnswer}</td>

                      <td>{q.quizId?.title || "Quiz not found"}</td>

                      <td>{q.quizId?.category || "N/A"}</td>

                      <td>{q.quizId?.difficulty || "N/A"}</td>

                      <td>{q.marks}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="no-questions">
                      No questions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Question count */}
          <p className="question-count">
            Showing {filteredQuestions.length} of {safeQuestions.length}{" "}
            questions
          </p>
        </>
      )}
    </div>
  );
}
