const nodemailer = require('nodemailer');

// Create transporter using Gmail SMTP
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify transporter on startup
transporter.verify((err, success) => {
  if (err) {
    console.error('❌ Email service error:', err.message);
  } else {
    console.log('✅ Email service ready');
  }
});

/**
 * Format amount with Nigerian Naira symbol
 */
const formatAmount = (amount) => {
  return `₦${Number(amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`;
};

/**
 * Format date to readable string
 */
const formatDate = (date) => {
  return new Date(date).toLocaleString('en-NG', {
    dateStyle: 'full',
    timeStyle: 'short',
  });
};

/**
 * Send debit alert email to sender
 */
const sendDebitAlert = async ({ email, firstName, amount, recipientName, recipientAccount, newBalance, reference, description, date }) => {
  const mailOptions = {
    from: `"${process.env.NIBSS_BANK_NAME} Bank" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Debit Alert - ${formatAmount(amount)} sent`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 30px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
          .header { background: #c0392b; padding: 24px; text-align: center; }
          .header h1 { color: #fff; margin: 0; font-size: 22px; }
          .header p { color: #f5b7b1; margin: 4px 0 0; font-size: 13px; }
          .amount-box { background: #fdf2f2; border-left: 4px solid #c0392b; margin: 24px; padding: 16px 20px; border-radius: 4px; }
          .amount-box .label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 1px; }
          .amount-box .amount { font-size: 32px; font-weight: bold; color: #c0392b; margin: 4px 0; }
          .details { margin: 0 24px 24px; }
          .details table { width: 100%; border-collapse: collapse; }
          .details table tr td { padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-size: 14px; }
          .details table tr td:first-child { color: #888; width: 45%; }
          .details table tr td:last-child { color: #333; font-weight: 500; }
          .footer { background: #f8f8f8; padding: 16px 24px; text-align: center; font-size: 12px; color: #aaa; }
          .badge { display: inline-block; background: #fdecea; color: #c0392b; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>💸 Debit Alert</h1>
            <p>${process.env.NIBSS_BANK_NAME} Bank</p>
          </div>

          <div style="padding: 24px 24px 0;">
            <p style="margin:0; color:#333;">Dear <strong>${firstName}</strong>,</p>
            <p style="color:#555; font-size:14px;">A debit transaction has been made on your account.</p>
          </div>

          <div class="amount-box">
            <div class="label">Amount Debited</div>
            <div class="amount">${formatAmount(amount)}</div>
            <span class="badge">DEBIT</span>
          </div>

          <div class="details">
            <table>
              <tr>
                <td>Recipient</td>
                <td>${recipientName}</td>
              </tr>
              <tr>
                <td>Recipient Account</td>
                <td>${recipientAccount}</td>
              </tr>
              <tr>
                <td>Description</td>
                <td>${description || 'Transfer'}</td>
              </tr>
              <tr>
                <td>Reference</td>
                <td style="font-size:12px; word-break:break-all;">${reference}</td>
              </tr>
              <tr>
                <td>New Balance</td>
                <td style="color:#27ae60; font-weight:bold;">${formatAmount(newBalance)}</td>
              </tr>
              <tr>
                <td>Date & Time</td>
                <td>${formatDate(date || new Date())}</td>
              </tr>
            </table>
          </div>

          <div class="footer">
            <p>If you did not initiate this transaction, please contact us immediately.</p>
            <p>&copy; ${new Date().getFullYear()} ${process.env.NIBSS_BANK_NAME} Bank. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Debit alert sent to ${email}`);
  } catch (err) {
    // Don't fail the transaction if email fails
    console.error(`❌ Failed to send debit alert to ${email}:`, err.message);
  }
};

/**
 * Send credit alert email to recipient (intra-bank only)
 */
const sendCreditAlert = async ({ email, firstName, amount, senderName, senderAccount, newBalance, reference, description, date }) => {
  const mailOptions = {
    from: `"${process.env.NIBSS_BANK_NAME} Bank" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Credit Alert - ${formatAmount(amount)} received`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 30px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
          .header { background: #27ae60; padding: 24px; text-align: center; }
          .header h1 { color: #fff; margin: 0; font-size: 22px; }
          .header p { color: #a9dfbf; margin: 4px 0 0; font-size: 13px; }
          .amount-box { background: #f2fdf6; border-left: 4px solid #27ae60; margin: 24px; padding: 16px 20px; border-radius: 4px; }
          .amount-box .label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 1px; }
          .amount-box .amount { font-size: 32px; font-weight: bold; color: #27ae60; margin: 4px 0; }
          .details { margin: 0 24px 24px; }
          .details table { width: 100%; border-collapse: collapse; }
          .details table tr td { padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-size: 14px; }
          .details table tr td:first-child { color: #888; width: 45%; }
          .details table tr td:last-child { color: #333; font-weight: 500; }
          .footer { background: #f8f8f8; padding: 16px 24px; text-align: center; font-size: 12px; color: #aaa; }
          .badge { display: inline-block; background: #e9f7ef; color: #27ae60; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>💰 Credit Alert</h1>
            <p>${process.env.NIBSS_BANK_NAME} Bank</p>
          </div>

          <div style="padding: 24px 24px 0;">
            <p style="margin:0; color:#333;">Dear <strong>${firstName}</strong>,</p>
            <p style="color:#555; font-size:14px;">You have received a credit to your account.</p>
          </div>

          <div class="amount-box">
            <div class="label">Amount Credited</div>
            <div class="amount">${formatAmount(amount)}</div>
            <span class="badge">CREDIT</span>
          </div>

          <div class="details">
            <table>
              <tr>
                <td>Sender</td>
                <td>${senderName}</td>
              </tr>
              <tr>
                <td>Sender Account</td>
                <td>${senderAccount}</td>
              </tr>
              <tr>
                <td>Description</td>
                <td>${description || 'Transfer'}</td>
              </tr>
              <tr>
                <td>Reference</td>
                <td style="font-size:12px; word-break:break-all;">${reference}</td>
              </tr>
              <tr>
                <td>New Balance</td>
                <td style="color:#27ae60; font-weight:bold;">${formatAmount(newBalance)}</td>
              </tr>
              <tr>
                <td>Date & Time</td>
                <td>${formatDate(date || new Date())}</td>
              </tr>
            </table>
          </div>

          <div class="footer">
            <p>Thank you for banking with us.</p>
            <p>&copy; ${new Date().getFullYear()} ${process.env.NIBSS_BANK_NAME} Bank. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Credit alert sent to ${email}`);
  } catch (err) {
    console.error(`❌ Failed to send credit alert to ${email}:`, err.message);
  }
};

/**
 * Send welcome email after successful registration
 */
const sendWelcomeEmail = async ({ email, firstName, accountNumber, bankName, balance }) => {
  const mailOptions = {
    from: `"${process.env.NIBSS_BANK_NAME} Bank" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Welcome to ${bankName} — Your Account is Ready`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 30px auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
          .header { background: #2c3e50; padding: 32px 24px; text-align: center; }
          .header h1 { color: #fff; margin: 0; font-size: 24px; }
          .header p { color: #bdc3c7; margin: 6px 0 0; }
          .welcome { padding: 24px; text-align: center; }
          .welcome h2 { color: #2c3e50; }
          .account-box { background: #eaf4fb; border: 1px solid #aed6f1; border-radius: 8px; margin: 0 24px 24px; padding: 20px; text-align: center; }
          .account-box .label { font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 1px; }
          .account-box .number { font-size: 28px; font-weight: bold; color: #2980b9; letter-spacing: 3px; margin: 8px 0; }
          .balance-box { background: #f2fdf6; border: 1px solid #a9dfbf; border-radius: 8px; margin: 0 24px 24px; padding: 16px; text-align: center; }
          .balance-box .label { font-size: 12px; color: #888; text-transform: uppercase; }
          .balance-box .amount { font-size: 24px; font-weight: bold; color: #27ae60; }
          .footer { background: #f8f8f8; padding: 16px 24px; text-align: center; font-size: 12px; color: #aaa; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏦 ${bankName}</h1>
            <p>Digital Banking — Powered by NIBSS Phoenix</p>
          </div>

          <div class="welcome">
            <h2>Welcome, ${firstName}! 🎉</h2>
            <p style="color:#555;">Your account has been successfully created and verified. Here are your account details:</p>
          </div>

          <div class="account-box">
            <div class="label">Your Account Number</div>
            <div class="number">${accountNumber}</div>
            <div style="font-size:13px; color:#555;">${bankName}</div>
          </div>

          <div class="balance-box">
            <div class="label">Opening Balance</div>
            <div class="amount">${formatAmount(balance)}</div>
          </div>

          <div style="padding: 0 24px 24px; font-size: 14px; color: #555;">
            <p>You can now:</p>
            <ul>
              <li>Check your balance anytime</li>
              <li>Transfer funds to any bank in Nigeria</li>
              <li>View your transaction history</li>
            </ul>
            <p>Keep your PIN safe and never share it with anyone.</p>
          </div>

          <div class="footer">
            <p>&copy; ${new Date().getFullYear()} ${bankName} Bank. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`📧 Welcome email sent to ${email}`);
  } catch (err) {
    console.error(`❌ Failed to send welcome email to ${email}:`, err.message);
  }
};

module.exports = { sendDebitAlert, sendCreditAlert, sendWelcomeEmail };