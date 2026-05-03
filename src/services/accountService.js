const Customer = require('../models/Customer');
const nibss = require('./nibssService');

/**
 * GET LIVE BALANCE
 * Calls NIBSS for live data, updates cached balance in MongoDB, returns result
 */
const getLiveBalance = async (customerId) => {
  const customer = await Customer.findById(customerId);
  if (!customer) throw new Error('Customer not found.');

  // Call NIBSS for live balance
  const nibssResponse = await nibss.getBalance(customer.accountNumber);
  const data = nibssResponse?.data || nibssResponse;

  const liveBalance = data?.balance ?? data?.availableBalance ?? customer.balance;

  // Update the cached balance in our MongoDB
  await Customer.findByIdAndUpdate(customerId, { balance: liveBalance });

  return {
    accountNumber: customer.accountNumber,
    balance: liveBalance,
  };
};

/**
 * GET ACCOUNT INFO
 * Returns local account data - no NIBSS call needed
 */
const getAccountInfo = async (customerId) => {
  const customer = await Customer.findById(customerId);
  if (!customer) throw new Error('Customer not found.');

  return {
    accountNumber: customer.accountNumber,
    accountName: `${customer.firstName} ${customer.lastName}`.toUpperCase(),
    bankCode: customer.bankCode,
    bankName: customer.bankName,
    kycType: customer.kycType,
    isVerified: customer.isVerified,
    cachedBalance: customer.balance,
  };
};

/**
 * NAME ENQUIRY
 * Calls NIBSS to resolve account number to account holder name
 * Required step before every transfer
 */
const nameEnquiry = async (accountNumber) => {
  const nibssResponse = await nibss.nameEnquiry(accountNumber);
  const data = nibssResponse?.data || nibssResponse;

  return {
    accountNumber: data?.accountNumber || accountNumber,
    accountName: data?.accountName || data?.name,
    bankName: data?.bankName || data?.bank,
    bankCode: data?.bankCode,
  };
};

module.exports = { getLiveBalance, getAccountInfo, nameEnquiry };