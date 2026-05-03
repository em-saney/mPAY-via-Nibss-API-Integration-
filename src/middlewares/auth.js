const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const { errorResponse } = require('../utils/helpers');

const authenticate = async (req, res, next) => {
  try {
    // 1. Check Authorization header exists
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Access denied. Please provide a Bearer token.', 401);
    }

    // 2. Extract and verify the token
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Fetch customer from DB - exclude sensitive fields
    const customer = await Customer.findById(decoded.customerId).select(
      '-password -pin -kycId -__v'
    );

    if (!customer) {
      return errorResponse(res, 'Customer account not found.', 401);
    }

    // 4. Attach customer to request object
    // Every protected route handler uses req.customer for data isolation
    req.customer = customer;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return errorResponse(res, 'Session expired. Please login again.', 401);
    }
    return errorResponse(res, 'Invalid token. Please login again.', 401);
  }
};

module.exports = { authenticate };