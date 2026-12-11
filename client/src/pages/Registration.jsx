
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import '../css/reg.css';

const Registration = () => {

    const navigate = useNavigate();

    const [formdata, setform] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    function handleChange(e) {

        setform({
            ...formdata,
            [e.target.name]: e.target.value
        });

    }

    async function handleSubmit(e) {

        e.preventDefault();

        setError("");
        setLoading(true);

        try {

            const response = await fetch(
                "https://quizapp-zhy9.onrender.com/api/auth/register",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(formdata)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }

            alert("Registration Successful!");

            navigate("/login");

        } catch (error) {

            setError(error.message);

        } finally {

            setLoading(false);

        }

    }

    return (

        <div className="register-container">

            <form onSubmit={handleSubmit}>

                <h2>Registration</h2>

                {error && <p className="error">{error}</p>}
                
                <label>Enter Name</label>

                <input
                    type="text"
                    name="name"
                    placeholder="Enter Name"
                    value={formdata.name}
                    onChange={handleChange}
                    required
                />


                <label>Enter Email</label>
                <input
                    type="email"
                    name="email"
                    placeholder="Enter Email"
                    value={formdata.email}
                    onChange={handleChange}
                    required
                />

                <label>Enter Password</label>
                <input
                    type="password"
                    name="password"
                    placeholder="Enter Password"
                    value={formdata.password}
                    onChange={handleChange}
                    minLength={6}
                    required
                />
                <button type="submit" disabled={loading}>
                    {loading ? "Registering..." : "Register"}
                </button>

                <p>
                    Already have an account?
                    <Link to="/login"> Login</Link>
                </p>

            </form>

        </div>

    );

};

export default Registration;
