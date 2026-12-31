import { useState } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import Sidebar from "../component/Sidebar";
import Navbar from "../component/Navbar";
import ProtectedRoute from "../component/ProtectedRoute";

import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import UsersPage from "../pages/Users";
import Result from "../pages/Result";
import SettingsPage from "../pages/Settings";
import Quizzes from "../pages/Quizzes";
import Questions from "../pages/Questions";
import Reports from "../pages/Reports";

// Admin layout
function AdminLayout() {
  const [open, setOpen] = useState(false);

  return (
    <div className="app">
      <Sidebar open={open} setOpen={setOpen} />

      <main className="main">
        <Navbar open={open} setOpen={setOpen} />

        <section className="content">
          <Outlet />
        </section>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Admin login */}
      <Route path="/login" element={<Login />} />

      {/* Protected admin routes */}
      <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/Quizees" element={<Quizzes />} />
          <Route path="/questions" element={<Questions />} />
          <Route path="/Result" element={<Result />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>

      {/* Invalid route */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
