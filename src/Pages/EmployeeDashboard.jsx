import React, { useState, useEffect } from 'react';
import { useEmployees } from '../context/EmployeeContext';
import { useAuth } from '../context/AuthContext';
import { Users, UserCircle, PieChart, ShoppingCart, Wallet, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import SettingsPage from './Settings';
import Skeleton from 'react-loading-skeleton';
import { StatsSkeleton, TableSkeleton } from '../components/LoadingSkeleton';

function EmployeeDashboard() {
    const { employees, products, recordSale, getEmployeeSales, sales, requestWithdrawal, withdrawalRequests, refreshData, loading } = useEmployees();
    const { user } = useAuth();

    const isAdmin = user?.role === 'admin';

    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [selectedMonth] = useState(new Date().toISOString().slice(0, 7));

    // Initialize activeTab from localStorage or default to 'overview'
    const [activeTab, setActiveTab] = useState(() => {
        return localStorage.getItem('employee_active_tab') || 'overview';
    });

    const [withdrawAmount, setWithdrawAmount] = useState('');

    // Persist activeTab whenever it changes
    useEffect(() => {
        localStorage.setItem('employee_active_tab', activeTab);
    }, [activeTab]);

    // Listen to remote tab changes from Header Dropdown Settings
    useEffect(() => {
        const handleRemoteTabChange = () => {
            const storedTab = localStorage.getItem('employee_active_tab');
            if (storedTab) setActiveTab(storedTab);
        };
        window.addEventListener('dashboardTabChange', handleRemoteTabChange);
        return () => window.removeEventListener('dashboardTabChange', handleRemoteTabChange);
    }, []);

    // Persist selectedEmployee for Admin view
    useEffect(() => {
        if (isAdmin && selectedEmployee) {
            localStorage.setItem('admin_selected_employee_id', selectedEmployee.id);
        }
    }, [selectedEmployee, isAdmin]);

    // Restore selectedEmployee for Admin view
    useEffect(() => {
        // Only run if admin, employees are loaded, and we don't have a selection yet
        if (isAdmin && employees.length > 0 && !selectedEmployee) {
            const savedId = localStorage.getItem('admin_selected_employee_id');
            if (savedId) {
                const found = employees.find(e => e.id === savedId);
                if (found) setSelectedEmployee(found);
            }
        }
    }, [isAdmin, employees, selectedEmployee]);

    // Auto-select logged-in employee
    useEffect(() => {
        if (user && user.role !== 'admin' && employees.length > 0) {
            // Assuming user.employeeId is linked. If not, we might need to match by email or id depending on schema
            // user.id is usually the auth id. If AuthContext stores linked employeeId, use that.
            // Based on previous context, user object has user.employeeId
            const myProfile = employees.find(e => e.id === user.employeeId || e.userId === user.id);
            if (myProfile) {
                setSelectedEmployee(myProfile);
            }
        }
    }, [user, employees]);

    const handleRecordSale = async () => {
        if (!selectedEmployee || !selectedProduct) {
            toast.error('Please select a product');
            return;
        }
        try {
            await recordSale(selectedEmployee.id, selectedProduct.id, parseInt(quantity));
            toast.success('Sale recorded successfully!', {
                style: {
                    borderRadius: '12px',
                    background: '#1F2937',
                    color: '#fff',
                },
            });
            setQuantity(1);
            setSelectedProduct(null);
            refreshData(); // Ensure UI updates
        } catch (error) {
            console.error(error);
            toast.error(error.message || 'Failed to record sale');
        }
    };

    const handleWithdraw = async () => {
        if (!selectedEmployee) return;
        if (!withdrawAmount || Number(withdrawAmount) <= 0) {
            toast.error("Please enter a valid amount");
            return;
        }
        if (Number(withdrawAmount) > selectedEmployee.totalCommission) {
            toast.error("Insufficient commission balance");
            return;
        }

        try {
            await requestWithdrawal(selectedEmployee.id, Number(withdrawAmount));
            toast.success('Withdrawal request sent!');
            setWithdrawAmount('');
            refreshData();
        } catch (error) {
            toast.error(error.message || 'Failed to request withdrawal');
        }
    };

    const employeeSales = selectedEmployee ? getEmployeeSales(selectedEmployee.id) : [];

    const employeeWithdrawals = selectedEmployee
        ? withdrawalRequests.filter(r => r.employeeId === selectedEmployee.id)
        : [];

    const calculateMonthlyCommission = (employee) => {
        if (employee.paymentType !== 'commission') return 0;
        const monthYear = selectedMonth;
        const employeeSales = sales.filter(s => s.employeeId === employee.id);
        let monthlyComm = 0;
        employeeSales.forEach(sale => {
            const saleDate = new Date(sale.date).toISOString().slice(0, 7);
            if (saleDate === monthYear) {
                monthlyComm += (sale.amount * employee.amount) / 100;
            }
        });
        return monthlyComm;
    };

    const calculateLifetimeEarnings = (employee) => {
        if (employee.paymentType !== 'commission') return 0;
        // Simplified lifetime calculation matching dashboard logic
        const empSales = sales.filter(s => s.employeeId === employee.id);
        return empSales.reduce((sum, sale) => sum + ((sale.amount * employee.amount) / 100), 0);
    };

    const calculateTotalSalesVolume = (employee) => {
        const empSales = sales.filter(s => s.employeeId === employee.id);
        return empSales.reduce((sum, sale) => sum + (Number(sale.amount) || 0), 0);
    };



    // RENDER HELPERS
    const renderStatsCard = (emp) => (
        <div key={emp.id} className="relative overflow-hidden bg-white rounded-2xl p-6 shadow-lg border border-gray-100 transition-all duration-300">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-50 to-blue-50 rounded-bl-full -mr-10 -mt-10 opacity-50"></div>

            <div className="relative z-10">
                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                    <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center text-2xl font-bold text-indigo-600 shadow-inner">
                        {emp.name.charAt(0)}
                    </div>
                    <div>
                        <h3 className="text-xl font-bold text-gray-900 leading-tight">{emp.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider ${emp.paymentType === 'commission' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}`}>
                                {emp.paymentType} {emp.paymentType === 'commission' && `(${emp.amount}%)`}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="space-y-4">
                    {emp.paymentType === 'commission' && (
                        <>
                            {/* Sales Volume */}
                            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Total Sales Generated</p>
                                <p className="text-lg font-bold text-gray-700">Rs. {calculateTotalSalesVolume(emp).toLocaleString()}</p>
                            </div>

                            {/* Earnings */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                                    <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wide">Commission Earned</p>
                                    <p className="text-base font-black text-blue-900">Rs. {calculateLifetimeEarnings(emp).toLocaleString()}</p>
                                </div>
                                <div className="bg-green-50 rounded-xl p-3 border border-green-100">
                                    <p className="text-[10px] font-bold text-green-600 uppercase tracking-wide">Available Balance</p>
                                    <p className="text-base font-black text-green-900">Rs. {(emp.totalCommission || 0).toLocaleString()}</p>
                                </div>
                            </div>

                            {/* Monthly */}
                            <div>
                                <p className="text-xs text-gray-400 uppercase font-semibold text-right">This Month: <span className="text-gray-900 font-bold">Rs. {calculateMonthlyCommission(emp).toLocaleString()}</span></p>
                            </div>
                        </>
                    )}

                    {emp.paymentType === 'salary' && (
                        <div className="bg-gray-50 rounded-xl p-4 text-center">
                            <p className="text-sm text-gray-500">Salary Account</p>
                            <p className="text-2xl font-bold text-gray-900">Rs. {emp.amount.toLocaleString()}/mo</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    // --- RENDER ---
    const SidebarItem = ({ id, label, icon }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`flex-shrink-0 md:w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all duration-300 group ${activeTab === id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 ring-1 ring-white/10 translate-x-1'
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
        >
            <span className={`transition-transform duration-300 ${activeTab === id ? 'scale-110 rotate-3' : 'group-hover:scale-110'}`}>{icon}</span>
            {label}
        </button>
    );

    // If Admin, keep the specific Admin View (or genericize it, but sticking to logic is safer)
    if (isAdmin) {
        return (
            <div className="min-h-screen bg-gray-50 font-sans flex text-gray-800">
                {/* Admin Sidebar for this specific page (Personnel List) */}
                <aside className="w-80 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0 overflow-hidden print:hidden">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                        <h2 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                            <Users size={20} className="text-indigo-600" /> Personnel
                        </h2>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                        {employees.map(emp => (
                            <button
                                key={emp.id}
                                onClick={() => setSelectedEmployee(emp)}
                                className={`w-full text-left p-3 rounded-xl transition-all duration-200 border flex items-center gap-3 ${selectedEmployee?.id === emp.id
                                    ? 'border-indigo-600 bg-indigo-50 shadow-sm ring-1 ring-indigo-600'
                                    : 'border-transparent hover:bg-gray-50'
                                    }`}
                            >
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${selectedEmployee?.id === emp.id ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-600'}`}>
                                    {emp.name.charAt(0)}
                                </div>
                                <div className="truncate font-medium text-sm text-gray-700">
                                    {emp.name}
                                </div>
                            </button>
                        ))}
                    </div>
                </aside>

                {/* Main Content Area for Admin View */}
                <main className="flex-1 overflow-y-auto p-8">
                    {!selectedEmployee ? (
                        <div className="flex flex-col items-center justify-center h-full text-center opacity-50">
                            <UserCircle size={80} className="text-gray-300 mb-4" />
                            <h3 className="text-xl font-bold">Select an employee to manage</h3>
                        </div>
                    ) : (
                        <div className="max-w-4xl mx-auto space-y-8">
                            <div className="mb-6">
                                <h1 className="text-3xl font-black text-gray-900">{selectedEmployee.name}</h1>
                                <p className="text-gray-500">Managing employee profile and transactions</p>
                            </div>
                            {/* Render Tabs/Content similar to user view but simplified for Admin inspection */}
                            {renderStatsCard(selectedEmployee)}
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                                    <h3 className="font-bold">Recent History</h3>
                                </div>
                                {/* Re-use table logic or keep simple */}
                                <div className="p-6 text-center text-gray-500">
                                    Transaction controls available in full view.
                                </div>
                            </div>
                        </div>
                    )}
                </main>
            </div>
        );
    }

    // --- USER DASHBOARD LAYOUT (New Sidebar) ---
    return (
        <div className="flex flex-col md:flex-row h-screen bg-gray-50 dark:bg-[#0f172a] font-sans text-gray-900 dark:text-slate-200 overflow-hidden">
            {/* 1. SIDEBAR */}
            <aside className="w-full md:w-64 bg-[#0b0f19] md:h-screen border-b md:border-b-0 md:border-r border-slate-800/50 flex flex-col z-30 flex-shrink-0 print:hidden overflow-hidden">
                {/* Logo Area */}
                <div className="hidden md:flex h-16 items-center px-6 border-b border-slate-800/50 bg-[#0b0f19]">
                    <span className="text-xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-indigo-300">
                        WORKSPACE
                    </span>
                </div>

                {/* Navigation (Responsive) */}
                <nav className="flex md:flex-col overflow-x-auto md:overflow-x-visible p-2 md:p-4 gap-1 md:gap-2 scrollbar-hide">
                    <SidebarItem id="overview" label="Overview" icon={<PieChart size={20} />} />
                    <SidebarItem id="sales" label="New Sale" icon={<ShoppingCart size={20} />} />
                    {selectedEmployee?.paymentType === 'commission' && (
                        <SidebarItem id="withdraw" label="Withdrawals" icon={<Wallet size={20} />} />
                    )}
                    <SidebarItem id="history" label="Sale Record" icon={<ClipboardList size={20} />} />
                    <SidebarItem id="settings" label="Settings" icon={<span className="text-xl">⚙️</span>} />
                </nav>

                {/* Profile Widget (Desktop Bottom) */}
                <div className="hidden md:block mt-auto p-4 border-t border-slate-800/50">
                    <button 
                        onClick={() => setActiveTab('settings')}
                        className={`w-full text-left p-3 rounded-2xl transition-all duration-300 group border border-transparent flex items-center gap-3 ${activeTab === 'settings' ? 'bg-slate-800/80 border-slate-700/50 shadow-lg' : 'hover:bg-slate-800/40'}`}
                    >
                        <div className="w-10 h-10 flex-shrink-0 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold overflow-hidden shadow-inner uppercase">
                            {user?.avatar ? <img src={user.avatar} alt="P" className="w-full h-full object-cover" /> : user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-black text-slate-100 uppercase truncate tracking-tight">{user?.name || 'Staff'}</p>
                            <p className="text-[10px] text-slate-500 truncate lowercase">{user?.email}</p>
                        </div>
                    </button>
                </div>
            </aside>

            {/* 2. MAIN CONTENT */}
            <main className="flex-1 flex flex-col overflow-hidden bg-gray-50 dark:bg-[#0f172a] relative">
                {/* Header */}
                <header className="h-16 bg-white dark:bg-[#111827] border-b border-gray-200 dark:border-slate-800/50 flex items-center justify-between px-6 md:px-8 sticky top-0 z-20 shadow-sm">
                    <div className="flex items-center gap-3">
                        <h2 className="text-xl font-black text-gray-900 dark:text-white tracking-tight capitalize">{activeTab.replace('-', ' ')}</h2>
                    </div>
                    {selectedEmployee && (
                        <div className="flex items-center gap-3 bg-indigo-50 dark:bg-indigo-500/10 px-4 py-2 rounded-2xl border border-indigo-100 dark:border-indigo-500/20 shadow-sm">
                            <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Balance</span>
                            <span className="text-sm font-black text-indigo-700 dark:text-slate-100">Rs. {(selectedEmployee.totalCommission || 0).toLocaleString()}</span>
                        </div>
                    )}
                </header>

                {/* Content Body */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="max-w-5xl mx-auto space-y-8">

                        {/* OVERVIEW TAB */}
                        {activeTab === 'overview' && selectedEmployee && (
                            <div className="space-y-6 animate-fadeIn">
                                {loading ? <StatsSkeleton /> : renderStatsCard(selectedEmployee)}
                                {/* Recent Activity Summary */}
                                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 dark:bg-[#111827] dark:border-slate-800/60">
                                    <h3 className="font-bold text-gray-800 dark:text-white mb-4">Recent Activity</h3>
                                    <div className="divide-y divide-gray-100 dark:divide-slate-800/50">
                                        {loading ? <Skeleton count={3} height={50} className="mb-2" /> : employeeSales.slice(0, 3).map((sale, i) => (
                                            <div key={i} className="py-3 flex justify-between items-center">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-500/10 flex items-center justify-center text-green-600">
                                                        <ShoppingCart size={14} />
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-bold text-gray-900 dark:text-slate-200">Sold {sale.productName}</p>
                                                        <p className="text-xs text-gray-500">{new Date(sale.date).toLocaleDateString()}</p>
                                                    </div>
                                                </div>
                                                <span className="text-sm font-bold text-gray-900 dark:text-slate-200">+Rs. {sale.amount.toLocaleString()}</span>
                                            </div>
                                        ))}
                                        {!loading && employeeSales.length === 0 && <p className="text-sm text-gray-500 py-2">No recent sales found.</p>}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* SALES TAB */}
                        {activeTab === 'sales' && (
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden max-w-2xl mx-auto animate-fadeIn">
                                <div className="p-6 md:p-8 space-y-6">
                                    <div className="text-center">
                                        <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-600">
                                            <ShoppingCart size={32} />
                                        </div>
                                        <h2 className="text-2xl font-black text-gray-900">Record New Sale</h2>
                                        <p className="text-gray-500 text-sm">Select a product and quantity to record.</p>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Select Product</label>
                                        <select
                                            value={selectedProduct?.id || ''}
                                            onChange={e => {
                                                const product = products.find(p => p.id === e.target.value);
                                                setSelectedProduct(product);
                                            }}
                                            className="w-full rounded-xl border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-3 text-sm"
                                        >
                                            <option value="">-- Choose Item --</option>
                                            {products.map(product => (
                                                <option key={product.id} value={product.id}>
                                                    {product.name} — Rs. {product.price.toLocaleString()}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="flex-1">
                                            <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Quantity</label>
                                            <div className="flex items-center">
                                                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-12 h-12 rounded-l-xl border border-gray-300 bg-gray-50 text-gray-600 font-bold hover:bg-gray-100 text-lg">-</button>
                                                <input type="number" min="1" value={quantity} onChange={e => setQuantity(parseInt(e.target.value) || 1)} className="w-full h-12 border-y border-gray-300 text-center focus:ring-0 font-bold text-gray-800 text-lg" />
                                                <button onClick={() => setQuantity(quantity + 1)} className="w-12 h-12 rounded-r-xl border border-gray-300 bg-gray-50 text-gray-600 font-bold hover:bg-gray-100 text-lg">+</button>
                                            </div>
                                        </div>
                                    </div>

                                    {selectedProduct && (
                                        <div className="bg-indigo-50 rounded-xl p-4 flex justify-between items-center">
                                            <span className="font-bold text-indigo-900">Total Amount</span>
                                            <span className="font-black text-2xl text-indigo-600">Rs. {(selectedProduct.price * quantity).toLocaleString()}</span>
                                        </div>
                                    )}

                                    <button
                                        onClick={handleRecordSale}
                                        disabled={!selectedProduct}
                                        className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all duration-200 transform active:scale-95 ${selectedProduct
                                            ? 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 hover:-translate-y-1'
                                            : 'bg-gray-300 cursor-not-allowed'
                                            }`}
                                    >
                                        Confirm Sale
                                    </button>
                                </div>
                            </div>
                        )}


                        {activeTab === 'withdraw' && (
                            <>
                                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden max-w-2xl mx-auto animate-fadeIn mb-8">
                                    <div className="p-8 space-y-8">
                                        <div className="text-center">
                                            <div className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">Available Balance</div>
                                            <h2 className="text-5xl font-black text-gray-900">Rs. {(selectedEmployee?.totalCommission || 0).toLocaleString()}</h2>
                                        </div>

                                        <div className="max-w-xs mx-auto space-y-4">
                                            <div className="relative">
                                                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                    <span className="text-gray-400 font-bold">Rs.</span>
                                                </div>
                                                <input
                                                    type="number"
                                                    value={withdrawAmount}
                                                    onChange={(e) => setWithdrawAmount(e.target.value)}
                                                    placeholder="0.00"
                                                    className="pl-12 w-full rounded-2xl border-gray-300 py-4 font-black text-2xl text-gray-800 focus:ring-green-500 focus:border-green-500 shadow-sm"
                                                />
                                            </div>
                                            <button
                                                onClick={handleWithdraw}
                                                className="w-full py-4 bg-green-600 text-white font-bold rounded-2xl hover:bg-green-700 transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 active:scale-95"
                                            >
                                                Submit Request
                                            </button>
                                        </div>
                                        <div className="text-center text-xs text-gray-400">
                                            Requests are usually processed within 24 hours.
                                        </div>
                                    </div>
                                </div>

                                {/* Moved Withdrawal History Here */}
                                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden max-w-2xl mx-auto animate-fadeIn">
                                    <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
                                        <h3 className="font-bold text-gray-800">Withdrawal History</h3>
                                    </div>
                                    <div className="p-6">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-sm whitespace-nowrap min-w-full">
                                                <tbody className="divide-y divide-gray-100">
                                                    {employeeWithdrawals.slice(0, 5).map(req => (
                                                        <tr key={req.id} className="hover:bg-gray-50">
                                                            <td className="py-3 text-gray-600">{new Date(req.requestedAt).toLocaleDateString()}</td>
                                                            <td className="py-3 font-bold text-gray-800">Rs. {req.amount.toLocaleString()}</td>
                                                            <td className="py-3 text-right">
                                                                <span
                                                                    onClick={() => req.status === 'declined' && req.reason && alert(`Reason:\n${req.reason}`)}
                                                                    className={`px-2 py-1 rounded text-xs font-bold uppercase cursor-pointer ${req.status === 'approved' ? 'bg-green-100 text-green-700' :
                                                                        req.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                                                            'bg-red-100 text-red-700'
                                                                        }`}
                                                                >
                                                                    {req.status}
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                    {employeeWithdrawals.length === 0 && <tr><td className="py-4 text-gray-400">No withdrawals yet</td></tr>}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {/* HISTORY TAB */}
                        {activeTab === 'history' && (
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden animate-fadeIn">
                                <div className="px-6 py-4 border-b border-gray-100 bg-gray-50 flex gap-4">
                                    <h3 className="font-bold text-gray-800">Transaction History</h3>
                                </div>
                                <div className="p-6">
                                    <div className="space-y-8">
                                        {/* Sales History */}
                                        <div>
                                            <h4 className="text-sm font-bold text-gray-500 uppercase mb-3">Recent Sales</h4>
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-sm whitespace-nowrap min-w-full">
                                                    <tbody className="divide-y divide-gray-100">
                                                        {employeeSales.slice(0, 5).map((sale, idx) => (
                                                            <tr key={idx} className="hover:bg-gray-50">
                                                                <td className="py-3 text-gray-600">{new Date(sale.date).toLocaleDateString()}</td>
                                                                <td className="py-3 font-medium text-gray-900">{sale.productName} (x{sale.quantity})</td>
                                                                <td className="py-3 text-right font-bold text-gray-900">Rs. {sale.amount.toLocaleString()}</td>
                                                            </tr>
                                                        ))}
                                                        {employeeSales.length === 0 && <tr><td className="py-4 text-gray-400">No sales yet</td></tr>}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>


                                    </div>
                                </div>
                            </div>
                        )}

                        {/* SETTINGS TAB */}
                        {activeTab === 'settings' && (
                            <div className="animate-fadeIn">
                                <SettingsPage />
                            </div>
                        )}
                        
                    </div>
                </div>
            </main>
        </div>
    );
}

export default EmployeeDashboard;
