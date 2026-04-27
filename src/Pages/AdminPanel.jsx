import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useEmployees } from '../context/EmployeeContext';
import CommissionReport from './CommissionReport';
import SettingsPage from './Settings';
import {
  PieChart, Users, Package, Wallet, TrendingUp, AlertTriangle,
  Coins, Landmark, Trophy, ShoppingCart, Bell, CheckCircle,
  Search, CalendarDays, CalendarSync, Award, Pencil, Trash2, UserCheck
} from 'lucide-react';
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { StatsSkeleton, TableSkeleton } from '../components/LoadingSkeleton';
import Skeleton from 'react-loading-skeleton';

function AdminPanel() {
  const { user } = useAuth();
  const {
    employees,
    products,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addProduct,
    updateProduct,
    deleteProduct,
    withdrawalRequests,
    approveWithdrawal,
    declineWithdrawal,
    sales,
    loading,
  } = useEmployees();

  // Initialize activeTab from localStorage
  const [activeTab, setActiveTab] = useState(() => {
    return localStorage.getItem('admin_panel_active_tab') || 'overview';
  });

  // Persist activeTab
  React.useEffect(() => {
    localStorage.setItem('admin_panel_active_tab', activeTab);
  }, [activeTab]);

  // Listen to remote tab changes
  React.useEffect(() => {
    const handleRemoteTabChange = () => {
      const storedTab = localStorage.getItem('admin_panel_active_tab');
      if (storedTab) setActiveTab(storedTab);
    };
    window.addEventListener('dashboardTabChange', handleRemoteTabChange);
    return () => window.removeEventListener('dashboardTabChange', handleRemoteTabChange);
  }, []);

  const [searchTerm, setSearchTerm] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('all');

  // Form states
  const [empForm, setEmpForm] = useState({ name: '', email: '', username: '', paymentType: 'salary', amount: '' });
  const [editingEmpId, setEditingEmpId] = useState(null);
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);

  const [prodForm, setProdForm] = useState({ name: '', price: '', stock: '' });
  const [editingProdId, setEditingProdId] = useState(null);
  const [isProdModalOpen, setIsProdModalOpen] = useState(false);

  // --- Calculations ---
  const totalRevenue = (sales || []).reduce((sum, sale) => sum + (Number(sale.amount) || 0), 0);
  const totalLifetimeCommission = (employees || []).reduce((sum, emp) => sum + (Number(emp.totalCommission) || 0), 0);
  const totalWithdrawn = (withdrawalRequests || [])
    .filter(r => r.status === 'approved')
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const totalCommissionExpense = totalLifetimeCommission + totalWithdrawn;
  const netProfit = totalRevenue - totalCommissionExpense;

  // --- Charts ---
  const chartData = (sales || []).reduce((acc, curr) => {
    const date = new Date(curr.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const found = acc.find(item => item.name === date);
    if (found) found.amount += curr.amount;
    else acc.push({ name: date, amount: curr.amount });
    return acc;
  }, []).slice(-7);

  const productPerformance = (products || []).map(prod => {
    const totalSold = (sales || []).filter(s => s.productId === prod.id)
      .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    return { name: prod.name, sales: totalSold };
  }).sort((a, b) => b.sales - a.sales).slice(0, 5);

  // --- Filtering & Pagination ---
  const filteredEmployees = (employees || []).filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = employeeFilter === 'all' || e.paymentType === employeeFilter;
    return matchesSearch && matchesType;
  });

  const filteredProducts = (products || []).filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const itemsPerPage = 5;
  const [empCurrentPage, setEmpCurrentPage] = useState(1);
  const [prodCurrentPage, setProdCurrentPage] = useState(1);

  React.useEffect(() => { setEmpCurrentPage(1); }, [searchTerm, employeeFilter]);
  React.useEffect(() => { setProdCurrentPage(1); }, [searchTerm]);

  const currentEmployees = filteredEmployees.slice((empCurrentPage - 1) * itemsPerPage, empCurrentPage * itemsPerPage);
  const empTotalPages = Math.ceil(filteredEmployees.length / itemsPerPage);

  const currentProducts = filteredProducts.slice((prodCurrentPage - 1) * itemsPerPage, prodCurrentPage * itemsPerPage);
  const prodTotalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  // --- Leaderboard ---
  const leaderboardData = (employees || [])
    .filter(e => e.paymentType === 'commission')
    .map(emp => {
      const empSales = (sales || []).filter(s => s.employeeId === emp.id);
      const revenue = empSales.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
      return { ...emp, totalRevenue: revenue, totalItems: empSales.length };
    })
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 5);

  // --- Withdrawal Stats ---
  const approvedReqs = (withdrawalRequests || []).filter(r => r.status === 'approved');
  const totalApprovedWithdrawal = approvedReqs.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  
  const now = new Date();
  const todayStr = now.toDateString();
  const monthYearStr = `${now.getMonth()}-${now.getFullYear()}`;

  const todayWithdrawal = approvedReqs.filter(r => new Date(r.requestedAt).toDateString() === todayStr)
    .reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const monthWithdrawal = approvedReqs.filter(r => {
    const d = new Date(r.requestedAt);
    return `${d.getMonth()}-${d.getFullYear()}` === monthYearStr;
  }).reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  // --- Handlers ---
  const handleEmpSubmit = async (e) => {
    e.preventDefault();
    const data = { ...empForm, amount: parseFloat(empForm.amount) };
    try {
      if (editingEmpId) {
        await updateEmployee(editingEmpId, data);
        toast.success('Staff details updated!');
      } else {
        const response = await addEmployee(data);
        console.log("New Staff Response:", response);

        if (response.generatedUsername && response.tempPassword) {
          toast.success(
            <span>
              <b>Staff Created!</b><br/>
              User: <span className="font-mono text-indigo-600 font-bold">{response.generatedUsername}</span><br/>
              Pass: <span className="font-mono text-indigo-600 font-bold">{response.tempPassword}</span>
            </span>,
            { duration: 10000 }
          );
        } else {
          toast.success('Staff added successfully!');
        }
      }
      setIsEmpModalOpen(false);
      setEmpForm({ name: '', email: '', username: '', paymentType: 'salary', amount: '' });
      setEditingEmpId(null);
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  const handleProdSubmit = (e) => {
    e.preventDefault();
    const data = { ...prodForm, price: parseFloat(prodForm.price), stock: parseInt(prodForm.stock) };
    if (editingProdId) updateProduct(editingProdId, data);
    else addProduct(data);
    setIsProdModalOpen(false);
    setProdForm({ name: '', price: '', stock: '' });
    setEditingProdId(null);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 flex flex-col md:flex-row items-start">
      <aside className="w-full md:w-72 bg-[#0b0f19] md:h-[calc(100vh-4rem)] md:sticky md:top-16 flex-shrink-0 z-40 border-b md:border-b-0 md:border-r border-slate-800/50 print:hidden overflow-hidden flex flex-col">
        <div className="flex-1 flex flex-col p-4">
          <nav className="flex md:flex-col gap-2 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 scrollbar-hide">
            {[
              { id: 'overview', label: 'Dashboard', icon: <PieChart size={20} /> },
              { id: 'employees', label: 'Employees', icon: <Users size={20} /> },
              { id: 'products', label: 'Products', icon: <Package size={20} /> },
              { id: 'withdrawals', label: 'Requests', icon: <Wallet size={20} /> },
              { id: 'reports', label: 'Reports', icon: <TrendingUp size={20} /> }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id); setSearchTerm(''); }}
                className={`flex-shrink-0 md:w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-300 group
                  ${activeTab === tab.id ? 'bg-indigo-600/90 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'}`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </nav>

          <div className="hidden md:flex flex-col gap-2 mt-auto pt-6 border-t border-slate-800/50">
            <button onClick={() => setActiveTab('settings')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold ${activeTab === 'settings' ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:bg-slate-800/50'}`}>
              <span className="text-xl">⚙️</span> Settings
            </button>
            <div className="mt-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold uppercase overflow-hidden">
                  {user?.avatar ? <img src={user.avatar} alt="A" className="w-full h-full object-cover" /> : user?.name?.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-200 uppercase truncate">{user?.name || 'Admin'}</p>
                  <p className="text-[10px] text-slate-500 truncate">{user?.email}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
        <div className="max-w-6xl mx-auto space-y-8">
          {activeTab !== 'reports' && (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight capitalize border-l-4 border-indigo-600 pl-4">
                  {activeTab.replace('-', ' ')}
                </h1>
                <p className="text-sm font-medium text-gray-500 mt-1">Manage your {activeTab} data efficiently.</p>
              </div>
              {activeTab === 'overview' && (
                <div className="bg-white px-4 py-2 rounded-2xl shadow-sm border border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-widest">
                  {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reports' && <CommissionReport isEmbedded={true} />}

          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fadeIn">
              {loading ? <StatsSkeleton /> : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard label="Revenue" value={totalRevenue} color="indigo" icon={<Coins size={18}/>} />
                  <StatCard label="Expenses" value={totalCommissionExpense} color="orange" icon={<Wallet size={18}/>} />
                  <StatCard label="Net Earnings" value={netProfit} color="emerald" icon={<Landmark size={18}/>} />
                  <StatCard label="Unpaid Balance" value={totalLifetimeCommission} color="blue" icon={<TrendingUp size={18}/>} />
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartContainer title="Revenue Trend">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Area type="monotone" dataKey="amount" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.1} />
                    </AreaChart>
                  </ResponsiveContainer>
                </ChartContainer>
                <ChartContainer title="Top Products">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={productPerformance} layout="vertical">
                      <YAxis dataKey="name" type="category" width={80} axisLine={false} tickLine={false} />
                      <XAxis type="number" hide />
                      <Tooltip />
                      <Bar dataKey="sales" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="font-bold text-gray-800 text-lg flex items-center gap-2 mb-6">
                  <Trophy size={20} className="text-yellow-500" /> Top Performers
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-xs font-bold text-gray-400 uppercase border-b border-gray-100">
                        <th className="pb-3 px-2">Employee</th>
                        <th className="pb-3 text-right">Items</th>
                        <th className="pb-3 text-right pr-2">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {leaderboardData.map((emp, i) => (
                        <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                          <td className="py-4 px-2">
                             <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs uppercase">{emp.name.charAt(0)}</div>
                                <div><p className="font-bold text-sm">{emp.name}</p></div>
                             </div>
                          </td>
                          <td className="py-4 text-right text-sm">{emp.totalItems}</td>
                          <td className="py-4 text-right pr-2 font-bold text-green-600 text-sm">Rs. {emp.totalRevenue.toLocaleString()}</td>
                        </tr>
                      ))}
                      {!loading && leaderboardData.length === 0 && <tr><td colSpan="3" className="py-8 text-center text-gray-400">No sales data.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'employees' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex flex-wrap gap-4 items-center justify-between">
                <button
                  onClick={() => { setEditingEmpId(null); setEmpForm({ name: '', email: '', username: '', paymentType: 'salary', amount: '' }); setIsEmpModalOpen(true); }}
                  className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
                >
                  + Add New Employee
                </button>
                <div className="flex gap-2">
                   <select value={employeeFilter} onChange={e => setEmployeeFilter(e.target.value)} className="rounded-xl border-gray-200 text-sm">
                      <option value="all">All Roles</option>
                      <option value="salary">Salary</option>
                      <option value="commission">Commission</option>
                   </select>
                   <div className="relative">
                      <input type="text" placeholder="Search..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 pr-4 py-2 border-gray-200 rounded-xl text-sm" />
                      <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                   </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50 text-gray-500 text-[10px] uppercase font-bold tracking-widest">
                       <tr>
                         <th className="px-6 py-4">Name</th>
                         <th className="px-6 py-4">Contact</th>
                         <th className="px-6 py-4">Role</th>
                         <th className="px-6 py-4">Base Rate</th>
                         <th className="px-6 py-4">Balance</th>
                         <th className="px-6 py-4 text-right">Actions</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {loading ? (
                        <tr><td colSpan="6" className="p-6"><Skeleton count={5} height={40} className="mb-2"/></td></tr>
                      ) : currentEmployees.length === 0 ? (
                        <tr><td colSpan="6" className="py-12 text-center text-gray-400">No employees found.</td></tr>
                      ) : currentEmployees.map(emp => (
                        <tr key={emp.id} className="hover:bg-gray-50/50">
                          <td className="px-6 py-4 text-sm font-bold">{emp.name}</td>
                          <td className="px-6 py-4 text-xs text-gray-500 lowercase">{emp.email}</td>
                          <td className="px-6 py-4"><span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${emp.paymentType === 'salary' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{emp.paymentType}</span></td>
                          <td className="px-6 py-4 text-sm font-medium">{emp.paymentType === 'salary' ? `Rs. ${emp.amount.toLocaleString()}` : `${emp.amount}%`}</td>
                          <td className="px-6 py-4 text-sm font-black text-indigo-600">Rs. {(emp.totalCommission || 0).toLocaleString()}</td>
                          <td className="px-6 py-4 text-right space-x-2">
                             <button onClick={() => { setEditingEmpId(emp.id); setEmpForm({ ...emp, username: '' }); setIsEmpModalOpen(true); }} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"><Pencil size={14}/></button>
                             <button onClick={() => window.confirm('Delete?') && deleteEmployee(emp.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={14}/></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination currentPage={empCurrentPage} totalPages={empTotalPages} onPageChange={setEmpCurrentPage} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'products' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => { setEditingProdId(null); setProdForm({ name: '', price: '', stock: '' }); setIsProdModalOpen(true); }}
                  className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
                >
                  + Add New Product
                </button>
                <div className="relative">
                  <input type="text" placeholder="Search products..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-9 pr-4 py-2 border-gray-200 rounded-xl text-sm" />
                  <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-gray-50 text-gray-500 text-[10px] uppercase font-bold tracking-widest">
                      <tr>
                        <th className="px-6 py-4">Product Name</th>
                        <th className="px-6 py-4 text-right">Price</th>
                        <th className="px-6 py-4 text-center">Stock</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {loading ? (
                        <tr><td colSpan="4" className="p-6"><Skeleton count={5} height={40} className="mb-2"/></td></tr>
                      ) : currentProducts.length === 0 ? (
                        <tr><td colSpan="4" className="py-12 text-center text-gray-400">No products found.</td></tr>
                      ) : currentProducts.map(prod => (
                        <tr key={prod.id} className="hover:bg-gray-50/50">
                          <td className="px-6 py-4 text-sm font-bold">{prod.name}</td>
                          <td className="px-6 py-4 text-right text-sm font-medium">Rs. {prod.price.toLocaleString()}</td>
                          <td className="px-6 py-4 text-center"><span className={`px-3 py-1 rounded-full text-xs font-bold ${prod.stock < 10 ? 'bg-red-50 text-red-600' : 'bg-gray-100 text-gray-600'}`}>{prod.stock}</span></td>
                          <td className="px-6 py-4 text-right space-x-2">
                             <button onClick={() => { setEditingProdId(prod.id); setProdForm(prod); setIsProdModalOpen(true); }} className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"><Pencil size={14}/></button>
                             <button onClick={() => window.confirm('Delete?') && deleteProduct(prod.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={14}/></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination currentPage={prodCurrentPage} totalPages={prodTotalPages} onPageChange={setProdCurrentPage} />
                </div>
              </div>
            </div>
          )}

          {isProdModalOpen && (
            <Modal title={editingProdId ? 'Edit Product' : 'Add Product'} onClose={() => setIsProdModalOpen(false)}>
              <form onSubmit={handleProdSubmit} className="space-y-4">
                <Input label="Product Name" value={prodForm.name} onChange={v => setProdForm({...prodForm, name: v})} required />
                <div className="grid grid-cols-2 gap-4">
                   <Input label="Price (Rs.)" type="number" value={prodForm.price} onChange={v => setProdForm({...prodForm, price: v})} required />
                   <Input label="Stock Quantity" type="number" value={prodForm.stock} onChange={v => setProdForm({...prodForm, stock: v})} required />
                </div>
                <div className="flex justify-end pt-4"><button className="bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-bold">Save Product</button></div>
              </form>
            </Modal>
          )}

          {/* SHARED MODAL COMPONENT */}
          {isEmpModalOpen && (
            <Modal title={editingEmpId ? 'Edit Staff' : 'Add Staff'} onClose={() => setIsEmpModalOpen(false)}>
              <form onSubmit={handleEmpSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Staff Name" value={empForm.name} onChange={v => setEmpForm({...empForm, name: v})} placeholder="Enter full name" required />
                <Input label="Username" value={empForm.username} onChange={v => setEmpForm({...empForm, username: v})} placeholder="Enter unique username" required />
                <Input label="Email Address" type="email" value={empForm.email} onChange={v => setEmpForm({...empForm, email: v})} placeholder="employee@example.com" required />
                <Select label="Payment Type" value={empForm.paymentType} onChange={v => setEmpForm({...empForm, paymentType: v})} options={[{v:'salary',l:'Monthly Salary'},{v:'commission',l:'Commission %'}]} />
                <Input label={empForm.paymentType === 'salary' ? 'Salary (Rs.)' : 'Rate (%)'} type="number" value={empForm.amount} onChange={v => setEmpForm({...empForm, amount: v})} required />
                <div className="md:col-span-2 flex justify-end pt-4 space-y-2 flex-col">
                   <p className="text-[10px] text-gray-400 text-right italic font-medium">Auto-Password Formula: (Firstname)123</p>
                   <button className="bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-bold w-full md:w-auto shadow-lg hover:bg-indigo-700 transition-all">Save Staff Member</button>
                </div>
              </form>
            </Modal>
          )}

          {activeTab === 'withdrawals' && (
             <div className="space-y-6 animate-fadeIn">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                   <StatCard mini label="Today Disbursed" value={todayWithdrawal} color="blue" />
                   <StatCard mini label="Month Total" value={monthWithdrawal} color="indigo" />
                   <StatCard mini label="Total Paid" value={totalApprovedWithdrawal} color="emerald" />
                </div>
                <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
                   <table className="w-full text-left">
                      <thead className="bg-gray-50 text-[10px] font-black uppercase text-gray-400">
                         <tr><th className="p-6">Employee</th><th className="p-6 text-right">Amount</th><th className="p-6">Status</th><th className="p-6 text-right">Action</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                         {loading ? <tr><td colSpan="4" className="p-6"><Skeleton count={3} height={40}/></td></tr> : 
                          withdrawalRequests.length === 0 ? <tr><td colSpan="4" className="p-12 text-center text-gray-400 italic">No activity for now.</td></tr> :
                          withdrawalRequests.map(req => (
                             <tr key={req.id}>
                                <td className="p-6 font-bold">{employees.find(e => e.id === req.employeeId)?.name || 'Unknown'}</td>
                                <td className="p-6 text-right font-black text-green-600">Rs. {req.amount.toLocaleString()}</td>
                                <td className="p-6"><span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${req.status === 'approved' ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>{req.status}</span></td>
                                <td className="p-6 text-right">
                                   {req.status === 'pending' && (
                                      <div className="flex justify-end gap-2 text-xs font-bold">
                                         <button onClick={() => approveWithdrawal(req.id)} className="text-green-600 hover:underline">Approve</button>
                                         <button onClick={() => declineWithdrawal(req.id)} className="text-red-600 hover:underline">Decline</button>
                                      </div>
                                   )}
                                </td>
                             </tr>
                          ))}
                      </tbody>
                   </table>
                </div>
             </div>
          )}

          {activeTab === 'settings' && <SettingsPage />}
        </div>
      </div>
    </div>
  );
}

// --- Internal Helper Components ---
const StatCard = ({ label, value, color, icon, mini }) => (
  <div className={`bg-white dark:bg-slate-900 rounded-2xl ${mini ? 'p-4' : 'p-6'} shadow-sm border border-slate-100 dark:border-slate-800/50 flex items-center justify-between transition-all duration-300 hover:shadow-md hover:-translate-y-0.5`}>
    <div>
      <p className="text-slate-400 text-[10px] uppercase font-black tracking-widest">{label}</p>
      <h3 className={`${mini ? 'text-lg' : 'text-2xl'} font-black text-slate-800 dark:text-white mt-1 uppercase tracking-tighter`}>Rs. {(value || 0).toLocaleString()}</h3>
    </div>
    {icon && (
      <div className={`w-12 h-12 flex items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-inner`}>
        {icon}
      </div>
    )}
  </div>
);

const ChartContainer = ({ title, children }) => (
  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800/50 shadow-sm">
    <h3 className="font-black text-slate-800 dark:text-slate-100 mb-6 uppercase tracking-widest text-[10px] flex items-center gap-2">
       <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span> {title}
    </h3>
    <div className="h-64">{children}</div>
  </div>
);

const Modal = ({ title, children, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fadeIn transition-all">
    <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl w-full max-w-xl overflow-hidden border border-white/20 dark:border-slate-800 ring-1 ring-black/5">
      <div className="px-10 py-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30">
        <div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">{title}</h3>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Workspace Resource Management</p>
        </div>
        <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-200/50 dark:bg-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-red-500 hover:text-white transition-all duration-300 transform hover:rotate-90">✕</button>
      </div>
      <div className="p-10">{children}</div>
    </div>
  </div>
);

const Input = ({ label, value, onChange, ...props }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <input 
      {...props} 
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border-transparent border-2 focus:border-indigo-500/50 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-indigo-500/10 text-sm font-bold text-slate-700 dark:text-slate-200 transition-all placeholder-slate-400/50" 
    />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div className="space-y-2">
    <label className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <select 
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border-transparent border-2 focus:border-indigo-500/50 focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-indigo-500/10 text-sm font-bold text-slate-700 dark:text-slate-200 transition-all"
    >
      {options.map(o => <option key={o.v} value={o.v} className="bg-white dark:bg-slate-800">{o.l}</option>)}
    </select>
  </div>
);

const Pagination = ({ currentPage, totalPages, onPageChange }) => (
  totalPages > 1 && (
    <div className="p-6 border-t border-slate-100 dark:border-slate-800/50 flex items-center justify-between bg-slate-50/30 dark:bg-slate-800/10">
      <button 
        disabled={currentPage === 1} 
        onClick={() => onPageChange(c => c - 1)} 
        className="px-4 py-2 text-[10px] font-black text-indigo-600 dark:text-indigo-400 disabled:opacity-30 border-2 border-indigo-500/20 rounded-xl hover:bg-indigo-500 hover:text-white transition-all uppercase tracking-widest"
      >
        Previous
      </button>
      <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 tracking-[0.2em] uppercase">Page {currentPage} / {totalPages}</span>
      <button 
        disabled={currentPage === totalPages} 
        onClick={() => onPageChange(c => c + 1)} 
        className="px-4 py-2 text-[10px] font-black text-indigo-600 dark:text-indigo-400 disabled:opacity-30 border-2 border-indigo-500/20 rounded-xl hover:bg-indigo-500 hover:text-white transition-all uppercase tracking-widest"
      >
        Next
      </button>
    </div>
  )
);

export default AdminPanel;