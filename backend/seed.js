const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Connect to MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/employee-system')
    .then(() => console.log('✅ MongoDB Connected for Seeding'))
    .catch(err => {
        console.error('❌ MongoDB Connection Error:', err);
        process.exit(1);
    });

// --- Schemas (same as server.js) ---
const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
    name: String,
    email: String,
    resetPasswordToken: String,
    resetPasswordExpires: Date
});
const User = mongoose.model('User', UserSchema);

const EmployeeSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    email: String,
    paymentType: { type: String, enum: ['salary', 'commission'] },
    amount: Number,
    totalCommission: { type: Number, default: 0 },
    dailyCommission: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'active', 'rejected'], default: 'pending' }
});
const Employee = mongoose.model('Employee', EmployeeSchema);

const ProductSchema = new mongoose.Schema({
    name: String,
    price: Number,
    stock: Number,
});
const Product = mongoose.model('Product', ProductSchema);

const SaleSchema = new mongoose.Schema({
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    quantity: Number,
    amount: Number,
    date: { type: Date, default: Date.now },
});
const Sale = mongoose.model('Sale', SaleSchema);

const WithdrawalSchema = new mongoose.Schema({
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    amount: Number,
    status: { type: String, enum: ['pending', 'approved', 'declined'], default: 'pending' },
    requestedAt: { type: Date, default: Date.now },
    processedAt: Date,
    processedBy: String,
    reason: String,
});
const Withdrawal = mongoose.model('Withdrawal', WithdrawalSchema);

async function seed() {
    try {
        // 🗑️ Remove ALL data from all collections
        const deletedUsers = await User.deleteMany({});
        const deletedEmployees = await Employee.deleteMany({});
        const deletedProducts = await Product.deleteMany({});
        const deletedSales = await Sale.deleteMany({});
        const deletedWithdrawals = await Withdrawal.deleteMany({});

        console.log('');
        console.log('🗑️  All data removed:');
        console.log(`   - Users: ${deletedUsers.deletedCount} removed`);
        console.log(`   - Employees: ${deletedEmployees.deletedCount} removed`);
        console.log(`   - Products: ${deletedProducts.deletedCount} removed`);
        console.log(`   - Sales: ${deletedSales.deletedCount} removed`);
        console.log(`   - Withdrawals: ${deletedWithdrawals.deletedCount} removed`);
        console.log('');

        // 🔐 Create Admin User
        const hashedPassword = await bcrypt.hash('admin123', 10);
        const admin = new User({
            username: 'admin',
            password: hashedPassword,
            role: 'admin',
            name: 'Administrator',
            email: 'admin@company.com'
        });
        await admin.save();

        console.log('✅ Admin account created!');
        console.log('');
        console.log('╔══════════════════════════════════════╗');
        console.log('║       ADMIN LOGIN CREDENTIALS        ║');
        console.log('╠══════════════════════════════════════╣');
        console.log('║  Username:  admin                    ║');
        console.log('║  Password:  admin123                 ║');
        console.log('╚══════════════════════════════════════╝');
        console.log('');

        process.exit(0);
    } catch (err) {
        console.error('❌ Seed Error:', err);
        process.exit(1);
    }
}

seed();
