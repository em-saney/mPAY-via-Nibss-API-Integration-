const { nibssRequest } = require('../config/nibss');

/**
 * STEP 1a — Insert BVN into NIBSS
 * Confirmed working field names from Swagger:
 * bvn, firstName, lastName, dob, phone
 */
const insertBvn = async (bvn, firstName, lastName, dob, phone) => {
  return nibssRequest('POST', '/api/insertBvn', {
    bvn,
    firstName,
    lastName,
    dob,
    phone,
  });
};

/**
 * STEP 1a (NIN variant) — Insert NIN into NIBSS
 */
const insertNin = async (nin, firstName, lastName, dob, phone) => {
  return nibssRequest('POST', '/api/insertNin', {
    nin,
    firstName,
    lastName,
    dob,
    phone,
  });
};

/**
 * STEP 1b — Validate BVN
 */
const validateBvn = async (bvn) => {
  return nibssRequest('POST', '/api/validateBvn', {
    bvn,
  });
};

/**
 * STEP 1b (NIN variant) — Validate NIN
 */
const validateNin = async (nin) => {
  return nibssRequest('POST', '/api/validateNin', {
    nin,
  });
};

/**
 * STEP 1c — Create NUBAN account on NIBSS
 * Confirmed working fields from Swagger:
 * kycType (uppercase "BVN" or "NIN"), kycID, dob
 */
const createAccount = async (kycType, kycId, dob) => {
  return nibssRequest('POST', '/api/account/create', {
    kycType: kycType.toLowerCase(), // must be lowercase "bvn" or "nin"
    kycID: kycId,
    dob,
  });
};

/**
 * STEP 3 — Name enquiry
 */
const nameEnquiry = async (accountNumber) => {
  return nibssRequest('GET', `/api/account/name-enquiry/${accountNumber}`);
};

/**
 * STEP 5 — Get live balance from NIBSS
 */
const getBalance = async (accountNumber) => {
  return nibssRequest('GET', `/api/account/balance/${accountNumber}`);
};

/**
 * STEP 4 (internal) — Execute fund transfer on NIBSS
 */
const transfer = async (fromAccount, toAccount, amount, description) => {
  return nibssRequest('POST', '/api/transfer', {
    from: fromAccount,
    to: toAccount,
    amount,
  });
};
/**
 * STEP 6 — Get transaction status from NIBSS
 */
const getTransactionStatus = async (nibssTransactionId) => {
  return nibssRequest('GET', `/api/transaction/${nibssTransactionId}`);
};

module.exports = {
  insertBvn,
  insertNin,
  validateBvn,
  validateNin,
  createAccount,
  nameEnquiry,
  getBalance,
  transfer,
  getTransactionStatus,
};