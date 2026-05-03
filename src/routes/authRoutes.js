const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');

const router = express.Router();

/**
 * POST /api/auth/register
 * Public - no token needed
 * Triggers: insertBvn/Nin → validateBvn/Nin → account/create internally
 */
router.post(
  '/register',
  [
    body('firstName').trim().notEmpty().withMessage('First name is required.'),
    body('lastName').trim().notEmpty().withMessage('Last name is required.'),
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required.'),
    body('phone').trim().notEmpty().withMessage('Phone number is required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
    body('pin')
      .matches(/^\d{4}$/)
      .withMessage('PIN must be exactly 4 digits (numbers only).'),
    body('dob')
      .matches(/^\d{4}-\d{2}-\d{2}$/)
      .withMessage('Date of birth must be in YYYY-MM-DD format.'),
    body('kycType')
      .isIn(['bvn', 'nin'])
      .withMessage('kycType must be either "bvn" or "nin".'),
    body('kycId')
      .trim()
      .isLength({ min: 11, max: 11 })
      .withMessage('kycId (BVN or NIN) must be exactly 11 digits.'),
  ],
  authController.register
);

/**
 * POST /api/auth/login
 * Public - no token needed
 */
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('A valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  authController.login
);

/**
 * GET /api/auth/me
 * Protected - requires Bearer token
 */
router.get('/me', authenticate, authController.getMe);

module.exports = router;