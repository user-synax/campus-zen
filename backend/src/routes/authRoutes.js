import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate.js";
import { authController } from "../controllers/authController.js";
import { protect, protectAllowSuspended } from "../middleware/auth.js";
import { signupLimiter, loginLimiter, verifyLimiter, forgotLimiter, resendLimiter, checkUsernameLimiter, refreshLimiter, sessionsLimiter } from "../middleware/rateLimiter.js";

const router = Router();

// --- Zod schemas ---
const emailAddress = z
  .string()
  .email()
  .max(254)
  .transform((v) => v.toLowerCase().trim());

// Signup-only policy: new accounts must use an allowed mailbox provider.
// Verification / reset accept any address so accounts created before this
// policy (or before its domain list changes) can still verify and recover.
const emailDomain = emailAddress.refine(
  (v) => ["gmail.com", "proton.me"].includes(v.split("@")[1] || ""),
  { message: "Email must be gmail.com or proton.me" }
);

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Full name at least 2 chars").max(50),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(20)
    .regex(/^[a-z0-9_]+$/, "Only a-z, 0-9 and _"),
  email: emailDomain,
  password: z.string().min(8, "Minimum 8 characters").max(128),
  // Required: membership is canonical, so an account is created already
  // attached to an existing College (resolveCollege checks it exists).
  collegeSlug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Choose your college")
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Invalid college"),
  // DPDP: age gate + recorded consent. 13-17 additionally needs a guardian.
  dob: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be YYYY-MM-DD"),
  acceptTerms: z
    .boolean()
    .refine((v) => v === true, { message: "You must accept the Terms and Privacy Notice" }),
  guardianName: z.string().trim().min(2).max(80).optional(),
  guardianEmail: emailAddress.optional(),
  analytics: z.boolean().optional(),
  remember: z.boolean().optional(),
});

const verifySchema = z.object({
  email: emailAddress,
  otp: z.string().regex(/^[0-9]{6}$/, "6-digit code required"),
});

const resendSchema = z.object({
  email: emailAddress,
  type: z.enum(["verify", "reset", "guardian"]),
});

const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(3).max(20).regex(/^[a-z0-9_]+$/),
  password: z.string().min(1).max(128),
  remember: z.boolean().optional().default(true),
});

const forgotSchema = z.object({
  email: emailAddress,
});

const resetSchema = z.object({
  email: emailAddress,
  otp: z.string().regex(/^[0-9]{6}$/),
  newPassword: z.string().min(8).max(128).optional(),
  password: z.string().min(8).max(128).optional(),
}).refine((d) => d.newPassword || d.password, { message: "newPassword required", path: ["newPassword"] });

const parentalVerifySchema = z.object({
  email: emailAddress,
  otp: z.string().regex(/^[0-9]{6}$/, "6-digit code required"),
});

const checkQuery = z.object({
  username: z.string().trim().toLowerCase().min(1).max(20),
});

const sessionIdParam = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid id") });

// routes
router.get("/check-username", checkUsernameLimiter, validate(checkQuery, "query"), authController.checkUsername);

// Public policy metadata keeps clients and server on the same consent version.
router.get("/policy", authController.policy);

router.post("/signup", signupLimiter, validate(signupSchema), authController.signup);
// Guardian consent is verified by the guardian, without a child session.
router.post("/parental-consent/verify", verifyLimiter, validate(parentalVerifySchema), authController.verifyParentalConsent);
router.post("/parental-consent/withdraw/request", forgotLimiter, validate(forgotSchema), authController.requestParentalWithdrawal);
router.post("/parental-consent/withdraw/verify", verifyLimiter, validate(parentalVerifySchema), authController.verifyParentalWithdrawal);
router.post("/verify-email", verifyLimiter, validate(verifySchema), authController.verifyEmail);
router.post("/resend-otp", resendLimiter, validate(resendSchema), authController.resendOtp);
router.post("/login", loginLimiter, validate(loginSchema), authController.login);
router.post("/refresh", refreshLimiter, authController.refresh);
router.post("/logout", authController.logout);
// A suspended account may still read its own record: the app shell needs it
// to explain the suspension and offer a way out, and every write path stays
// behind plain protect().
router.get("/me", protectAllowSuspended, authController.me);
router.post("/forgot-password", forgotLimiter, validate(forgotSchema), authController.forgotPassword);
router.post("/verify-reset-otp", verifyLimiter, validate(verifySchema), authController.verifyResetOtp);
router.post("/reset-password", verifyLimiter, validate(resetSchema), authController.resetPassword);

// signed-in devices — list, sign one out, or sign out everywhere else
router.get("/sessions", protect, sessionsLimiter, authController.sessions);
router.delete("/sessions", protect, sessionsLimiter, authController.revokeOtherSessions);
router.delete("/sessions/:id", protect, sessionsLimiter, validate(sessionIdParam, "params"), authController.revokeSession);

export default router;
