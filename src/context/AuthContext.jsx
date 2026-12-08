
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import API from "../services/api";
import {
  connectSocket,
  disconnectSocket,
} from "../services/socket";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch logged-in user's profile
  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("shopsphere-token");

      if (!token) {
        setUser(null);
        return;
      }

      const response = await API.get("/users/profile");
      setUser(response.data.user);
    } catch (error) {
      localStorage.removeItem("shopsphere-token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // Restore login session after refresh
  useEffect(() => {
    fetchUser();
  }, []);

  // Connect Socket.IO for all authenticated users
  useEffect(() => {
    if (user) {
      const token = localStorage.getItem("shopsphere-token");
      connectSocket(token);
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [user]);
  // Login
  const login = async (token) => {
    localStorage.setItem("shopsphere-token", token);
    setLoading(true);
    await fetchUser();
  };

  // Logout
  const logout = () => {
    disconnectSocket();
    localStorage.removeItem("shopsphere-token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
