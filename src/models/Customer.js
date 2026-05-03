const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const customerSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    // Hashed with bcrypt - 12 rounds
    password: {
      type: String,
      required: true,
      select: false, // never returned in queries unless explicitly requested
    },

    // 4-digit transaction PIN - hashed separately with bcrypt - 12 rounds
    pin: {
      type: String,
      required: true,
      select: false, // never returned in queries unless explicitly requested
    },

    // Date of birth used during KYC verification
    dob: {
      type: String,
      required: true, // format: "YYYY-MM-DD"
    },

    // KYC fields - kycId is the raw BVN or NIN number
    kycType: {
      type: String,
      enum: ['bvn', 'nin'],
      required: true,
    },
    kycId: {
      type: String,
      required: true,
      select: false, // NEVER exposed in any API response
    },
    isVerified: {
      type: Boolean,
      default: false,
    },

    // Populated after NIBSS account/create succeeds
    accountNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    bankCode: {
      type: String,
    },
    bankName: {
      type: String,
    },

    // Cached balance - source of truth is NIBSS, this is just a local cache
    balance: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Hash password before every save if it was modified
customerSchema.pre('save', async function () {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  if (this.isModified('pin')) {
    this.pin = await bcrypt.hash(this.pin, 12);
  }
});

// Compare plain password against hashed
customerSchema.methods.comparePassword = async function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Compare plain PIN against hashed
customerSchema.methods.comparePin = async function (plain) {
  return bcrypt.compare(plain, this.pin);
};

// Strip ALL sensitive fields before sending to client
customerSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.pin;
  delete obj.kycId;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('Customer', customerSchema);