import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/dash.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "https://quizapp-zhy9.onrender.com"
).replace(/\/$/, "");

function Dashboard() {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        setLoading(true);
        setError("");

        // Get JWT token from localStorage
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        // Send JWT token with API request
        const response = await fetch(`${API_URL}/getquiz`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const result = await response.json();

        console.log("QUIZ API STATUS:", response.status);
        console.log("QUIZ API RESPONSE:", result);

        if (response.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login", { replace: true });
          return;
        }

        if (response.status === 403) {
          throw new Error("You are not authorized to view quizzes.");
        }

        if (!response.ok) {
          throw new Error(result.message || "Unable to fetch quizzes");
        }

        // Handle different backend response structures
        const quizData = Array.isArray(result)
          ? result
          : Array.isArray(result.quizzes)
            ? result.quizzes
            : Array.isArray(result.data)
              ? result.data
              : Array.isArray(result.data?.quizzes)
                ? result.data.quizzes
                : [];

        setQuizzes(quizData);

        if (quizData.length === 0) {
          setError("No active quizzes found in the database.");
        }
      } catch (err) {
        console.error("Quiz Fetch Error:", err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchQuizzes();
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }

  function handleQuizClick(quizId) {
    navigate(`/question/${quizId}`);
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Welcome to Dashboard</h1>

          {user && (
            <div className="user-info">
              <h3>Name: {user.name}</h3>
              <p>Email: {user.email}</p>
              <p>Role: {user.role}</p>
            </div>
          )}
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <hr />

      <h2>Available Quizzes</h2>
      <p>Select a quiz to start your examination.</p>

      {loading && <p>Loading quizzes...</p>}

      {!loading && error && <p className="error">{error}</p>}

      {!loading && !error && (
        <div className="quiz-grid">
          {quizzes.map((quiz) => (
            <div className="quiz-card" key={quiz._id}>
              <div className="quiz-card-top">
                <span className="quiz-category">{quiz.category}</span>

                <span
                  className={`difficulty ${
                    quiz.difficulty?.toLowerCase() || ""
                  }`}
                >
                  {quiz.difficulty}
                </span>
              </div>

              <h3>{quiz.title}</h3>
              <p>{quiz.description}</p>

              <div className="quiz-details">
                <span>
                  <strong>{quiz.totalQuestions}</strong>
                  Questions
                </span>

                <span>
                  <strong>{quiz.duration}</strong>
                  Minutes
                </span>
              </div>

              <button
                className="start-quiz-btn"
                onClick={() => handleQuizClick(quiz._id)}
              >
                Start Quiz →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Dashboard;
