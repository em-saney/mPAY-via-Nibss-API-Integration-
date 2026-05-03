const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const nibss = require('./nibssService');
const { sendWelcomeEmail } = require('./emailService');

const register = async ({ firstName, lastName, email, phone, password, pin, dob, kycType, kycId }) => {

  // STEP 1 - Check for duplicates in our DB
  const existing = await Customer.findOne({ $or: [{ email }, { phone }] });
  if (existing) {
    throw new Error('An account with this email or phone number already exists.');
  }

  // STEP 2 - Insert KYC identity into NIBSS
  if (kycType === 'bvn') {
    await nibss.insertBvn(kycId, firstName, lastName, dob, phone);
  } else {
    await nibss.insertNin(kycId, firstName, lastName, dob, phone);
  }

  // STEP 3 - Validate KYC with NIBSS and cross-check name
  let nibssValidation;
  if (kycType === 'bvn') {
    nibssValidation = await nibss.validateBvn(kycId);
  } else {
    nibssValidation = await nibss.validateNin(kycId);
  }

  // Extract the name NIBSS has on file - handle different response shapes
  const nibssData = nibssValidation?.data || nibssValidation;
  const nibssFirstName = (
    nibssData?.firstName ||
    nibssData?.first_name ||
    ''
  ).toLowerCase().trim();

  // Cross-check: if NIBSS returned a name, it must match
  if (nibssFirstName && nibssFirstName !== firstName.toLowerCase().trim()) {
    throw new Error(
      `Identity verification failed: name mismatch. ` +
      `Expected "${nibssFirstName}" but got "${firstName.toLowerCase()}".`
    );
  }

  // STEP 4 - Create NUBAN account on NIBSS
  const nibssAccount = await nibss.createAccount(kycType, kycId, dob);

  console.log('NIBSS account/create response:', JSON.stringify(nibssAccount, null, 2));

  // Handle all possible response shapes NIBSS might return
  const accountNumber =
    nibssAccount?.accountNumber ||
    nibssAccount?.account_number ||
    nibssAccount?.data?.accountNumber ||
    nibssAccount?.data?.account_number ||
    nibssAccount?.account?.accountNumber ||
    nibssAccount?.account?.account_number;

  const startingBalance =
    nibssAccount?.balance ??
    nibssAccount?.data?.balance ??
    nibssAccount?.account?.balance ??
    15000;

  if (!accountNumber) {
    console.log('Could not find accountNumber in NIBSS response:', JSON.stringify(nibssAccount, null, 2));
    throw new Error('Account creation failed: NIBSS did not return an account number.');
  }

  // STEP 5 - Save to MongoDB
  const customer = await Customer.create({
    firstName,
    lastName,
    email,
    phone,
    password,
    pin,
    dob,
    kycType,
    kycId,
    isVerified: true,
    accountNumber,
    bankCode: process.env.NIBSS_BANK_CODE,
    bankName: process.env.NIBSS_BANK_NAME,
    balance: startingBalance,
  });

  // STEP 6 - Send welcome email (non-blocking)
  sendWelcomeEmail({
    email,
    firstName,
    accountNumber,
    bankName: process.env.NIBSS_BANK_NAME,
    balance: startingBalance,
  });

  // STEP 7 - Generate JWT
  const token = jwt.sign(
    { customerId: customer._id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return { token, customer };
};

const login = async ({ email, password }) => {
  const customer = await Customer.findOne({ email }).select('+password');

  if (!customer) {
    throw new Error('Invalid email or password.');
  }

  const isMatch = await customer.comparePassword(password);
  if (!isMatch) {
    throw new Error('Invalid email or password.');
  }

  const token = jwt.sign(
    { customerId: customer._id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return { token, customer };
};

module.exports = { register, login };