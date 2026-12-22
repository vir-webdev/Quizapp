import React from "react";
import { useState, useEffect } from "react";
import "../css/userdata.css";
const Userdata = () => {
  const [users, setuser] = useState([]);

  useEffect(() => {
    fetch("https://quizapp-1-30ge.onrender.com/getdata")
      .then((res) => res.json())
      .then((data) => {
        setuser(data);
      })
      .catch((error) => console.log(error));
  }, []);

  return (
    <>
      <h1>user data</h1>
      <div className="table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Name</th>
              <th>Email</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {users.map((user, index) => (
              <tr key={user._id || index}>
                <td>{index + 1}</td>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>
                  <button onClick={() => console.log(user._id)}>View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
};

export default Userdata;
