const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const nibss = require('./nibssService');
const { sendDebitAlert, sendCreditAlert } = require('./emailService');
const { generateReference } = require('../utils/helpers');

const transfer = async (customerId, { toAccount, amount, pin, description }) => {

  // STEP 1 - Get sender with pin field
  const sender = await Customer.findById(customerId).select('+pin');
  if (!sender) throw new Error('Customer not found.');

  // STEP 2 - Verify PIN
  const pinValid = await sender.comparePin(String(pin));
  if (!pinValid) {
    throw new Error('Incorrect transaction PIN. Transfer rejected.');
  }

  // STEP 3 - Get live balance from NIBSS
  const balanceResponse = await nibss.getBalance(sender.accountNumber);
  const balanceData = balanceResponse?.data || balanceResponse;
  const currentBalance = balanceData?.balance ?? balanceData?.availableBalance ?? sender.balance;

  if (currentBalance < amount) {
    throw new Error(
      `Insufficient balance. Your current balance is ₦${currentBalance.toLocaleString()}.`
    );
  }

  // STEP 4 - Get recipient name
  let recipientName;
  let recipientBank;
  const recipient = await Customer.findOne({ accountNumber: toAccount });

  if (recipient) {
    // Intra-bank — get name directly from our DB
    recipientName = `${recipient.firstName} ${recipient.lastName}`.toUpperCase();
    recipientBank = process.env.NIBSS_BANK_NAME;
  } else {
    // Inter-bank — call NIBSS name enquiry
    try {
      const enquiry = await nibss.nameEnquiry(toAccount);
      const enquiryData = enquiry?.data || enquiry;
      recipientName = enquiryData?.accountName || enquiryData?.name || toAccount;
      recipientBank = enquiryData?.bankName || enquiryData?.bank || 'Other Bank';
    } catch (err) {
      throw new Error(`Recipient account not found: ${err.message}`);
    }
  }

  const transferType = recipient ? 'intra' : 'inter';

  // STEP 5 - Execute transfer on NIBSS
  const nibssResponse = await nibss.transfer(
    sender.accountNumber,
    toAccount,
    amount,
    description || 'Transfer'
  );

  console.log('NIBSS transfer response:', JSON.stringify(nibssResponse, null, 2));

  const nibssData = nibssResponse?.data || nibssResponse;
  const nibssTransactionId = nibssData?.transactionId || nibssData?.id || nibssData?._id || null;
  const newSenderBalance = nibssData?.balance ?? nibssData?.newBalance ?? (currentBalance - amount);

  // STEP 6 - Save debit record for sender
  const reference = generateReference('TXN');
  const transactionDate = new Date();

  await Transaction.create({
    customerId: sender._id,
    type: 'debit',
    amount,
    balanceBefore: currentBalance,
    balanceAfter: newSenderBalance,
    description: description || 'Transfer',
    reference,
    counterpartyName: recipientName,
    counterpartyAccount: toAccount,
    counterpartyBank: recipientBank,
    transferType,
    status: 'success',
    nibssTransactionId,
  });

  // Update sender cached balance
  sender.balance = newSenderBalance;
  await sender.save();

  // Send debit alert email to sender (non-blocking)
  sendDebitAlert({
    email: sender.email,
    firstName: sender.firstName,
    amount,
    recipientName,
    recipientAccount: toAccount,
    newBalance: newSenderBalance,
    reference,
    description: description || 'Transfer',
    date: transactionDate,
  });

  // STEP 7 - If intra-bank, save credit record and send credit alert to recipient
  if (recipient) {
    const recipientBalanceResponse = await nibss.getBalance(recipient.accountNumber);
    const recipientBalanceData = recipientBalanceResponse?.data || recipientBalanceResponse;
    const newRecipientBalance =
      recipientBalanceData?.balance ??
      recipientBalanceData?.availableBalance ??
      recipient.balance + amount;

    await Transaction.create({
      customerId: recipient._id,
      type: 'credit',
      amount,
      balanceBefore: recipient.balance,
      balanceAfter: newRecipientBalance,
      description: description || 'Transfer',
      reference: reference + '-CR',
      counterpartyName: `${sender.firstName} ${sender.lastName}`.toUpperCase(),
      counterpartyAccount: sender.accountNumber,
      counterpartyBank: process.env.NIBSS_BANK_NAME,
      transferType: 'intra',
      status: 'success',
      nibssTransactionId,
    });

    recipient.balance = newRecipientBalance;
    await recipient.save();

    // Send credit alert email to recipient (non-blocking)
    sendCreditAlert({
      email: recipient.email,
      firstName: recipient.firstName,
      amount,
      senderName: `${sender.firstName} ${sender.lastName}`.toUpperCase(),
      senderAccount: sender.accountNumber,
      newBalance: newRecipientBalance,
      reference: reference + '-CR',
      description: description || 'Transfer',
      date: transactionDate,
    });
  }

  // STEP 8 - Return result
  return {
    transactionId: nibssTransactionId,
    reference,
    amount,
    toAccount,
    recipientName,
    newBalance: newSenderBalance,
    transferType,
    status: 'success',
  };
};

module.exports = { transfer };