const express = require('express');
const accountController = require('../controllers/accountController');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

// All account routes require a valid JWT token
router.use(authenticate);

/**
 * GET /api/account/info
 * Returns account number, bank details, KYC status
 */
router.get('/info', accountController.getAccountInfo);

/**
 * GET /api/account/balance
 * Fetches live balance from NIBSS, updates MongoDB cache, returns it
 */
router.get('/balance', accountController.getBalance);

/**
 * GET /api/account/name-enquiry/:accountNumber
 * Resolves account number to account holder name
 * Must be called before every transfer
 */
router.get('/name-enquiry/:accountNumber', accountController.nameEnquiry);

module.exports = router;