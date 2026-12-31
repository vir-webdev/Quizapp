import { useState, useEffect } from "react";
import { Search, Trash2, Plus } from "lucide-react";

export default function Users() {
  const [userData, setUserData] = useState({
    users: [],
    search: "",
    name: "",
    email: "",
    loading: true,
    error: "",
  });

  // Update individual properties
  const updateState = (key, value) => {
    setUserData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // Fetch users

  const API_URL = (
    import.meta.env.VITE_API_URL || "https://quizapp-22.onrender.com"
  ).replace(/\/$/, "");

  useEffect(() => {
    fetch(`${API_URL}/getdata`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch data");
        return res.json();
      })
      .then((data) => {
        updateState("users", Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        updateState("error", err.message);
      })
      .finally(() => {
        updateState("loading", false);
      });
  }, []);

  // Add user
  const addUser = () => {
    if (!userData.name.trim() || !userData.email.trim()) {
      alert("Please enter name and email");
      return;
    }

    const newUser = {
      id: Date.now(),
      name: userData.name,
      email: userData.email,
      role: "User",
    };

    setUserData((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      name: "",
      email: "",
    }));
  };

  // Delete user
  const deleteUser = (id) => {
    setUserData((prev) => ({
      ...prev,
      users: prev.users.filter((user) => user.id !== id),
    }));
  };

  // Search
  const filteredUsers = userData.users.filter((user) =>
    `${user.name || ""} ${user.email || ""}`
      .toLowerCase()
      .includes(userData.search.toLowerCase()),
  );

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>User Management</h2>
          <p>Manage all registered users.</p>
        </div>
      </div>

      <div className="panel">
        <h3>Add New User</h3>

        <div className="user-form">
          <input
            placeholder="Full name"
            value={userData.name}
            onChange={(e) => updateState("name", e.target.value)}
          />

          <input
            type="email"
            placeholder="Email address"
            value={userData.email}
            onChange={(e) => updateState("email", e.target.value)}
          />

          <button className="primary-btn" onClick={addUser}>
            <Plus size={16} /> Add User
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <h3>All Users ({userData.users.length})</h3>

          <div className="search">
            <Search size={17} />
            <input
              placeholder="Search users..."
              value={userData.search}
              onChange={(e) => updateState("search", e.target.value)}
            />
          </div>
        </div>

        {userData.loading ? (
          <p>Loading users...</p>
        ) : userData.error ? (
          <p className="text-red-500">{userData.error}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>{user.role || "User"}</td>
                      <td>
                        <button
                          className="delete-btn"
                          onClick={() => deleteUser(user.id)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4">No users found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
