
import React from "react";
import { Link } from "react-router-dom";
import "../css/Home.css";

const Home = () => {
  return (
    <div className="home">

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <p className="hero-label">ONLINE QUIZ PLATFORM</p>

          <h1>
            Test Your Knowledge.
            <br />
            <span>Learn Something New.</span>
          </h1>

          <p className="hero-description">
            Challenge yourself with interactive quizzes
            across different topics. Learn, practice,
            and improve your skills at your own pace.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="btn-primary">
              Explore Quizzes
            </Link>

            <Link to="/aboutus" className="btn-secondary">
              Learn More
            </Link>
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
          

    </div>
  );
};

export default Home;
