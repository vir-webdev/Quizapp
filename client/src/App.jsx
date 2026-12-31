import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Registration from "./pages/Registration";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Question from "./pages/Question";
import Navbar from "./component/Navbar";
import Footer from "./component/Footer";
import About from "./pages/About";
import Home from "./pages/Home";
import ProtectedRoute from "./component/ProtectedRoute";

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />

        {/* Public pages */}
        <Route path="/home" element={<Home />} />
        <Route path="/register" element={<Registration />} />
        <Route path="/login" element={<Login />} />
        <Route path="/aboutus" element={<About />} />

        {/* Protected student pages */}
        <Route element={<ProtectedRoute allowedRoles={["student", "user"]} />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/question/:quizId" element={<Question />} />
        </Route>

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
