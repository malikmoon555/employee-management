const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_key_change_this_in_production';

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

// --- Database Connection ---
const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/employee-system';
mongoose.connect(mongoURI)
    .then(() => console.log('✅ MongoDB Connected'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));

// --- Mongoose Schemas & Models ---

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'employee'], default: 'employee' },
    name: String,
    email: { type: String, unique: true, sparse: true },
    avatar: { type: String, default: '' },
    companyName: { type: String, default: 'My Company' },
    resetPasswordToken: String,
    resetPasswordExpires: Date
});
const User = mongoose.model('User', UserSchema);

const EmployeeSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Linked User
    name: String,
    email: String,
    paymentType: { type: String, enum: ['salary', 'commission'] },
    amount: Number, // Salary amount or Commission percentage
    totalCommission: { type: Number, default: 0 },
    dailyCommission: { type: Number, default: 0 },
    status: { type: String, enum: ['pending', 'active', 'rejected'], default: 'pending' } // New Status Field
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

// --- API Routes ---

// 0. Auth Routes
app.post('/api/auth/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found' });

        const resetToken = crypto.randomBytes(20).toString('hex');
        user.resetPasswordToken = resetToken;
        user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
        await user.save();

        res.json({ message: 'Reset email generated', resetToken });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/reset-password/:token', async (req, res) => {
    try {
        const user = await User.findOne({
            resetPasswordToken: req.params.token,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) return res.status(400).json({ message: 'Password reset token is invalid or has expired' });

        user.password = await bcrypt.hash(req.body.newPassword, 10);
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        res.json({ message: 'Password reset successful' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/signup', async (req, res) => {
    try {
        const { username, password, name, email, accountType, companyName } = req.body;

        // Validate required fields
        if (!username || !password || !name || !email) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Validate password length
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        // Check if username already exists
        const existingUsername = await User.findOne({ username });
        if (existingUsername) return res.status(400).json({ message: 'Username already exists' });

        // Check if email already exists
        const existingEmail = await User.findOne({ email });
        if (existingEmail) return res.status(400).json({ message: 'Email already registered' });

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        const isCompany = accountType === 'company';

        const newUser = new User({
            username,
            password: hashedPassword,
            role: isCompany ? 'admin' : 'employee',
            name,
            email,
            companyName: isCompany ? companyName : 'My Company'
        });
        const savedUser = await newUser.save();

        if (!isCompany) {
            // Automatically create Employee record for normal employees
            const newEmployee = new Employee({
                userId: savedUser._id,
                name: savedUser.name,
                email: savedUser.email,
                paymentType: 'commission', // Default
                amount: 10, // Default 10%
                totalCommission: 0,
                dailyCommission: 0,
                status: 'pending' // Requires admin approval
            });
            await newEmployee.save();
        }

        res.status(201).json({ 
            message: isCompany ? 'Company registered successfully. You can now login.' : 'User created successfully. Awaiting admin approval.', 
            userId: savedUser._id 
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Find user by either email or username
        const user = await User.findOne({ 
            $or: [{ email: username }, { username: username }]
        });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        // Find associated Employee ID if exists
        const employee = await Employee.findOne({ userId: user._id });

        // Check Approval Status ONLY for employees
        if (employee && employee.status === 'pending') {
            return res.status(403).json({ message: 'Account pending approval. Please contact admin.' });
        }
        if (employee && employee.status === 'rejected') {
            return res.status(403).json({ message: 'Account rejected. Contact support.' });
        }

        // Generate Token
        // Including employeeId in token payload for convenience if needed later
        const tokenPayload = {
            id: user._id,
            role: user.role,
            employeeId: employee ? employee._id : null
        };
        const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '1d' });

        // Fetch Company Name
        // In a multi-tenant system, we use the user's companyName.
        const companyName = user.companyName || 'StaffPro Workspace';

        res.json({
            token,
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
                name: user.name,
                email: user.email,
                avatar: user.avatar,
                companyName: companyName,
                createdAt: user._id.getTimestamp(),
                employeeId: employee ? employee._id : null
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Profile Picture / Company
app.put('/api/auth/profile', async (req, res) => {
    try {
        const { userId, avatar, companyName } = req.body;
        
        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        if (avatar !== undefined) user.avatar = avatar;
        if (companyName !== undefined) user.companyName = companyName;

        await user.save();

        res.json({
            message: 'Profile updated successfully',
            user: {
                id: user._id,
                username: user.username,
                role: user.role,
                name: user.name,
                email: user.email,
                avatar: user.avatar,
                companyName: user.companyName,
                createdAt: user._id.getTimestamp()
            }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update Password
app.put('/api/auth/password', async (req, res) => {
    try {
        const { userId, currentPassword, newPassword } = req.body;
        
        if (!userId || !currentPassword || !newPassword) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect' });

        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'New password must be at least 6 characters' });
        }

        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();

        res.json({ message: 'Password updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// 1. Employees
app.get('/api/employees', async (req, res) => {
    try {
        const { userId } = req.query;
        let query = {};
        if (userId) {
            query.userId = userId;
        }

        const employees = await Employee.find(query);
        // Transform _id to id for frontend compatibility if needed, though usually valid to use _id
        const transformed = employees.map(e => ({ ...e.toObject(), id: e._id }));
        res.json(transformed);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/employees', async (req, res) => {
    try {
        const { name, email, paymentType, amount, username: providedUsername } = req.body;

        // 1. Create a User account for this employee
        const existingEmail = await User.findOne({ email });
        if (existingEmail) return res.status(400).json({ message: 'User with this email already exists' });
        
        const existingUsername = await User.findOne({ username: providedUsername });
        if (existingUsername) return res.status(400).json({ message: 'This username is already taken' });

        // Password Formula: (Firstname)123
        const firstName = name.trim().split(' ')[0].toLowerCase();
        const defaultPassword = `${firstName}123`;
        
        const hashedPassword = await bcrypt.hash(defaultPassword, 10);
        const username = providedUsername || `${firstName}${Math.floor(100 + Math.random() * 900)}`;

        const newUser = new User({
            username,
            password: hashedPassword,
            role: 'employee',
            name,
            email,
            companyName: 'My Company'
        });
        const savedUser = await newUser.save();

        // 2. Create the Employee record linked to the user
        const newEmployee = new Employee({
            userId: savedUser._id,
            name,
            email,
            paymentType,
            amount,
            totalCommission: 0,
            dailyCommission: 0,
            status: 'active' // Manually added by admin, so active by default
        });
        const savedEmployee = await newEmployee.save();
        
        res.status(201).json({ 
            ...savedEmployee.toObject(), 
            id: savedEmployee._id,
            generatedUsername: username,
            tempPassword: defaultPassword 
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.put('/api/employees/:id', async (req, res) => {
    try {
        const updated = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated) return res.status(404).json({ message: 'Employee not found' });
        res.json({ ...updated.toObject(), id: updated._id });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/employees/:id', async (req, res) => {
    try {
        await Employee.findByIdAndDelete(req.params.id);
        res.json({ message: 'Employee deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 2. Products
app.get('/api/products', async (req, res) => {
    try {
        const products = await Product.find();
        const transformed = products.map(p => ({ ...p.toObject(), id: p._id }));
        res.json(transformed);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/products', async (req, res) => {
    try {
        const newProduct = new Product(req.body);
        const saved = await newProduct.save();
        res.status(201).json({ ...saved.toObject(), id: saved._id });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.put('/api/products/:id', async (req, res) => {
    try {
        const updated = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updated) return res.status(404).json({ message: 'Product not found' });
        res.json({ ...updated.toObject(), id: updated._id });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/api/products/:id', async (req, res) => {
    try {
        await Product.findByIdAndDelete(req.params.id);
        res.json({ message: 'Product deleted' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 3. Sales & Logic
app.get('/api/sales', async (req, res) => {
    try {
        const { employeeId } = req.query;
        let query = {};
        if (employeeId) {
            query.employeeId = employeeId;
        }

        const sales = await Sale.find(query);
        // For frontend compatibility, we might want to map _id to id
        const transformed = sales.map(s => ({ ...s.toObject(), id: s._id }));
        res.json(transformed);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/sales', async (req, res) => {
    try {
        const { employeeId, productId, quantity } = req.body;

        const product = await Product.findById(productId);
        const employee = await Employee.findById(employeeId);

        if (!product || !employee) {
            return res.status(404).json({ message: 'Product or Employee not found' });
        }

        if (product.stock < quantity) {
            return res.status(400).json({ message: 'Insufficient stock' });
        }

        // Deduct Stock
        product.stock -= quantity;
        await product.save();

        // Record Sale
        const saleAmount = product.price * quantity;
        const newSale = new Sale({
            employeeId,
            productId,
            quantity,
            amount: saleAmount,
            date: new Date()
        });
        const savedSale = await newSale.save();

        // Update Commission
        if (employee.paymentType === 'commission') {
            const commission = (saleAmount * employee.amount) / 100;
            employee.dailyCommission += commission;
            employee.totalCommission += commission;
            await employee.save();
        }

        res.status(201).json({ ...savedSale.toObject(), id: savedSale._id });
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: err.message });
    }
});

// 4. Withdrawals
app.get('/api/withdrawals', async (req, res) => {
    try {
        const { employeeId } = req.query;
        let query = {};
        if (employeeId) {
            query.employeeId = employeeId;
        }

        const withdrawals = await Withdrawal.find(query).sort({ requestedAt: -1 });
        const transformed = withdrawals.map(w => ({ ...w.toObject(), id: w._id }));
        res.json(transformed);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/withdrawals', async (req, res) => {
    try {
        const { employeeId, amount } = req.body;
        const numAmount = Number(amount);

        const employee = await Employee.findById(employeeId);
        if (!employee) return res.status(404).json({ message: 'Employee not found' });

        if (numAmount > employee.totalCommission) {
            return res.status(400).json({ message: 'Insufficient commission' });
        }

        const newRequest = new Withdrawal({
            employeeId,
            amount: numAmount,
            status: 'pending',
            requestedAt: new Date()
        });
        const saved = await newRequest.save();
        res.status(201).json({ ...saved.toObject(), id: saved._id });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.put('/api/withdrawals/:id', async (req, res) => {
    try {
        const { status, processedBy, reason } = req.body;
        const request = await Withdrawal.findById(req.params.id);

        if (!request) return res.status(404).json({ message: 'Request not found' });

        if (status === 'approved' && request.status === 'pending') {
            const employee = await Employee.findById(request.employeeId);
            if (employee) {
                if (employee.totalCommission < request.amount) {
                    return res.status(400).json({ message: "Insufficient funds now" });
                }
                employee.totalCommission -= request.amount;
                await employee.save();
            }
        }

        request.status = status;
        request.processedBy = processedBy;
        request.reason = reason;
        request.processedAt = new Date();

        const updated = await request.save();
        res.json({ ...updated.toObject(), id: updated._id });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = app;
