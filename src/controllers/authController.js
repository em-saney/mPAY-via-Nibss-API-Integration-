const { validationResult } = require('express-validator');
const authService = require('../services/authService');
const { successResponse, errorResponse } = require('../utils/helpers');

// POST /api/auth/register
const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 'Validation failed.', 422, errors.array());
  }

  try {
    const { token, customer } = await authService.register(req.body);
    return successResponse(
      res,
      { token, customer },
      'Registration successful. Your account is ready.',
      201
    );
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 'Validation failed.', 422, errors.array());
  }

  try {
    const { token, customer } = await authService.login(req.body);
    return successResponse(res, { token, customer }, 'Login successful.');
  } catch (err) {
    return errorResponse(res, err.message, 401);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  // req.customer is already attached by authenticate middleware
  return successResponse(res, req.customer);
};

module.exports = { register, login, getMe };