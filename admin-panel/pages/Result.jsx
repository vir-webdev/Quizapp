import React, { useEffect, useState } from "react";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/$/, "");

const Result = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const response = await fetch(`${API_URL}/api/resultsfetch`);

        const contentType = response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
          const responseText = await response.text();

          console.error("API returned HTML:", responseText);

          throw new Error(
            `API returned HTML instead of JSON. Status: ${response.status}. Check API URL and route.`,
          );
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch results");
        }

        setResults(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        console.error("Result Fetch Error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, []);

  if (loading) return <h3>Loading results...</h3>;

  if (error) return <p>Error: {error}</p>;

  return (
    <div className="result-container">
      <h2>Quiz Results</h2>

      <table border="1" cellPadding="10" width="100%">
        <thead>
          <tr>
            <th>Student</th>
            <th>Email</th>
            <th>Quiz</th>
            <th>Total Questions</th>
            <th>Correct</th>
            <th>Wrong</th>
            <th>Unanswered</th>
            <th>Score</th>
            <th>Percentage</th>
            <th>Time Taken</th>
          </tr>
        </thead>

        <tbody>
          {results.length > 0 ? (
            results.map((result) => (
              <tr key={result._id}>
                <td>{result.userId?.name || "Guest"}</td>
                <td>{result.userId?.email || "N/A"}</td>
                <td>{result.quizId?.title || "Unknown Quiz"}</td>
                <td>{result.totalQuestions}</td>
                <td>{result.correctCount ?? 0}</td>
                <td>{result.wrongCount ?? 0}</td>
                <td>{result.unansweredCount ?? 0}</td>
                <td>
                  {result.score ?? 0}/{result.totalMarks ?? 0}
                </td>
                <td>{result.percentage ?? 0}%</td>
                <td>{result.timeTaken ?? 0} sec</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="10">No results found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default Result;
