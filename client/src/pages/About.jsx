import React from "react";
import { Link } from "react-router-dom";
import "../css/about.css";

function About() {
    return (
        <div className="about-page">

            {/* Hero Section */}
            <section className="about-hero">
                <div className="about-hero-content">
                    <span className="about-tag">ABOUT QUIZAPP</span>

                    <h1>
                        A Better Way to
                        <span> Learn and Improve.</span>
                    </h1>

                    <p>
                        QuizApp helps students and learners test their
                        knowledge, practice important topics, and track
                        their progress through online quizzes.
                    </p>

                    <Link to="/register" className="about-btn">
                        Get Started
                    </Link>
                </div>
            </section>

            {/* About Section */}
            <section className="about-section">
                <div className="about-content">
                    <div className="about-text">
                        <span className="section-label">WHO WE ARE</span>
                        <h2>Learning Made Simple</h2>

                        <p>
                            QuizApp is an online learning platform designed
                            to make knowledge testing simple and accessible.
                            We provide quizzes across different subjects
                            and difficulty levels.
                        </p>

                        <p>
                            Whether you are preparing for an examination
                            or improving your general knowledge, our
                            platform gives you an easy way to practice
                            and evaluate your understanding.
                        </p>
                    </div>

                    <div className="about-highlight">
                        <h3>Practice. Evaluate. Improve.</h3>
                        <p>
                            Build confidence through regular practice
                            and learn at your own pace.
                        </p>
                    </div>
                </div>
            </section>

            {/* Mission and Vision */}
            <section className="mission-section">
                <div className="section-heading">
                    <span className="section-label">OUR PURPOSE</span>
                    <h2>Mission and Vision</h2>
                    <p>
                        Our focus is to make learning more effective
                        through consistent practice.
                    </p>
                </div>

                <div className="mission-container">
                    <div className="mission-card">
                        <h3>Our Mission</h3>
                        <p>
                            To provide a simple and effective platform
                            where learners can test their knowledge
                            and develop their skills.
                        </p>
                    </div>

                    <div className="mission-card">
                        <h3>Our Vision</h3>
                        <p>
                            To make online learning and self-assessment
                            accessible, engaging, and useful for everyone.
                        </p>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="why-section">
                <div className="section-heading">
                    <span className="section-label">WHAT WE OFFER</span>
                    <h2>Why Choose QuizApp?</h2>
                </div>

                <div className="why-container">
                    <div className="why-card">
                        <h3>Multiple Topics</h3>
                        <p>
                            Explore quizzes from different subjects
                            and categories.
                        </p>
                    </div>

                    <div className="why-card">
                        <h3>Different Difficulty Levels</h3>
                        <p>
                            Practice questions according to your
                            current knowledge and ability.
                        </p>
                    </div>

                    <div className="why-card">
                        <h3>Instant Results</h3>
                        <p>
                            Review your performance after completing
                            a quiz.
                        </p>
                    </div>

                    <div className="why-card">
                        <h3>Learn at Your Pace</h3>
                        <p>
                            Practice whenever you want and improve
                            through regular learning.
                        </p>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="about-cta">
                <h2>Start Improving Your Knowledge</h2>

                <p>
                    Create your account and explore the available quizzes.
                </p>

                <Link to="/register" className="about-btn">
                    Create Account
                </Link>
            </section>

        </div>
    );
}

export default About;