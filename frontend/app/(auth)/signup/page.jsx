"use client";

import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { GuestGuard } from "@/components/auth/GuestGuard";
import { Button } from "@/components/ui/button";
import { FloatingInput } from "@/components/ui/input";
import { api } from "@/lib/api";
import { rememberPendingEmail, verifyEmailPath } from "@/lib/authRedirect";

const EMAIL_ALLOW = ["gmail.com", "proton.me"];

function isValidEmail(v) {
  const m = v.trim().toLowerCase();
  if (!m.includes("@")) return false;
  const domain = m.split("@")[1];
  return EMAIL_ALLOW.includes(domain) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m);
}

function usernameFormatStatus(v) {
  if (!v) return { state: "idle", msg: "" };
  if (v.length < 3) return { state: "error", msg: "Minimum 3 characters." };
  if (!/^[a-z0-9_]+$/.test(v))
    return { state: "error", msg: "Only lowercase letters, numbers and _" };
  if (v.length > 20) return { state: "error", msg: "Maximum 20 characters." };
  return null; // needs backend check
}

// Suggest a username from the email local-part or the name, until the user
// edits the field themselves.
function suggestUsername(email, fullName) {
  const local = (email.split("@")[0] || "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 20);
  if (local.length >= 3) return local;
  return fullName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 20);
}

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [errors, setErrors] = useState({});

  // backend username availability
  const [userAvail, setUserAvail] = useState({ state: "idle", msg: "" });
  const [checkingUser, setCheckingUser] = useState(false);

  const nameRef = useRef(null);
  const userRef = useRef(null);
  const emailRef = useRef(null);
  const pwRef = useRef(null);

  useEffect(() => {
    if (usernameTouched) return;
    const s = suggestUsername(email, fullName);
    if (s && s !== username) setUsername(s);
  }, [email, fullName, usernameTouched, username]);

  // debounce username check
  useEffect(() => {
    const fmt = usernameFormatStatus(username);
    if (fmt) {
      setUserAvail(fmt);
      return;
    }
    if (!username) {
      setUserAvail({ state: "idle", msg: "" });
      return;
    }
    // valid format -> check backend
    const t = setTimeout(async () => {
      setCheckingUser(true);
      try {
        const res = await api.checkUsername(username);
        const d = res.data;
        setUserAvail(
          d.available
            ? { state: "available", msg: "Available" }
            : { state: "taken", msg: d.reason || "Username is taken" },
        );
      } catch {
        setUserAvail({ state: "idle", msg: "" });
      } finally {
        setCheckingUser(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [username]);

  const validate = () => {
    const e = {};
    if (!fullName.trim() || fullName.trim().length < 2)
      e.fullName = "Enter your full name (at least 2 characters).";
    if (!username.trim()) e.username = "Choose a username.";
    else if (userAvail.state === "error" || userAvail.state === "taken")
      e.username = userAvail.msg;
    else if (usernameFormatStatus(username))
      e.username = usernameFormatStatus(username).msg;
    if (!email.trim()) e.email = "Enter your email.";
    else if (!isValidEmail(email))
      e.email = "Use a gmail.com or proton.me email.";
    if (!password) e.password = "Create a password.";
    else if (password.length < 8) e.password = "Minimum 8 characters.";

    setErrors(e);
    if (e.fullName) nameRef.current?.focus();
    else if (e.username) userRef.current?.focus();
    else if (e.email) emailRef.current?.focus();
    else if (e.password) pwRef.current?.focus();
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    // Availability is advisory: re-check once if the debounced check never
    // finished, and let signup itself be the final word if that's unreachable.
    if (userAvail.state !== "available") {
      try {
        const res = await api.checkUsername(username);
        if (!res.data.available) {
          setErrors((p) => ({
            ...p,
            username: res.data.reason || "Username is taken",
          }));
          userRef.current?.focus();
          return;
        }
      } catch {
        // fall through — POST /signup returns USERNAME_TAKEN if it raced us
      }
    }
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      await api.signup({
        fullName: fullName.trim(),
        username: username.trim().toLowerCase(),
        email: cleanEmail,
        password,
      });
      // Signup creates an unverified account and emails a 6-digit code.
      // College, age and consent are collected right after verification.
      rememberPendingEmail(cleanEmail);
      router.push(verifyEmailPath(cleanEmail));
    } catch (err) {
      const data = err.data || {};
      const code = data.code;
      const details = data.details;
      if (details && Array.isArray(details)) {
        const ne = {};
        details.forEach((d) => {
          if (d.path?.includes("username")) ne.username = d.message;
          else if (d.path?.includes("email")) ne.email = d.message;
          else if (d.path?.includes("password")) ne.password = d.message;
          else if (d.path?.includes("fullName")) ne.fullName = d.message;
        });
        if (Object.keys(ne).length) setErrors(ne);
      }
      if (code === "USERNAME_TAKEN") {
        setErrors((p) => ({ ...p, username: "Username is already taken" }));
      } else if (code === "EMAIL_TAKEN") {
        setErrors((p) => ({ ...p, email: "Email already registered" }));
      } else if (code === "EMAIL_PENDING_VERIFICATION") {
        // The account exists but was never verified. Resend the code instead
        // of dead-ending on "email already registered".
        const pending = data.meta?.email || email.trim().toLowerCase();
        rememberPendingEmail(pending);
        router.push(verifyEmailPath(pending));
        return;
      } else if (!details || Object.keys(details || {}).length === 0) {
        setServerError(data.message || err.message || "Signup failed");
      }
      if (err.status === 429)
        setServerError(data.message || "Too many attempts. Try later.");
    } finally {
      setLoading(false);
    }
  };

  const clearError = (key) => {
    if (errors[key]) setErrors((p) => ({ ...p, [key]: undefined }));
    setServerError("");
  };

  return (
    <GuestGuard>
      <AuthShell
        title="Sign up for CampusZen"
        subtitle="College, age and consent come right after you verify your email."
      >
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          {serverError ? (
            <div className="flex items-start gap-2 rounded-[4px] bg-[color-mix(in_srgb,var(--cz-error)_10%,transparent)] px-3 py-2.5 text-[15px] leading-[20px] text-[var(--cz-error)]">
              <AlertCircle
                className="mt-0.5 h-[18px] w-[18px] shrink-0"
                aria-hidden
              />{" "}
              <span>{serverError}</span>
            </div>
          ) : null}

          <FloatingInput
            ref={nameRef}
            id="fullName"
            label="Full name"
            autoComplete="name"
            value={fullName}
            error={errors.fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearError("fullName");
            }}
          />

          <FloatingInput
            ref={userRef}
            id="username"
            label="Username"
            prefix="@"
            autoComplete="username"
            value={username}
            maxLength={20}
            error={
              errors.username ||
              (userAvail.state !== "available" &&
              userAvail.state !== "idle" &&
              !checkingUser
                ? userAvail.msg
                : "")
            }
            onChange={(e) => {
              setUsernameTouched(true);
              setUsername(
                e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""),
              );
              clearError("username");
            }}
            suffix={
              username ? (
                <span
                  className={`inline-flex shrink-0 items-center gap-1 text-[13px] ${
                    userAvail.state === "available"
                      ? "text-[var(--cz-success)]"
                      : userAvail.state === "taken" ||
                          userAvail.state === "error"
                        ? "text-[var(--cz-error)]"
                        : "text-[var(--cz-text-secondary)]"
                  }`}
                >
                  {checkingUser ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : userAvail.state === "available" ? (
                    <Check className="h-4 w-4" aria-hidden />
                  ) : null}
                  {checkingUser
                    ? "Checking…"
                    : userAvail.state === "available"
                      ? "Available"
                      : userAvail.state === "taken"
                        ? "Taken"
                        : userAvail.state === "error"
                          ? "Invalid"
                          : ""}
                </span>
              ) : null
            }
          />

          <div className="flex flex-col gap-1.5">
            <FloatingInput
              ref={emailRef}
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              error={errors.email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError("email");
              }}
            />
            <p className="mt-1 text-[13px] leading-[17px] text-[var(--cz-text-secondary)]">
              gmail.com or proton.me only
            </p>
          </div>

          <FloatingInput
            ref={pwRef}
            id="password"
            label="Password"
            type={showPw ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            error={errors.password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError("password");
            }}
            suffix={
              <button
                type="button"
                aria-label={showPw ? "Hide password" : "Show password"}
                onClick={() => setShowPw((v) => !v)}
                className="-mr-1 grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full text-[var(--cz-text-secondary)] transition-colors hover:bg-[var(--cz-border)] hover:text-[var(--cz-text-primary)]"
              >
                <span className="t-icon-swap" data-state={showPw ? "b" : "a"}>
                  <span className="t-icon" data-icon="a">
                    <Eye className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span className="t-icon" data-icon="b">
                    <EyeOff className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                </span>
              </button>
            }
          />

          <Button type="submit" disabled={loading} size="lg" className="w-full">
            {loading ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" />
            ) : (
              <UserPlus className="h-[18px] w-[18px]" aria-hidden />
            )}
            {loading ? "Creating account…" : "Create account"}
          </Button>

          <p className="text-center text-[15px] leading-[20px] text-[var(--cz-text-secondary)]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-[var(--cz-accent)] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </AuthShell>
    </GuestGuard>
  );
}
