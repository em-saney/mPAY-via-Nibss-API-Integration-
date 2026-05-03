const { validationResult } = require('express-validator');
const transferService = require('../services/transferService');
const transactionService = require('../services/transactionService');
const { successResponse, errorResponse } = require('../utils/helpers');

// POST /api/transactions/transfer
const transfer = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 'Validation failed.', 422, errors.array());
  }

  try {
    const result = await transferService.transfer(req.customer._id, req.body);
    return successResponse(res, result, 'Transfer successful.');
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

// GET /api/transactions/history
const getHistory = async (req, res) => {
  try {
    const { page, limit, type } = req.query;
    const result = await transactionService.getHistory(req.customer._id, { page, limit, type });
    return successResponse(res, result);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// GET /api/transactions/:txId
const getTransactionById = async (req, res) => {
  try {
    const transaction = await transactionService.getTransactionById(
      req.customer._id,
      req.params.txId
    );
    return successResponse(res, transaction);
  } catch (err) {
    return errorResponse(res, err.message, 404);
  }
};

module.exports = { transfer, getHistory, getTransactionById };