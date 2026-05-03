const accountService = require('../services/accountService');
const { successResponse, errorResponse } = require('../utils/helpers');

// GET /api/account/info
const getAccountInfo = async (req, res) => {
  try {
    const data = await accountService.getAccountInfo(req.customer._id);
    return successResponse(res, data);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// GET /api/account/balance
const getBalance = async (req, res) => {
  try {
    const data = await accountService.getLiveBalance(req.customer._id);
    return successResponse(res, data);
  } catch (err) {
    return errorResponse(res, err.message, 500);
  }
};

// GET /api/account/name-enquiry/:accountNumber
const nameEnquiry = async (req, res) => {
  try {
    const { accountNumber } = req.params;
    const data = await accountService.nameEnquiry(accountNumber);
    return successResponse(res, data);
  } catch (err) {
    return errorResponse(res, err.message, 400);
  }
};

module.exports = { getAccountInfo, getBalance, nameEnquiry };