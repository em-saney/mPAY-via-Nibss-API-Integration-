const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const { errorResponse } = require('../utils/helpers');

const authenticate = async (req, res, next) => {
  try {
    //  Checking if Authorization header exists
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Access denied. Please provide a Bearer token.', 401);
    }

    //  Extracting and verifying the token
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetching customer from DB - exclude sensitive fields
    const customer = await Customer.findById(decoded.customerId).select(
      '-password -pin -kycId -__v'
    );

    if (!customer) {
      return errorResponse(res, 'Customer account not found.', 401);
    }

    //attaching customer to request object
    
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