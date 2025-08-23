import React, { createContext, useContext, useEffect, useState } from "react";
import { toast } from "sonner";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: "ADMIN" | "VENDOR" | "CUSTOMER";
  status: string;
  avatar?: string;
  vendor?: {
    id: string;
    shopName: string;
    status: string;
  };
  name?: string; // 👈 computed for convenience
}

interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: "CUSTOMER" | "VENDOR";
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for stored user data
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const userData = JSON.parse(storedUser);
        setUser(userData);
      } catch (error) {
        console.error("Failed to parse stored user data:", error);
        localStorage.removeItem("user");
      }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // Mock login for frontend development
      const mockUser: User = {
        id: "mock-user-id",
        email,
        firstName: "John",
        lastName: "Doe",
        role: "CUSTOMER",
        status: "ACTIVE",
        name: "John Doe"
      };

      // Store user data
      localStorage.setItem("user", JSON.stringify(mockUser));
      setUser(mockUser);
      
      toast.success("Login successful");
    } catch (err: unknown) {
      toast.error("Login failed");
      throw err;
    }
  };

  const register = async (data: RegisterData) => {
    try {
      // Mock registration for frontend development
      const mockUser: User = {
        id: "mock-user-id",
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role,
        status: "ACTIVE",
        name: `${data.firstName} ${data.lastName}`
      };

      // Store user data
      localStorage.setItem("user", JSON.stringify(mockUser));
      setUser(mockUser);
      
      toast.success("Registration successful");
    } catch (err: unknown) {
      toast.error("Registration failed");
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem("user");
    setUser(null);
    toast.success("Logged out");
  };

  const refreshToken = async () => {
    // Mock refresh token for frontend development
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        setUser(userData);
      }
    } catch (err) {
      logout();
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, refreshToken }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
