
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/dash.css"
function Dashboard() {
    const navigate = useNavigate();

    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const user = JSON.parse(
        localStorage.getItem("user") || "null"
    );

    // Fetch all quizzes
    useEffect(() => {
        const fetchQuizzes = async () => {
            try {
                const response = await fetch(
                    "https://quizapp-zhy9.onrender.com/getquiz"
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch quizzes");
                }

                const data = await response.json();
                setQuizzes(data);

            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchQuizzes();
    }, []);

    // Logout
    function handleLogout() {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        alert("Logout successful!");
        navigate("/login");
    }

    // Open selected quiz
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

                <button
                    className="logout-btn"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </div>

            <hr />

            <h2>Available Quizzes</h2>
            <p>Select a quiz to start your examination.</p>

            {loading && <p>Loading quizzes...</p>}

            {error && <p className="error">{error}</p>}

            {!loading && quizzes.length === 0 && (
                <p>No quizzes available.</p>
            )}

            <div className="quiz-grid">

                {quizzes.map((quiz) => (

                    <div
                        className="quiz-card"
                        key={quiz._id}
                        onClick={() => handleQuizClick(quiz._id)}
                    >

                        <div className="quiz-card-top">
                            <span className="quiz-category">
                                {quiz.category}
                            </span>

                            <span className={`difficulty ${quiz.difficulty?.toLowerCase()}`}>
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

                        <button className="start-quiz-btn">
                            Start Quiz →
                        </button>

                    </div>

                ))}

            </div>

        </div>
    );
}

export default Dashboard;
