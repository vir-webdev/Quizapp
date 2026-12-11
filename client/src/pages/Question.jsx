
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "../css/question.css";

const API_URL = "https://quizapp-zhy9.onrender.com";

const Question = () => {
    const { quizId } = useParams();
    const navigate = useNavigate();

    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);

    const [answers, setAnswers] = useState({});

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [result, setResult] = useState(null);

    // FETCH QUESTIONS
    useEffect(() => {
        const controller = new AbortController();

        const fetchQuestions = async () => {
            try {
                setLoading(true);
                setError("");
                setQuestions([]);
                setAnswers({});
                setCurrentIndex(0);
                setResult(null);

                const response = await fetch(
                    `${API_URL}/getquestions/${quizId}`,
                    { signal: controller.signal }
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(
                        data.message || "Failed to fetch questions"
                    );
                }

                setQuestions(data.questions || []);

            } catch (err) {
                if (err.name !== "AbortError") {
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

    }, [quizId]);

    // CURRENT QUESTION
    const currentQuestion = questions[currentIndex];

    // SELECT ANSWER
    const handleSelect = (option) => {
        setAnswers(prev => ({
            ...prev,
            [currentQuestion._id]: option
        }));
    };

    // NEXT QUESTION
    const handleNext = () => {
        if (currentIndex < questions.length - 1) {
            setCurrentIndex(prev => prev + 1);
        }
    };

    // PREVIOUS QUESTION
    const handlePrevious = () => {
        if (currentIndex > 0) {
            setCurrentIndex(prev => prev - 1);
        }
    };

    // SUBMIT QUIZ
    const handleSubmit = async () => {
        const confirmed = window.confirm(
            "Are you sure you want to submit your quiz?"
        );

        if (!confirmed) return;

        try {
            setSubmitting(true);
            setError("");

            const submittedAnswers = questions.map(question => ({
                questionId: question._id,
                selectedAnswer: answers[question._id] || null
            }));

            const response = await fetch(
                `${API_URL}/submitquiz/${quizId}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        answers: submittedAnswers
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Quiz submission failed"
                );
            }

            setResult(data.result);

        } catch (err) {
            setError(err.message);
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
    };

    // LOADING
    if (loading) {
        return (
            <div className="quiz-message">
                Loading questions...
            </div>
        );
    }

    // ERROR
    if (error && !result) {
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

    if (!questions.length) {
        return (
            <div className="quiz-message">
                No questions found.
            </div>
        );
    }

    // RESULT SCREEN
    if (result) {
        return (
            <div className="quiz-container">

                <div className="quiz-result">

                    <h2>Quiz Completed!</h2>

                    <p>You have successfully submitted your quiz.</p>

                    <div className="result-score">
                    <h5>
                        {result.percentage}% Score
                    </h5>
                    </div>

                    <h3 className="review-heading">
                        Answer Review
                    </h3>

                    <div className="result-stats">

                        <div className="result-stat correct-stat">
                            <h2>{result.correctCount}</h2>
                            <p>Correct</p>
                        </div>

                        <div className="result-stat wrong-stat">
                            <h2>{result.wrongCount}</h2>
                            <p>Wrong</p>
                        </div>

                        <div className="result-stat skipped-stat">
                            <h2>{result.unansweredCount}</h2>
                            <p>Skipped</p>
                        </div>

                    </div>

                  

                    <div className="result-actions">

                        <button
                            className="quiz-next-btn"
                            onClick={handleRestart}
                        >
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

    const selectedAnswer = answers[currentQuestion._id] || "";

    const answeredCount = Object.keys(answers).length;

    const progress =
        ((currentIndex + 1) / questions.length) * 100;

    // QUESTION SCREEN
    return (

        <div className="quiz-container">

            <div className="quiz-header">

                <div>
                    <h2>Quiz Examination</h2>

                    <p>
                        Answer all questions carefully.
                    </p>
                </div>

                <span className="quiz-counter">
                    {currentIndex + 1} / {questions.length}
                </span>

            </div>

            <div className="quiz-progress">
                <div
                    className="quiz-progress-fill"
                    style={{ width: `${progress}%` }}
                />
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

                <h3>
                    {currentQuestion.question}
                </h3>

                <div className="quiz-options">

                    {currentQuestion.options.map((option, index) => (

                        <button
                            type="button"
                            key={index}
                            className={`quiz-option ${
                                selectedAnswer === option
                                    ? "selected"
                                    : ""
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

                <div className="quiz-footer">

                    <button
                        className="quiz-prev-btn"
                        onClick={handlePrevious}
                        disabled={currentIndex === 0}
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
                            {submitting
                                ? "Submitting..."
                                : "Submit Quiz"}
                        </button>

                    ) : (

                        <button
                            className="quiz-next-btn"
                            onClick={handleNext}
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
