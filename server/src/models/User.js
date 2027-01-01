import mongoose from 'mongoose';

const { Schema } = mongoose;

/** ADMIN = super admin (samo ručno u bazi). PLATFORM_STAFF = djelatnik platforme (preko /admin). */
export const ROLES = ['CUSTOMER', 'BUSINESS_OWNER', 'STAFF', 'ADMIN', 'PLATFORM_STAFF'];

const userSchema = new Schema(
  {
    name: {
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
    passwordHash: {
      type: String,
      // Optional when the account is Google-only.
      required: false,
      select: false,
    },
    /** Google subject (`sub`) — sparse unique so email/password users stay null. */
    googleId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'CUSTOMER',
      required: true,
    },
    /** Set when email is confirmed (register with password, Google, or change confirm). */
    emailVerifiedAt: {
      type: Date,
    },
    pendingEmail: {
      type: String,
      lowercase: true,
      trim: true,
      select: false,
    },
    emailChangeTokenHash: {
      type: String,
      select: false,
    },
    emailChangeExpires: {
      type: Date,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    emailVerifyTokenHash: {
      type: String,
      select: false,
    },
    emailVerifyExpires: {
      type: Date,
      select: false,
    },
    notificationPrefs: {
      bookingEmail: { type: Boolean, default: true },
      cancelEmail: { type: Boolean, default: true },
      memberEmail: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false },
      marketing: { type: Boolean, default: false },
      marketingStudio: { type: Boolean, default: false },
      marketingPlatform: { type: Boolean, default: false },
      bookingPush: { type: Boolean, default: true },
      cancelPush: { type: Boolean, default: true },
      memberPush: { type: Boolean, default: true },
      reminderPush: { type: Boolean, default: false },
    },
    /** App chrome: follow OS, or force light / dark. */
    uiTheme: {
      type: String,
      enum: ['system', 'light', 'dark'],
      default: 'system',
    },
    /** Privola za obradu podataka potrebnu za račun, rezervacije i članstvo. */
    privacyConsent: {
      accepted: { type: Boolean, default: false },
      version: { type: String, trim: true, default: '' },
      acceptedAt: { type: Date },
      withdrawnAt: { type: Date },
      source: { type: String, trim: true, maxlength: 40 },
    },
    /** Soft-delete timestamp — login rejected when set. */
    deletedAt: {
      type: Date,
      default: null,
    },
    /** Bump on logout / password change to invalidate existing JWTs. */
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    collection: 'users',
    timestamps: true,
  },
);

userSchema.pre('save', function markTestAccountsVerified() {
  // Existing API fixtures register and immediately create a studio.
  // The dedicated remediation test sets TEST_REQUIRE_EMAIL_VERIFY=1.
  if (
    process.env.NODE_ENV === 'test'
    && process.env.TEST_REQUIRE_EMAIL_VERIFY !== '1'
    && this.isNew
    && !this.emailVerifiedAt
  ) {
    this.emailVerifiedAt = new Date();
  }
});

export default mongoose.model('User', userSchema);
