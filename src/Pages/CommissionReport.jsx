import React, { useState } from 'react';
import { useEmployees } from '../context/EmployeeContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts';
import { Users, Sun, Calendar, Coins, Trophy, PieChart as PieChartIcon } from 'lucide-react';

// Icons components for cleaner usage
const DownloadIcon = () => (
    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
);

const PrintIcon = () => (
    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
    </svg>
);

const FilterIcon = () => (
    <svg className="w-4 h-4 mr-2 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
    </svg>
);

const CalendarIcon = () => (
    <svg className="w-4 h-4 mr-2 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);

function CommissionReport({ isEmbedded = false }) {
    const { employees, sales } = useEmployees();
    const [filterType, setFilterType] = useState('all'); // all, salary, commission
    const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

    // Filter employees based on payment type
    const filteredEmployees = filterType === 'all'
        ? employees
        : employees.filter(e => e.paymentType === filterType);

    // Calculate monthly commission for an employee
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

    // --- CHART DATA ---
    const topEarnersData = filteredEmployees
        .filter(e => e.paymentType === 'commission')
        .map(e => ({
            name: (e.name || 'Staff').split(' ')[0],
            total: e.totalCommission || 0
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5);

    const distributionData = [
        { name: 'Salary', value: employees.filter(e => e.paymentType === 'salary').length },
        { name: 'Commission', value: employees.filter(e => e.paymentType === 'commission').length },
    ];
    const COLORS = ['#3B82F6', '#10B981'];

    // Download as CSV
    const downloadCSV = () => {
        let csv = 'ID,Name,Email,Type,Daily Commission,Monthly Commission\n';

        filteredEmployees.forEach(emp => {
            const daily = emp.dailyCommission || 0;
            const monthly = calculateMonthlyCommission(emp);
            const type = emp.paymentType === 'salary' ? 'Salary' : 'Commission';
            csv += `${emp.id},"${emp.name}","${emp.email}","${type}",${daily},${monthly}\n`;
        });

        const element = document.createElement('a');
        element.setAttribute('href', `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`);
        element.setAttribute('download', `commission-report-${selectedMonth}.csv`);
        element.style.display = 'none';
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    // Download as JSON
    const downloadJSON = () => {
        const data = filteredEmployees.map(emp => ({
            id: emp.id,
            name: emp.name,
            email: emp.email,
            type: emp.paymentType,
            dailyCommission: emp.dailyCommission || 0,
            monthlyCommission: calculateMonthlyCommission(emp),
            totalCommission: emp.totalCommission || 0,
        }));

        const element = document.createElement('a');
        element.setAttribute('href', `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`);
        element.setAttribute('download', `commission-report-${selectedMonth}.json`);
        element.style.display = 'none';
        document.body.appendChild(element);
        element.click();
        document.body.removeChild(element);
    };

    // Print report
    const printReport = () => {
        window.print();
    };

    // Calculate stats
    const totalDaily = filteredEmployees.reduce((sum, emp) => sum + (emp.dailyCommission || 0), 0);
    const totalMonthly = filteredEmployees.reduce((sum, emp) => sum + calculateMonthlyCommission(emp), 0);
    const totalAllTime = filteredEmployees.reduce((sum, emp) => sum + (emp.totalCommission || 0), 0);

    return (
        <div className={isEmbedded ? "w-full font-sans print:m-0 print:p-0" : "min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8 font-sans print:bg-white print:p-0 print:min-h-0"}>
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Commission Report</h1>
                        <p className="mt-1 text-sm text-slate-500 print:hidden">Track and manage employee commissions and earnings.</p>
                    </div>
                    <div className="flex items-center space-x-3 print:hidden">
                        <button
                            onClick={printReport}
                            className="inline-flex items-center px-4 py-2 border border-slate-300 shadow-sm text-sm font-medium rounded-lg text-slate-700 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
                        >
                            <PrintIcon />
                            Print Report
                        </button>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <SummaryCard
                        title="Total Employees"
                        value={filteredEmployees.length}
                        icon={<Users size={24} />}
                        colorClass="bg-gradient-to-br from-blue-500 to-blue-600"
                        subtext="Active count"
                    />
                    <SummaryCard
                        title="Total Daily Comm."
                        value={`Rs. ${totalDaily.toLocaleString()}`}
                        icon={<Sun size={24} />}
                        colorClass="bg-gradient-to-br from-amber-400 to-orange-500"
                        subtext="Today's earnings"
                    />
                    <SummaryCard
                        title="Total Monthly Comm."
                        value={`Rs. ${totalMonthly.toLocaleString()}`}
                        icon={<Calendar size={24} />}
                        colorClass="bg-gradient-to-br from-emerald-400 to-green-600"
                        subtext={`For ${selectedMonth}`}
                    />
                    <SummaryCard
                        title="All-Time Commission"
                        value={`Rs. ${totalAllTime.toLocaleString()}`}
                        icon={<Coins size={24} />}
                        colorClass="bg-gradient-to-br from-indigo-500 to-purple-600"
                        subtext="Lifetime earnings"
                    />
                </div>

                {/* --- ANALYTICS CHARTS SECTION --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 print:hidden">
                    {/* Top Earners Chart */}
                    <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><Trophy size={20} className="text-yellow-500" /> Top Commission Earners</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={topEarnersData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B' }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B' }} tickFormatter={(value) => `Rs.${value / 1000}k`} />
                                    <Tooltip
                                        cursor={{ fill: '#F1F5F9' }}
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                                        {topEarnersData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316'][index % 5]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Distribution Chart */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2"><PieChartIcon size={20} className="text-indigo-500" /> Workforce Split</h3>
                        <div className="flex-1 min-h-[200px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={distributionData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        fill="#8884d8"
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {distributionData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                    <Legend verticalAlign="bottom" height={36} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="text-center text-sm text-slate-500 mt-2">
                            Ratio of Salary vs. Commission based employees
                        </div>
                    </div>
                </div>

                {/* Controls & Filters */}
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row md:items-end justify-between gap-6 print:hidden">
                    <div className="flex flex-col md:flex-row gap-6 w-full md:w-auto">
                        <div className="w-full md:w-48">
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center">
                                <FilterIcon />
                                Employee Type
                            </label>
                            <div className="relative">
                                <select
                                    value={filterType}
                                    onChange={e => setFilterType(e.target.value)}
                                    className="block w-full pl-3 pr-10 py-2.5 text-slate-700 bg-white border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg shadow-sm transition-shadow appearance-none"
                                >
                                    <option value="all">All Employees</option>
                                    <option value="salary">Salary Only</option>
                                    <option value="commission">Commission Only</option>
                                </select>
                                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
                                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                                </div>
                            </div>
                        </div>

                        <div className="w-full md:w-48">
                            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center">
                                <CalendarIcon />
                                Select Month
                            </label>
                            <input
                                type="month"
                                value={selectedMonth}
                                onChange={e => setSelectedMonth(e.target.value)}
                                className="block w-full px-3 py-2.5 text-slate-700 bg-white border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-lg shadow-sm transition-shadow"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 w-full md:w-auto">
                        <button
                            onClick={downloadCSV}
                            className="flex-1 md:flex-none justify-center inline-flex items-center px-4 py-2.5 border border-transparent text-sm font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-sm transition-all hover:-translate-y-0.5"
                        >
                            <DownloadIcon />
                            CSV
                        </button>
                        <button
                            onClick={downloadJSON}
                            className="flex-1 md:flex-none justify-center inline-flex items-center px-4 py-2.5 border border-transparent text-sm font-medium rounded-lg text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 shadow-sm transition-all hover:-translate-y-0.5"
                        >
                            <DownloadIcon />
                            JSON
                        </button>
                    </div>
                </div>

                {/* Main Table */}
                <div className="bg-white shadow-lg rounded-xl overflow-hidden border border-slate-200">
                    <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <h3 className="text-lg font-semibold text-slate-800">Detailed Report</h3>
                            <div className="flex bg-slate-200 rounded-lg p-1 print:hidden">
                                {['all', 'salary', 'commission'].map(type => (
                                    <button
                                        key={type}
                                        onClick={() => setFilterType(type)}
                                        className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${filterType === type
                                            ? 'bg-white text-indigo-600 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-700'
                                            }`}
                                    >
                                        {type === 'all' ? 'All' : type.charAt(0).toUpperCase() + type.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <span className="text-xs font-medium px-2.5 py-1 bg-white border border-slate-200 text-slate-600 rounded-full">
                            {filteredEmployees.length} Record{filteredEmployees.length !== 1 ? 's' : ''} Found
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        {filteredEmployees.length === 0 ? (
                            <div className="p-12 text-center">
                                <div className="inline-block p-4 rounded-full bg-slate-100 text-slate-400 mb-4">
                                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path></svg>
                                </div>
                                <h3 className="text-lg font-medium text-slate-900">No employees found</h3>
                                <p className="mt-1 text-slate-500">Try adjusting your filters to see more results.</p>
                            </div>
                        ) : (
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-50">
                                    <tr>
                                        {['ID', 'Name', 'Email', 'Type', 'Daily Comm.', 'Monthly Comm.', 'Total Comm.'].map((header) => (
                                            <th key={header} scope="col" className="px-6 py-4 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                                {header}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-slate-200">
                                    {filteredEmployees.map((emp, idx) => {
                                        const monthlyComm = calculateMonthlyCommission(emp);
                                        return (
                                            <tr key={emp.id} className="hover:bg-slate-50 transition-colors duration-150">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 font-mono">
                                                    #{emp.name.toUpperCase().split(' ')[0]}-{emp.id.slice(-4)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="text-sm font-medium text-slate-900">{emp.name}</div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{emp.email}</td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${emp.paymentType === 'salary'
                                                        ? 'bg-blue-100 text-blue-800'
                                                        : 'bg-emerald-100 text-emerald-800'
                                                        }`}>
                                                        {emp.paymentType === 'salary' ? 'Salary' : 'Commission'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                                                    Rs. {(emp.dailyCommission || 0).toLocaleString()}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                    <span className={`${monthlyComm > 0 ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
                                                        Rs. {monthlyComm.toLocaleString()}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-indigo-600">
                                                    Rs. {(emp.totalCommission || 0).toLocaleString()}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Sub-component for clean summary cards
const SummaryCard = ({ title, value, icon, colorClass, subtext }) => (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 flex items-start space-x-4 hover:shadow-md transition-shadow">
        <div className={`p-3 rounded-lg ${colorClass} text-white shadow-md flex items-center justify-center`}>
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-0.5">{value}</h3>
            {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
        </div>
    </div>
);

export default CommissionReport;
