const API_URL = process.env.NODE_ENV === 'production' 
  ? '/api' 
  : 'http://localhost:5001/api';

// Helper to get auth headers
const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    const headers = { "Content-Type": "application/json" };
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
};

export const api = {
    // Auth
    login: async (credentials) => {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(credentials),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || "Login failed");
        }
        return response.json();
    },
    signup: async (userData) => {
        const response = await fetch(`${API_URL}/auth/signup`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(userData),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || "Signup failed");
        }
        return response.json();
    },
    updatePassword: async (passwordData) => {
        const response = await fetch(`${API_URL}/auth/password`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(passwordData),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || "Failed to update password");
        }
        return response.json();
    },
    updateProfile: async (profileData) => {
        const response = await fetch(`${API_URL}/auth/profile`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(profileData),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || "Failed to update profile");
        }
        return response.json();
    },

    // Employees
    getEmployees: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const url = query ? `${API_URL}/employees?${query}` : `${API_URL}/employees`;
        const response = await fetch(url, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error("Failed to fetch employees");
        return response.json();
    },
    addEmployee: async (employee) => {
        const response = await fetch(`${API_URL}/employees`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(employee),
        });
        if (!response.ok) throw new Error("Failed to add employee");
        return response.json();
    },
    updateEmployee: async (id, data) => {
        const response = await fetch(`${API_URL}/employees/${id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error("Failed to update employee");
        return response.json();
    },
    deleteEmployee: async (id) => {
        const response = await fetch(`${API_URL}/employees/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders(),
        });
        if (!response.ok) throw new Error("Failed to delete employee");
        return response.json(); // Optional, depending on backend
    },

    // Products
    getProducts: async () => {
        const response = await fetch(`${API_URL}/products`, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error("Failed to fetch products");
        return response.json();
    },
    addProduct: async (product) => {
        const response = await fetch(`${API_URL}/products`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(product),
        });
        if (!response.ok) throw new Error("Failed to add product");
        return response.json();
    },
    updateProduct: async (id, data) => {
        const response = await fetch(`${API_URL}/products/${id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error("Failed to update product");
        return response.json();
    },
    deleteProduct: async (id) => {
        const response = await fetch(`${API_URL}/products/${id}`, {
            method: "DELETE",
            headers: getAuthHeaders(),
        });
        if (!response.ok) throw new Error("Failed to delete product");
        return response.json();
    },

    // Sales
    getSales: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const url = query ? `${API_URL}/sales?${query}` : `${API_URL}/sales`;
        const response = await fetch(url, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error("Failed to fetch sales");
        return response.json();
    },
    recordSale: async (saleData) => {
        const response = await fetch(`${API_URL}/sales`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(saleData),
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || "Failed to record sale");
        }
        return response.json();
    },

    // Withdrawal Requests
    getWithdrawals: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const url = query ? `${API_URL}/withdrawals?${query}` : `${API_URL}/withdrawals`;
        const response = await fetch(url, { headers: getAuthHeaders() });
        if (!response.ok) throw new Error("Failed to fetch withdrawals");
        return response.json();
    },
    requestWithdrawal: async (data) => {
        const response = await fetch(`${API_URL}/withdrawals`, {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || "Failed to request withdrawal");
        }
        return response.json();
    },
    updateWithdrawalStatus: async (id, statusData) => {
        // statusData e.g. { status: 'approved', processedBy: ... }
        const response = await fetch(`${API_URL}/withdrawals/${id}`, {
            method: "PUT",
            headers: getAuthHeaders(),
            body: JSON.stringify(statusData),
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || "Failed to update withdrawal");
        }
        return response.json();
    },
};
