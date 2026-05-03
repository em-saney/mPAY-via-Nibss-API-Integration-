const express = require('express');
const { body } = require('express-validator');
const transactionController = require('../controllers/transactionController');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

// All transaction routes require a valid JWT token
router.use(authenticate);

/**
 * POST /api/transactions/transfer
 * Initiates a transfer. PIN required.
 * Works for both intra-bank and inter-bank.
 */
router.post(
  '/transfer',
  [
    body('toAccount').trim().notEmpty().withMessage('Recipient account number is required.'),
    body('amount')
      .isFloat({ min: 1 })
      .withMessage('Amount must be a number greater than 0.'),
    body('pin')
      .matches(/^\d{4}$/)
      .withMessage('PIN must be exactly 4 digits.'),
    body('description').optional().isString(),
  ],
  transactionController.transfer
);

/**
 * GET /api/transactions/history
 * Returns paginated transaction history for the logged-in customer only.
 * Query params: ?page=1&limit=20&type=credit|debit
 *
 * IMPORTANT: This route must come BEFORE /:txId
 * because Express would otherwise match "history" as a txId
 */
router.get('/history', transactionController.getHistory);

/**
 * GET /api/transactions/:txId
 * Returns a single transaction - only if it belongs to the logged-in customer.
 */
router.get('/:txId', transactionController.getTransactionById);

module.exports = router;