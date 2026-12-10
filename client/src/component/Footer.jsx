
import React from "react";
import { Link } from "react-router-dom";
import "../css/Footer.css";

function Footer() {

    return (
        <footer className="footer">

            <div className="footer-container">

                {/* Logo and Description */}
                <div className="footer-about">

                    <h2 className="footer-logo">
                        MyWebsite
                    </h2>

                    <p>
                        We provide modern solutions to help
                        students improve their knowledge through quizzes.
                    </p>

                </div>

                {/* Quick Links */}
                <div className="footer-links">

                    <h3>Quick Links</h3>

                    <ul>
                        <li><Link to="/dashboard">Home</Link></li>
                        <li><Link to="/register">Register</Link></li>
                        <li><Link to="/login">Login</Link></li>
                        <li><Link to="/aboutus">About Us</Link></li>
                    </ul>

                </div>

                {/* Quiz Services */}
                <div className="footer-links">

                    <h3>Explore</h3>

                    <ul>
                        <li><Link to="/dashboard">Available Quizzes</Link></li>
                        <li><Link to="/dashboard">Practice Quiz</Link></li>
                        <li><Link to="/dashboard">Start Quiz</Link></li>
                        <li><Link to="/aboutus">Our Mission</Link></li>
                    </ul>

                </div>

                {/* Contact */}
                <div className="footer-contact">

                    <h3>Contact Us</h3>

                    <p>Email: viratgamit1@gmail.com</p>
                    <p>Phone: +91 7990423042</p>
                    <p>Location: India</p>

                </div>

            </div>

            {/* Bottom Footer */}
            <div className="footer-bottom">

                <p>
                    © 2026 MyWebsite. All Rights Reserved.
                </p>

                <div className="social-links">
                    <a href="https://facebook.com" target="_blank" rel="noreferrer">Facebook</a>

                    <a href="https://instagram.com" target="_blank" rel="noreferrer">Instagram</a>

                    <a href="https://linkedin.com" target="_blank" rel="noreferrer">LinkedIn</a>
                </div>

            </div>

        </footer>
    );
}

export default Footer;
