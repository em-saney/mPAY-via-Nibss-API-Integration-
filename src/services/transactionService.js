const Transaction = require('../models/Transaction');
const nibss = require('./nibssService');

/**
 * TRANSACTION HISTORY
 * Returns paginated list of transactions for ONE customer only.
 * Data isolation: ALWAYS filter by customerId = req.customer._id
 */
const getHistory = async (customerId, { page = 1, limit = 20, type } = {}) => {
  // Build filter - customerId is ALWAYS required
  const filter = { customerId };

  // Optional filter by type
  if (type && ['credit', 'debit'].includes(type)) {
    filter.type = type;
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Transaction.countDocuments(filter);

  const transactions = await Transaction.find(filter)
    .sort({ createdAt: -1 }) // newest first
    .skip(skip)
    .limit(parseInt(limit))
    .select('-customerId -__v'); // don't expose customerId in response

  return {
    transactions,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      totalPages: Math.ceil(total / parseInt(limit)),
    },
  };
};

/**
 * SINGLE TRANSACTION STATUS
 * Returns one transaction - ONLY if it belongs to this customer.
 * Data isolation: filter by BOTH _id AND customerId.
 * A customer cannot access another customer's transaction even if they know the ID.
 */
const getTransactionById = async (customerId, txId) => {
  // Both conditions must match - this enforces data isolation
  const transaction = await Transaction.findOne({
    _id: txId,
    customerId,
  }).select('-customerId -__v');

  if (!transaction) {
    throw new Error('Transaction not found or does not belong to you.');
  }

  // If we have a NIBSS transaction ID, fetch live status from NIBSS
  if (transaction.nibssTransactionId) {
    try {
      const nibssStatus = await nibss.getTransactionStatus(transaction.nibssTransactionId);
      const statusData = nibssStatus?.data || nibssStatus;

      return {
        ...transaction.toObject(),
        nibssStatus: statusData,
      };
    } catch (err) {
      // If NIBSS status check fails, just return our local record
      return transaction;
    }
  }

  return transaction;
};

module.exports = { getHistory, getTransactionById };