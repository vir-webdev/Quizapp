import { useEffect, useState } from "react";

import {
  Users,
  BookOpen,
  FileQuestion,
  Trophy,
  CheckCircle,
  XCircle,
  TrendingUp,
  Clock,
  Download,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const API_URL = "http://localhost:3000";

const CLIENT_LOGIN_URL =
  import.meta.env.VITE_CLIENT_URL || "http://localhost:5174/login";

const CLIENT_DASHBOARD_URL =
  import.meta.env.VITE_CLIENT_URL || "http://localhost:5173";

// SAFE JSON FETCH FUNCTION
const fetchJSON = async (url, options = {}) => {
  const response = await fetch(url, options);

  const contentType = response.headers.get("content-type") || "";

  let data;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();

    throw new Error(
      response.status === 404
        ? `API route not found: ${url}`
        : `Server returned an invalid response (${response.status}).`,
    );
  }

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed with status ${response.status}`,
    );
  }

  return data;
};

export default function Reports() {
  const [dashboard, setDashboard] = useState({
    totalStudents: 0,
    totalQuizzes: 0,
    totalQuestions: 0,
    totalAttempts: 0,
  });

  const [attempts, setAttempts] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // FETCH REPORTS
  useEffect(() => {
    const controller = new AbortController();

    const fetchReports = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");

        const user = JSON.parse(localStorage.getItem("user") || "null");

        // AUTH CHECK
        if (!token || !user) {
          window.location.replace(CLIENT_LOGIN_URL);
          return;
        }

        // ADMIN CHECK
        if (user.role !== "admin") {
          window.location.replace(CLIENT_DASHBOARD_URL);
          return;
        }

        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        // FETCH BOTH APIs
        const [dashboardData, resultsData] = await Promise.all([
          fetchJSON(`${API_URL}/api/dashboard/stats`, {
            method: "GET",
            headers,
            signal: controller.signal,
          }),

          fetchJSON(`${API_URL}/api/resultsfetch`, {
            method: "GET",
            headers,
            signal: controller.signal,
          }),
        ]);

        // UPDATE DASHBOARD
        setDashboard({
          totalStudents: Number(dashboardData.totalStudents) || 0,

          totalQuizzes: Number(dashboardData.totalQuizzes) || 0,

          totalQuestions: Number(dashboardData.totalQuestions) || 0,

          totalAttempts: Number(dashboardData.totalAttempts) || 0,
        });

        // UPDATE RESULTS
        const resultData = Array.isArray(resultsData)
          ? resultsData
          : resultsData.results || [];

        setAttempts(Array.isArray(resultData) ? resultData : []);
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Reports Fetch Error:", err);

        // TOKEN EXPIRED
        if (
          err.message.includes("401") ||
          err.message.toLowerCase().includes("token")
        ) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");

          window.location.replace(CLIENT_LOGIN_URL);

          return;
        }

        setError(err.message || "Failed to fetch reports");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchReports();

    return () => controller.abort();
  }, []);

  // PASSED ATTEMPTS
  const passedAttempts = attempts.filter(
    (result) => Number(result.percentage || 0) >= 40,
  );

  // FAILED ATTEMPTS
  const failedAttempts = attempts.filter(
    (result) => Number(result.percentage || 0) < 40,
  );

  // AVERAGE SCORE
  const averageScore =
    attempts.length > 0
      ? (
          attempts.reduce(
            (total, result) => total + Number(result.percentage || 0),
            0,
          ) / attempts.length
        ).toFixed(1)
      : "0";

  // AVERAGE DURATION
  const averageDuration =
    attempts.length > 0
      ? Math.round(
          attempts.reduce(
            (total, result) => total + Number(result.timeTaken || 0),
            0,
          ) / attempts.length,
        )
      : 0;

  // PASS RATE
  const passRate =
    attempts.length > 0
      ? ((passedAttempts.length / attempts.length) * 100).toFixed(1)
      : "0";

  // MONTHLY REPORT DATA
  const monthlyData = {};

  attempts.forEach((result) => {
    if (!result.completedAt) return;

    const date = new Date(result.completedAt);

    if (Number.isNaN(date.getTime())) return;

    const month = date.toLocaleString("en-US", {
      month: "short",
      year: "numeric",
    });

    monthlyData[month] = (monthlyData[month] || 0) + 1;
  });

  const chartData = Object.entries(monthlyData)
    .map(([month, count]) => ({
      month,
      attempts: count,
      date: new Date(month),
    }))
    .sort((a, b) => a.date - b.date);

  // STATISTICS CARDS
  const stats = [
    {
      title: "Total Students",
      value: dashboard.totalStudents,
      icon: Users,
    },

    {
      title: "Total Quizzes",
      value: dashboard.totalQuizzes,
      icon: BookOpen,
    },

    {
      title: "Total Questions",
      value: dashboard.totalQuestions,
      icon: FileQuestion,
    },

    {
      title: "Total Attempts",
      value: dashboard.totalAttempts,
      icon: Trophy,
    },

    {
      title: "Passed Attempts",
      value: passedAttempts.length,
      icon: CheckCircle,
    },

    {
      title: "Failed Attempts",
      value: failedAttempts.length,
      icon: XCircle,
    },

    {
      title: "Average Score",
      value: `${averageScore}%`,
      icon: TrendingUp,
    },

    {
      title: "Pass Rate",
      value: `${passRate}%`,
      icon: Trophy,
    },
  ];

  // DOWNLOAD CSV REPORT
  const downloadReport = () => {
    if (attempts.length === 0) return;

    const headers = [
      "Attempt ID",
      "Student",
      "Quiz",
      "Score",
      "Total Marks",
      "Percentage",
      "Status",
      "Time Taken",
      "Completed At",
    ];

    const rows = attempts.map((result) => [
      result._id || "",

      result.userId?.name || "Guest",

      result.quizId?.title || "Unknown Quiz",

      result.score ?? 0,

      result.totalMarks ?? 0,

      result.percentage ?? 0,

      Number(result.percentage || 0) >= 40 ? "Passed" : "Failed",

      result.timeTaken ?? 0,

      result.completedAt ? new Date(result.completedAt).toLocaleString() : "",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "QuizQuest-Reports.csv";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* PAGE HEADING */}

      <div className="page-heading">
        <div>
          <h2>Reports & Analytics</h2>

          <p>Complete overview of students, quizzes and performance.</p>
        </div>

        <button
          className="primary-btn"
          onClick={downloadReport}
          disabled={loading || attempts.length === 0}
        >
          <Download size={17} />
          Download Report
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="panel">
          <p style={{ color: "#dc2626" }}>{error}</p>
        </div>
      )}

      {/* STATISTICS */}

      <div className="stats-grid">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <div className="stat-card" key={index}>
              <div className="stat-top">
                <span>{stat.title}</span>

                <div className="stat-icon">
                  <Icon size={20} />
                </div>
              </div>

              <h2>
                {loading
                  ? "..."
                  : typeof stat.value === "number"
                    ? stat.value.toLocaleString()
                    : stat.value}
              </h2>

              <p>Live database report</p>
            </div>
          );
        })}
      </div>

      {/* MONTHLY CHART */}

      <div className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Quiz Performance Report</h3>

            <p className="muted">Monthly quiz attempts</p>
          </div>

          <span className="chart-label">All Records</span>
        </div>

        <div className="chart">
          {loading ? (
            <p className="muted">Loading chart...</p>
          ) : chartData.length === 0 ? (
            <p className="muted">No chart data available.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />

                <XAxis dataKey="month" axisLine={false} tickLine={false} />

                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip />

                <Bar dataKey="attempts" fill="#3678e5" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* PERFORMANCE SUMMARY */}

      <div className="panel">
        <h3>Performance Summary</h3>

        <p className="muted">Overall student quiz performance</p>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Passed</span>

              <CheckCircle color="#16a34a" size={20} />
            </div>

            <h2>{loading ? "..." : passedAttempts.length}</h2>

            <p>Score 40% or above</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Failed</span>

              <XCircle color="#dc2626" size={20} />
            </div>

            <h2>{loading ? "..." : failedAttempts.length}</h2>

            <p>Score below 40%</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Average Duration</span>

              <Clock size={20} />
            </div>

            <h2>
              {loading
                ? "..."
                : `${Math.floor(averageDuration / 60)}m ${
                    averageDuration % 60
                  }s`}
            </h2>

            <p>Average completion time</p>
          </div>
        </div>
      </div>

      {/* COMPLETE QUIZ REPORTS */}

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h3>Complete Quiz Reports</h3>

            <p className="muted">All student quiz attempts from database</p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Attempt ID</th>
                <th>Student</th>
                <th>Quiz Name</th>
                <th>Score</th>
                <th>Percentage</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">Loading reports...</td>
                </tr>
              ) : attempts.length > 0 ? (
                attempts.map((result) => {
                  const percentage = Number(result.percentage || 0);

                  const passed = percentage >= 40;

                  return (
                    <tr key={result._id}>
                      <td>#{result._id?.slice(-6).toUpperCase()}</td>

                      <td>{result.userId?.name || "Guest"}</td>

                      <td>{result.quizId?.title || "Unknown Quiz"}</td>

                      <td>
                        <strong>
                          {result.score ?? 0}/{result.totalMarks ?? 0}
                        </strong>
                      </td>

                      <td>{percentage}%</td>

                      <td>{result.timeTaken ?? 0}s</td>

                      <td>
                        <span
                          className={`status ${passed ? "passed" : "failed"}`}
                        >
                          {passed ? "Passed" : "Failed"}
                        </span>
                      </td>

                      <td>
                        {result.completedAt
                          ? new Date(result.completedAt).toLocaleDateString()
                          : "N/A"}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8">No reports found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
