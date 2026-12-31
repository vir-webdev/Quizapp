import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "../css/question.css";

<<<<<<< Updated upstream
const API_URL = "https://quizapp-22.onrender.com";
=======
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
>>>>>>> Stashed changes

const Question = () => {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null);

  const submitLock = useRef(false);
  const startTime = useRef(Date.now());

  // GET JWT TOKEN
  const getToken = () => {
    return localStorage.getItem("token");
  };

  // FETCH QUESTIONS
  useEffect(() => {
    const controller = new AbortController();

    const fetchQuestions = async () => {
      try {
        const token = getToken();

        if (!token) {
          navigate("/login");
          return;
        }

        const response = await fetch(`${API_URL}/getquestions/${quizId}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        const data = await response.json();

        if (response.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch questions");
        }

        setQuestions(Array.isArray(data.questions) ? data.questions : []);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Fetch Questions Error:", err);
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    if (quizId) {
      fetchQuestions();
    } else {
      setError("Quiz ID is missing");
      setLoading(false);
    }

    return () => controller.abort();
  }, [quizId, navigate]);

  // CURRENT QUESTION
  const currentQuestion = questions[currentIndex];

  // SELECT ANSWER
  const handleSelect = (option) => {
    if (submitting || result || !currentQuestion) return;

    setAnswers((prev) => ({
      ...prev,
      [currentQuestion._id]: option,
    }));

    setSubmitError("");
  };

  // NEXT QUESTION
  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  // PREVIOUS QUESTION
  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // SUBMIT QUIZ
  const handleSubmit = async () => {
    if (submitting || submitLock.current || result) return;

    const token = getToken();

    // CHECK TOKEN
    if (!token) {
      setSubmitError("Please login first.");
      navigate("/login");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to submit your quiz?",
    );

    if (!confirmed) return;

    try {
      submitLock.current = true;
      setSubmitting(true);
      setSubmitError("");

      // PREPARE ANSWERS
      const submittedAnswers = questions.map((question) => ({
        questionId: question._id,
        selectedAnswer: answers[question._id] || null,
      }));

      // CALCULATE TIME
      const timeTaken = Math.floor((Date.now() - startTime.current) / 1000);

      // POST REQUEST WITH JWT TOKEN
      const response = await fetch(`${API_URL}/submitquiz/${quizId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          answers: submittedAnswers,
          timeTaken,
        }),
      });

      const data = await response.json();

      // TOKEN ERROR
      if (response.status === 401) {
        localStorage.removeItem("token");
        navigate("/login");
        throw new Error("Session expired. Please login again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "Quiz submission failed");
      }

      if (!data.result) {
        throw new Error("Result was not returned by the server");
      }

      // DISPLAY RESULT
      setResult(data.result);
    } catch (err) {
      console.error("Submit Quiz Error:", err);
      setSubmitError(err.message);
      submitLock.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  // RESTART QUIZ
  const handleRestart = () => {
    setAnswers({});
    setCurrentIndex(0);
    setResult(null);
    setError("");
    setSubmitError("");

    submitLock.current = false;
    startTime.current = Date.now();
  };

  // LOADING SCREEN
  if (loading) {
    return <div className="quiz-message">Loading questions...</div>;
  }

  // FETCH ERROR
  if (error) {
    return (
      <div className="quiz-message error">
        <h3>{error}</h3>

        <button
          className="quiz-next-btn"
          onClick={() => navigate("/dashboard")}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  // EMPTY QUESTIONS
  if (!questions.length) {
    return <div className="quiz-message">No questions found.</div>;
  }

  // RESULT SCREEN
  if (result) {
    return (
      <div className="quiz-container">
        <div className="quiz-result">
          <h2>Quiz Completed!</h2>

          <p>You have successfully submitted your quiz.</p>

          <div className="result-score">
            <h5>{result.percentage ?? 0}% Score</h5>
          </div>

          <h3 className="review-heading">Answer Review</h3>

          <div className="result-stats">
            <div className="result-stat correct-stat">
              <h2>{result.correctCount ?? 0}</h2>
              <p>Correct</p>
            </div>

            <div className="result-stat wrong-stat">
              <h2>{result.wrongCount ?? 0}</h2>
              <p>Wrong</p>
            </div>

            <div className="result-stat skipped-stat">
              <h2>{result.unansweredCount ?? 0}</h2>
              <p>Skipped</p>
            </div>
          </div>

          <p>Total Questions: {questions.length}</p>

          <p>
            Time Taken: {Math.floor((result.timeTaken || 0) / 60)} min{" "}
            {(result.timeTaken || 0) % 60} sec
          </p>

          <div className="result-actions">
            <button className="quiz-next-btn" onClick={handleRestart}>
              Try Again
            </button>

            <button
              className="quiz-prev-btn"
              onClick={() => navigate("/dashboard")}
            >
              Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // CURRENT ANSWER
  const selectedAnswer = answers[currentQuestion._id] || "";

  const answeredCount = Object.keys(answers).length;

  const progress = ((currentIndex + 1) / questions.length) * 100;

  // QUESTION SCREEN
  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <div>
          <h2>Quiz Examination</h2>
          <p>Answer all questions carefully.</p>
        </div>

        <span className="quiz-counter">
          {currentIndex + 1} / {questions.length}
        </span>
      </div>

      {/* PROGRESS BAR */}
      <div className="quiz-progress">
        <div className="quiz-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      <div className="quiz-content">
        <div className="question-meta">
          <span className="quiz-question-label">
            Question {currentIndex + 1}
          </span>

          <span className="question-marks">
            {currentQuestion.marks || 1} Mark
          </span>
        </div>

        {/* QUESTION */}
        <h3>{currentQuestion.question}</h3>

        {/* OPTIONS */}
        <div className="quiz-options">
          {currentQuestion.options.map((option, index) => (
            <button
              type="button"
              key={index}
              disabled={submitting}
              className={`quiz-option ${
                selectedAnswer === option ? "selected" : ""
              }`}
              onClick={() => handleSelect(option)}
            >
              <span className="option-letter">
                {String.fromCharCode(65 + index)}
              </span>

              <span>{option}</span>
            </button>
          ))}
        </div>

        {/* SUBMISSION ERROR */}
        {submitError && <div className="quiz-message error">{submitError}</div>}

        {/* FOOTER */}
        <div className="quiz-footer">
          <button
            className="quiz-prev-btn"
            onClick={handlePrevious}
            disabled={currentIndex === 0 || submitting}
          >
            ← Previous
          </button>

          <span>
            {answeredCount} / {questions.length} Answered
          </span>

          {currentIndex === questions.length - 1 ? (
            <button
              className="quiz-next-btn"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit Quiz"}
            </button>
          ) : (
            <button
              className="quiz-next-btn"
              onClick={handleNext}
              disabled={submitting}
            >
              Next →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Question;
