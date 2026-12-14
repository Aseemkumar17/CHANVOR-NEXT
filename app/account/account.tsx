"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./account.module.css";

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const genderOptions = ["Woman", "Man", "Non-binary", "Prefer not to say"];
const photoTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const maxPhotoBytes = 5 * 1024 * 1024;

type Profile = {
  email: string;
  fullName: string;
  image: string;
  dob: string;
  gender: string;
};

type Mode = "login" | "signup" | "profile";
type Step = "credentials" | "otp" | "setup" | "profile";

type GoogleIdentity = {
  initialize(options: { client_id: string; callback: (result: { credential: string }) => void }): void;
  renderButton(element: HTMLElement, options: { theme: string; size: string; text: string }): void;
};

function storeDestination() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next?.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  const destination = new URL(next, window.location.origin);
  if (destination.origin !== window.location.origin ||
    /^\/(?:login|signup|profile|api)(?:\/|$)/.test(destination.pathname)) return "/";
  return destination.pathname + destination.search + destination.hash;
}

function accountPath(path: "/login" | "/signup") {
  const next = storeDestination();
  return next === "/" ? path : path + "?" + new URLSearchParams({ next });
}

function request(action: string, data: object) {
  return fetch("/api/account/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

function complete(profile: Profile) {
  return Boolean(profile.fullName && profile.image && profile.dob && profile.gender);
}

function validPhoto(value: FormDataEntryValue | null): value is File {
  return value instanceof File && photoTypes.includes(value.type) && value.size > 0 && value.size <= maxPhotoBytes;
}

function HoodieMedia({ src = "/chanvor-smooth.webm" }: { src?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncMotion() {
      if (!element) return;
      element.playbackRate = 0.45;
      if (preference.matches) element.pause();
      else void element.play().catch(() => {});
    }
    syncMotion();
    preference.addEventListener("change", syncMotion);
    return () => preference.removeEventListener("change", syncMotion);
  }, []);

  return <aside className={styles.media} aria-hidden="true">
    <video ref={video} src={src} poster="/chanvor-smooth-poster.jpg" muted loop playsInline preload="metadata" aria-hidden="true" />
  </aside>;
}

export default function Account({ mode, videoUrl }: { mode: Mode; videoUrl?: string }) {
  const [step, setStep] = useState<Step>(mode === "profile" ? "profile" : "credentials");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(mode !== "login");
  const [retry, setRetry] = useState(0);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string>();
  const googleButton = useRef<HTMLDivElement>(null);
  const actionPending = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const signup = mode === "signup";

  useEffect(() => {
    if (mode === "login") return;
    const controller = new AbortController();
    async function loadProfile() {
      try {
        const response = await fetch("/api/account/me", { cache: "no-store", signal: controller.signal });
        if (response.status === 401) {
          if (mode === "profile") window.location.replace(accountPath("/login"));
          return;
        }
        if (!response.ok) throw new Error("Could not fetch profile");
        const details: Profile = await response.json();
        if (controller.signal.aborted) return;
        setProfile(details);
        if (mode === "signup") {
          if (complete(details)) window.location.replace(storeDestination());
          else setStep("setup");
        }
      } catch {
        if (!controller.signal.aborted && mode === "profile") setError("We couldn't load your profile. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadProfile();
    return () => controller.abort();
  }, [mode, retry]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function run(action: () => Promise<void>) {
    if (actionPending.current) return;
    actionPending.current = true;
    setError("");
    setBusy(true);
    try {
      await action();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      actionPending.current = false;
      setBusy(false);
    }
  }

  function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const destination = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    void run(async () => {
      const result = await request(mode, { email: destination, password });
      if (!result.ok) {
        if (result.status === 429) setError("Wait a minute before requesting another code.");
        else if (result.status === 409) setError("An account already exists. Log in to continue.");
        else if (result.status === 401) setError("The email or password is incorrect.");
        else setError(signup ? "We couldn't send a signup code. Check your email address and try again." : "We couldn't sign you in. Please try again.");
        return;
      }
      if (signup) {
        setEmail(destination);
        setStep("otp");
      } else {
        window.location.replace(storeDestination());
      }
    });
  }

  function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const otp = String(new FormData(event.currentTarget).get("otp")).trim();
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the six-digit code from your email.");
      return;
    }
    void run(async () => {
      const result = await request("verify", { email, otp });
      if (!result.ok) {
        setError(result.status === 401 ? "That code is invalid or has expired." :
          result.status === 409 ? "This account already exists. Log in to continue." : "We couldn't verify the code. Please try again.");
        return;
      }
      setProfile(await result.json());
      setStep("setup");
    });
  }

  function renderGoogleButton() {
    const google = (window as Window & { google?: { accounts: { id: GoogleIdentity } } }).google?.accounts.id;
    const container = googleButton.current;
    if (!googleClientId || !container || !google) return;
    google.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => {
        if (!container.isConnected || container.closest("fieldset")?.disabled) return;
        void run(async () => {
          const result = await request("google", { credential });
          if (!result.ok) {
            setError("Google sign-in didn't complete. Please try again.");
            return;
          }
          const details: Profile = await result.json();
          if (complete(details)) window.location.replace(storeDestination());
          else {
            setProfile(details);
            setStep("setup");
          }
        });
      },
    });
    container.replaceChildren();
    google.renderButton(container, { theme: "outline", size: "large", text: "continue_with" });
  }

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const fullName = String(fields.get("fullName") ?? "").trim();
    const gender = String(fields.get("gender") ?? "");
    const dob = String(fields.get("dateOfBirth") ?? "");
    const file = fields.get("photo");
    const birth = new Date(dob + "T00:00:00");
    if (!fullName || !genderOptions.includes(gender) || !Number.isFinite(birth.getTime()) || birth > new Date() || dob < "1900-01-01") {
      setError("Enter your name, gender and a valid date of birth.");
      return;
    }
    if ((!profile?.image || (file instanceof File && file.size > 0)) && !validPhoto(file)) {
      setError("Choose a JPG, PNG, GIF or WebP photo up to 5 MB.");
      return;
    }
    void run(async () => {
      const body = new FormData();
      body.set("full_name", fullName);
      body.set("dob", dob);
      body.set("gender", gender);
      if (validPhoto(file)) body.set("image", file);
      const result = await fetch("/api/account/profile", { method: "PATCH", body });
      if (result.status === 401) {
        window.location.replace(accountPath("/login"));
        return;
      }
      if (!result.ok) {
        const problem = await result.json().catch(() => null);
        if (result.status === 413) setError("Choose a photo up to 5 MB.");
        else if (result.status === 415) setError("Choose a valid JPG, PNG, GIF or WebP photo.");
        else if (problem?.code === "upload_failed") setError("We couldn't upload your photo. Please try again.");
        else setError("We couldn't save your profile. Please try again.");
        return;
      }
      if (mode === "profile") {
        setProfile(await result.json());
        setPreview(undefined);
        setStep("profile");
      } else {
        window.location.replace(storeDestination());
      }
    });
  }

  function signOut() {
    void run(async () => {
      const result = await request("logout", {});
      if (!result.ok) {
        setError("We couldn't sign you out. Please try again.");
        return;
      }
      window.location.replace(storeDestination());
    });
  }

  return <main id="main-content" className={styles.account} data-auth={mode !== "profile" || undefined}>
    {mode === "profile" ? <HoodieMedia src={videoUrl} /> : <div className={styles.photo} aria-hidden="true" />}
    <section className={styles.panel} aria-label="CHANVOR account">
      <div className={styles.top}>
        <Link href="/" className={mode === "profile" ? "wordmark" : styles.brand} aria-label="CHANVOR">{mode === "profile" && "CHANVOR"}</Link>
        <Link href="/" className={styles.textLink} onNavigate={(event) => {
          event.preventDefault();
          window.location.assign(storeDestination());
        }}>Back to store ↗</Link>
      </div>
      <div className={styles.content}>
        {loading ? <p role="status">Checking your account…</p> : step === "profile" ? profile ? <>
          <h1>Your profile.</h1>
          {profile.image && (
            // eslint-disable-next-line @next/next/no-img-element -- Accepts backend and provider photos as well as older inline photos.
            <img className={styles.profilePhoto} src={profile.image} width={80} height={80} alt="Profile photo" referrerPolicy="no-referrer" />
          )}
          <dl className={styles.details}>
            <div><dt>Full name</dt><dd>{profile.fullName || "—"}</dd></div>
            <div><dt>Email address</dt><dd>{profile.email}</dd></div>
            <div><dt>Gender</dt><dd>{profile.gender || "—"}</dd></div>
            <div><dt>Date of birth</dt><dd>{profile.dob || "—"}</dd></div>
          </dl>
          {!complete(profile) && <button className={styles.primary} onClick={() => setStep("setup")}>Complete your profile</button>}
          <button className={styles.linkButton} disabled={busy} onClick={signOut}>Sign out</button>
        </> : <>
          <h1>Your profile.</h1>
          <button className={styles.linkButton} onClick={() => {
            setError("");
            setLoading(true);
            setRetry((attempt) => attempt + 1);
          }}>Retry loading profile</button>
        </> : step === "setup" ? <>
          <h1>Complete your profile.</h1>
          <p className={styles.intro}>Finish setting up your CHANVOR account.</p>
          <form className={styles.form} onSubmit={saveProfile}>
            <label className={styles.upload}>
              <span className={styles.avatar} style={preview ? { backgroundImage: "url(" + preview + ")" } : undefined}>{!preview && "+"}</span>
              <span>{profile?.image ? "Replace profile photo" : "Profile photo"}<small>JPG, PNG, GIF or WebP · up to 5 MB</small></span>
              <input name="photo" type="file" accept={photoTypes.join(",")} required={!profile?.image} onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                setPreview(validPhoto(file) ? URL.createObjectURL(file) : undefined);
              }} />
            </label>
            <label>Full name<input name="fullName" autoComplete="name" maxLength={120} defaultValue={profile?.fullName} required /></label>
            <div className={styles.fieldRow}>
              <label>Gender<select name="gender" defaultValue={profile?.gender ?? ""} required>
                <option value="" disabled>Select gender</option>
                {genderOptions.map((option) => <option key={option}>{option}</option>)}
              </select></label>
              <label>Date of birth<input name="dateOfBirth" type="date" autoComplete="bday" min="1900-01-01" defaultValue={profile?.dob} required /></label>
            </div>
            <button className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save profile"}<span aria-hidden="true">→</span></button>
          </form>
        </> : step === "otp" ? <>
          <h1>Verify your email.</h1>
          <p className={styles.intro}>Enter the six-digit code sent to <strong>{email}</strong>.</p>
          <form className={styles.form} onSubmit={verifyCode}>
            <label>Verification code<input name="otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} placeholder="000000" required /></label>
            <button className={styles.primary} disabled={busy}>{busy ? "Verifying…" : "Verify code"}<span aria-hidden="true">→</span></button>
          </form>
          <button className={styles.linkButton} disabled={busy} onClick={() => {
            setStep("credentials");
            setError("");
          }}>Change email or request a new code</button>
        </> : <>
          <h1 className={styles.greeting}>{signup ? "Create an account" : "Log in"}</h1>
          <form className={styles.credentials} onSubmit={submitCredentials}>
            <label>Email address<input type="email" name="email" autoComplete="email" placeholder="Enter your email" defaultValue={email} maxLength={254} required /></label>
            <div className={styles.password}>
              <label htmlFor="password">Password</label>
              <input id="password" type={showPassword ? "text" : "password"} name="password"
                placeholder={signup ? "At least 8 characters" : "Enter your password"}
                autoComplete={signup ? "new-password" : "current-password"} minLength={8} maxLength={128} required />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(value => !value)}>
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                  <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                  {showPassword && <path d="M3 3l18 18" />}
                </svg>
              </button>
            </div>
            <button className={styles.primary} disabled={busy}>{busy ? "Please wait…" : signup ? "Send verification code" : "Log in"}</button>
          </form>
          <p className={styles.switchMode}>
            {signup ? "Already have an account? " : "New to CHANVOR? "}
            <Link href={signup ? "/login" : "/signup"} onNavigate={(event) => {
              event.preventDefault();
              window.location.assign(accountPath(signup ? "/login" : "/signup"));
            }}>{signup ? "Log in" : "Create an account"}</Link>
          </p>
          <div className={styles.divider}>Access with</div>
          <fieldset className={styles.googleField} disabled={busy} aria-label="Social sign-in">
            {googleClientId ? <>
              <div ref={googleButton} />
              <Script src="https://accounts.google.com/gsi/client" onReady={renderGoogleButton} onError={() => setError("Google sign-in is currently unavailable.")} />
            </> : <button type="button" disabled title="Google sign-in is unavailable"><span className={styles.googleIcon} />Continue with Google</button>}
            <button type="button" disabled title="Apple sign-in is unavailable"><span className={styles.appleIcon} />Continue with Apple</button>
          </fieldset>
        </>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </div>
    </section>
  </main>;
}
