import React, { useState } from "react";
import { Link } from "react-router-dom";
import "../css/nav.css";

function Navbar() {

    const [isOpen, setIsOpen] = useState(false);

    const toggleMenu = () => {
        setIsOpen(!isOpen);
    };

    const closeMenu = () => {
        setIsOpen(false);
    };

    return (
        <header className={isOpen ? "active" : ""}>

            {/* Desktop Navbar */}
            <nav className="nav nav_desktop">

                <Link to="/dashboard" className="nav__logo">
                    <img src="logo_bl.png" alt="Logo" />
                </Link>

                <ul className="nav__list list">

                    <li>
                        <Link to="/dashboard">Home</Link>
                    </li>

                    <li>
                        <Link to="/register">Register</Link>
                    </li>

                    <li>
                        <Link to="/login">Login</Link>
                    </li>

                    <li>
                        <Link to="/aboutus">Aboutus</Link>
                    </li>

                </ul>

                <div className="nav_btn-desktop">
                    <Link to="/register" className="btn">
                        Register Now
                    </Link>
                </div>

            </nav>

            {/* Mobile Toggle Button */}
            <button
                type="button"
                className="nav_btn-toggle-menu"
                onClick={toggleMenu}
                aria-label={isOpen ? "Close menu" : "Open menu"}
                aria-expanded={isOpen}
            >
                {isOpen ? (
                    <span className="close">✕</span>
                ) : (
                    <span className="hamburger">☰</span>
                )}
            </button>

            {/* Mobile Navbar */}
            <nav
                className={`nav_mobile ${isOpen ? "active" : ""}`}
                aria-label="Mobile Navigation"
            >

                <ul className="nav__list list">

                    <li>
                        <Link to="/dashboard" onClick={closeMenu}>
                            Home
                        </Link>
                    </li>

                    <li>
                        <Link to="/register" onClick={closeMenu}>
                            Register
                        </Link>
                    </li>

                    <li>
                        <Link to="/login" onClick={closeMenu}>
                            Login
                        </Link>
                    </li>

                    <li>
                        <Link to="/dashboard" onClick={closeMenu}>
                            Dashboard
                        </Link>
                    </li>

                </ul>

                <div className="nav_btn-mobile">

                    <Link to="/register" onClick={closeMenu}>
                        Register Now
                    </Link>

                </div>

            </nav>

        </header>
    );
}

export default Navbar;
