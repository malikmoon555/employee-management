import React, { createContext, useState, useContext, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const EmployeeContext = createContext();

export const EmployeeProvider = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [withdrawalRequests, setWithdrawalRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initial Data Fetch
  useEffect(() => {
    const fetchData = async () => {
      if (authLoading) return; // Wait for auth to be ready

      // If no user is logged in, we might not want to fetch data, 
      // but the app structure protects routes anyway. 
      // However, if we are on a protected page, user will be present.
      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        let empParams = {};
        let salesParams = {};
        let withdrawParams = {};

        if (user.role !== 'admin') {
          // Regular employee: Filter data
          // For employees list: show only themselves (optional, or maybe they can't see list)
          // But let's say they can see their own profile in the 'list'
          empParams = { userId: user.id };

          // For sales and withdrawals, assume user object has employeeId if it was returned by login
          // If they are a new user signing up, they might not have employeeId in localstorage yet 
          // if we didn't update the localstorage logic.
          // But let's try to use what we have.
          if (user.employeeId) {
            salesParams = { employeeId: user.employeeId };
            withdrawParams = { employeeId: user.employeeId };
          } else {
            // Fallback or maybe they don't have an employee record yet?
            // If the backend auto-creates it, they should have it.
            // But localstorage might be stale if they logged in BEFORE this update.
            // User was asked to re-login implicitly effectively.
          }
        }

        const [empData, prodData, salesData, withdrawData] = await Promise.all([
          api.getEmployees(empParams),
          api.getProducts(), // Products are public/global
          api.getSales(salesParams),
          api.getWithdrawals(withdrawParams)
        ]);

        setEmployees(empData || []);
        setProducts(prodData || []);
        setSales(salesData || []);
        setWithdrawalRequests(withdrawData || []);
      } catch (err) {
        console.error("Failed to fetch initial data:", err);
        setError("Failed to connect to backend. Using empty data.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, authLoading]); // Re-run when user changes (login/logout)

  // Helper to refresh sensitive data after transactions
  const refreshData = async () => {
    if (!user) return;
    try {
      let empParams = {};
      let salesParams = {};
      let withdrawParams = {};

      if (user.role !== 'admin') {
        empParams = { userId: user.id };
        if (user.employeeId) {
          salesParams = { employeeId: user.employeeId };
          withdrawParams = { employeeId: user.employeeId };
        }
      }

      const [empData, prodData, salesData, withdrawData] = await Promise.all([
        api.getEmployees(empParams),
        api.getProducts(),
        api.getSales(salesParams),
        api.getWithdrawals(withdrawParams)
      ]);
      setEmployees(empData || []);
      setProducts(prodData || []);
      setSales(salesData || []);
      setWithdrawalRequests(withdrawData || []);
    } catch (err) {
      console.error("Failed to refresh data:", err);
    }
  };

  // Employee operations
  const addEmployee = async (employee) => {
    try {
      const newEmployee = await api.addEmployee(employee);
      setEmployees(prev => [...prev, newEmployee]);
      return newEmployee;
    } catch (err) {
      console.error("Error adding employee:", err);
      throw err;
    }
  };

  const updateEmployee = async (id, updatedEmployee) => {
    try {
      const updated = await api.updateEmployee(id, updatedEmployee);
      setEmployees(prev => prev.map(emp => emp.id === id ? updated : emp));
    } catch (err) {
      console.error("Error updating employee:", err);
      throw err;
    }
  };

  const deleteEmployee = async (id) => {
    try {
      await api.deleteEmployee(id);
      setEmployees(prev => prev.filter(emp => emp.id !== id));
    } catch (err) {
      console.error("Error deleting employee:", err);
      throw err;
    }
  };

  // Product operations
  const addProduct = async (product) => {
    try {
      const newProduct = await api.addProduct(product);
      setProducts(prev => [...prev, newProduct]);
      return newProduct;
    } catch (err) {
      console.error("Error adding product:", err);
      throw err;
    }
  };

  const updateProduct = async (id, updatedProduct) => {
    try {
      const updated = await api.updateProduct(id, updatedProduct);
      setProducts(prev => prev.map(prod => prod.id === id ? updated : prod));
    } catch (err) {
      console.error("Error updating product:", err);
      throw err;
    }
  };

  const deleteProduct = async (id) => {
    try {
      await api.deleteProduct(id);
      setProducts(prev => prev.filter(prod => prod.id !== id));
    } catch (err) {
      console.error("Error deleting product:", err);
      throw err;
    }
  };

  // Sales operations
  const recordSale = async (employeeId, productId, quantity) => {
    try {
      // Optimistic check (optional, but good for UX)
      const product = products.find(p => p.id === productId);
      if (!product || product.stock < quantity) {
        throw new Error('Insufficient stock (checked locally)');
      }

      const saleData = { employeeId, productId, quantity };
      await api.recordSale(saleData);

      // Since a sale affects stock AND commissions, we should re-fetch to be safe
      // Alternatively, the backend response could return the updated { stock, commission }
      await refreshData();
    } catch (err) {
      console.error("Error recording sale:", err);
      throw err;
    }
  };

  const getEmployeeSales = (employeeId) => {
    return sales
      .filter(s => s.employeeId === employeeId)
      .map(sale => {
        const product = products.find(p => p.id === sale.productId);
        return {
          ...sale,
          productName: product?.name || 'Unknown Product',
          amount: sale.amount || 0,
        };
      });
  };

  // Withdrawal request operations
  const requestWithdrawal = async (employeeId, amount) => {
    try {
      const newRequest = await api.requestWithdrawal({ employeeId, amount });
      setWithdrawalRequests(prev => [newRequest, ...prev]);
      return newRequest;
    } catch (err) {
      console.error("Error requesting withdrawal:", err);
      throw err;
    }
  };

  const approveWithdrawal = async (requestId, adminId = null) => {
    try {
      await api.updateWithdrawalStatus(requestId, { status: 'approved', processedBy: adminId });
      await refreshData(); // Commission balance changes, so refresh
      return true;
    } catch (err) {
      console.error("Error approving withdrawal:", err);
      throw err;
    }
  };

  const declineWithdrawal = async (requestId, reason = '') => {
    try {
      await api.updateWithdrawalStatus(requestId, { status: 'declined', reason });
      await refreshData();
      return true;
    } catch (err) {
      console.error("Error declining withdrawal:", err);
      throw err;
    }
  };

  return (
    <EmployeeContext.Provider
      value={{
        employees,
        products,
        sales,
        withdrawalRequests,
        loading,
        error,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        addProduct,
        updateProduct,
        deleteProduct,
        recordSale,
        getEmployeeSales,
        requestWithdrawal,
        approveWithdrawal,
        declineWithdrawal,
        refreshData,
      }}
    >
      {children}
    </EmployeeContext.Provider>
  );
};

export const useEmployees = () => {
  const context = useContext(EmployeeContext);
  if (!context) {
    throw new Error('useEmployees must be used within EmployeeProvider');
  }
  return context;
};
