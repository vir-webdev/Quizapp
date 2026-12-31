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

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/$/, "");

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

  // Fetch dashboard statistics
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await fetch(`${API_URL}/api/dashboard/stats`);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch statistics");
        }

        setDashboard({
          totalStudents: Number(data.totalStudents) || 0,
          totalQuizzes: Number(data.totalQuizzes) || 0,
          totalQuestions: Number(data.totalQuestions) || 0,
          totalAttempts: Number(data.totalAttempts) || 0,
        });
      } catch (err) {
        setError(err.message || "Failed to fetch statistics");
        console.error(err);
      }
    };

    fetchDashboard();
  }, []);

  // Fetch quiz results
  useEffect(() => {
    const fetchResults = async () => {
      try {
        const response = await fetch(`${API_URL}/api/resultsfetch`);

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch reports");
        }

        const resultData = Array.isArray(data) ? data : data.results || [];

        setAttempts(resultData);
      } catch (err) {
        setError(err.message || "Failed to fetch reports");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, []);

  // Calculate passed and failed attempts
  const passedAttempts = attempts.filter(
    (result) => Number(result.percentage || 0) >= 40,
  );

  const failedAttempts = attempts.filter(
    (result) => Number(result.percentage || 0) < 40,
  );

  // Average score
  const averageScore =
    attempts.length > 0
      ? (
          attempts.reduce(
            (total, result) => total + Number(result.percentage || 0),
            0,
          ) / attempts.length
        ).toFixed(1)
      : 0;

  // Average duration
  const averageDuration =
    attempts.length > 0
      ? Math.round(
          attempts.reduce(
            (total, result) => total + Number(result.timeTaken || 0),
            0,
          ) / attempts.length,
        )
      : 0;

  // Pass rate
  const passRate =
    attempts.length > 0
      ? ((passedAttempts.length / attempts.length) * 100).toFixed(1)
      : 0;

  // Monthly report data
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

  // Statistics cards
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

  // Download CSV report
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
      {/* Heading */}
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

      {/* Error */}
      {error && (
        <div className="panel">
          <p style={{ color: "#dc2626" }}>{error}</p>
        </div>
      )}

      {/* Statistics */}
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

      {/* Chart */}

      {/* Quiz Performance Chart */}
      <div className="panel chart-panel">
        <div className="panel-heading">
          <div>
            <h3>Quiz Performance Analytics</h3>
            <p className="muted">Monthly quiz attempts overview</p>
          </div>

          <span className="chart-label">All Records</span>
        </div>

        <div className="chart" style={{ height: 350 }}>
          {loading ? (
            <p className="muted">Loading chart...</p>
          ) : chartData.length === 0 ? (
            <p className="muted">No chart data available.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{
                  top: 20,
                  right: 20,
                  left: 0,
                  bottom: 10,
                }}
                barSize={38}
              >
                <defs>
                  <linearGradient
                    id="attemptGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#3678e5" />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#e5e7eb"
                />

                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  dy={10}
                />

                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  width={35}
                />

                <Tooltip
                  cursor={{ fill: "#f1f5f9" }}
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #e5e7eb",
                    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
                  }}
                  formatter={(value) => [`${value} Attempts`, "Quiz Attempts"]}
                />

                <Bar
                  dataKey="attempts"
                  fill="url(#attemptGradient)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Performance Summary */}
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

      {/* Complete Results Table */}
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
