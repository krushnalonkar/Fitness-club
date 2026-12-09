
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Admin = require('../models/Admin');

// Authentication middleware
const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        // Check whether token exists
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Not authorized. No token provided.'
            });
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                message: 'Not authorized. Invalid token.'
            });
        }

        // JWT secret must come from environment variables
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET is missing from environment variables');

            return res.status(500).json({
                message: 'Server authentication configuration error.'
            });
        }

        // Verify JWT
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Find account in User collection first
        let account = await User.findById(decoded.id).select('-password');

        let accountType = 'user';

        // If not found, check Admin collection
        if (!account) {
            account = await Admin.findById(decoded.id).select('-password');
            accountType = 'admin';
        }

        if (!account) {
            return res.status(401).json({
                message: 'Account associated with this token was not found.'
            });
        }

        // Attach authenticated account to request
        req.user = account;
        req.accountType = accountType;

        next();

    } catch (error) {
        console.error('Authentication Error:', error.message);

        return res.status(401).json({
            message: 'Not authorized. Invalid or expired token.'
        });
    }
};


// Admin authorization middleware
const adminOnly = (req, res, next) => {

    if (!req.user || req.accountType !== 'admin') {
        return res.status(403).json({
            message: 'Access denied. Admin privileges required.'
        });
    }

    next();
};


module.exports = {
    protect,
    adminOnly
};
