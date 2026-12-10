
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Registration from "./pages/Registration";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Question from "./pages/Question";
import Navbar from "./component/Navbar";
import Footer from "./component/Footer";
import About from "./pages/About";
import Home from "./pages/Home";


function App() {
    return (
        <BrowserRouter>

            <Navbar />

            <Routes>
                <Route
                    path="/"
                    element={<Navigate to="/register" />}
                />

                <Route
                    path="/register"
                    element={<Registration />}
                />

                <Route
                    path="/login"
                    element={<Login />}
                />

                <Route
                    path="/dashboard"
                    element={<Dashboard />}
                />

                <Route
                    path="/aboutus"
                    element={<About />}
                />

                <Route
                    path="/question/:quizId"
                    element={<Question />}
                />

                <Route
                    path="/Home"
                    element={<Home/>}
                />
            </Routes>

            <Footer />
        </BrowserRouter>
    );
}

export default App;
