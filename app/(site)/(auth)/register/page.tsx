"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./register.module.css";

export default function RegisterPage() {
	const router = useRouter();

	const [firstName, setFirstName] = useState("");
	const [lastName, setLastName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");

	const [showPassword, setShowPassword] = useState(false);
	const [showConfirmPassword, setShowConfirmPassword] = useState(false);

	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();

		setError("");
		setSuccess("");

		if (password !== confirmPassword) {
			setError("Passwords do not match.");
			return;
		}

		if (password.length < 8) {
			setError("Password must be at least 8 characters.");
			return;
		}

		setLoading(true);

		try {
			const response = await fetch("/api/auth/register", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					firstName,
					lastName,
					email,
					password,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				setError(data.message || "Registration failed.");
				return;
			}

			setSuccess(
				"Account created successfully! Redirecting to login...",
			);

			setTimeout(() => {
				router.push("/login");
			}, 1500);
		} catch {
			setError("Unable to connect to the server.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<main className={styles.container}>
			<div className={styles.card}>
				<div className={styles.header}>
					<h1>Task Buddy</h1>

					<h2>Create an Account</h2>

					<p>
						Start organizing your tasks and achieving
						your goals.
					</p>
				</div>

				<form onSubmit={handleRegister}>
					{error && (
						<div className={styles.error}>{error}</div>
					)}

					{success && (
						<div className={styles.success}>
							{success}
						</div>
					)}

					<div className={styles.nameGroup}>
						<div className={styles.formGroup}>
							<label htmlFor="firstName">
								First Name
							</label>

							<input
								id="firstName"
								type="text"
								placeholder="First name"
								value={firstName}
								onChange={(e) =>
									setFirstName(
										e.target.value,
									)
								}
								required
							/>
						</div>

						<div className={styles.formGroup}>
							<label htmlFor="lastName">
								Last Name
							</label>

							<input
								id="lastName"
								type="text"
								placeholder="Last name"
								value={lastName}
								onChange={(e) =>
									setLastName(
										e.target.value,
									)
								}
								required
							/>
						</div>
					</div>

					<div className={styles.formGroup}>
						<label htmlFor="email">Email Address</label>

						<input
							id="email"
							type="email"
							placeholder="Enter your email"
							value={email}
							onChange={(e) =>
								setEmail(e.target.value)
							}
							required
						/>
					</div>

					<div className={styles.formGroup}>
						<label htmlFor="password">Password</label>

						<div className={styles.passwordWrapper}>
							<input
								id="password"
								type={
									showPassword
										? "text"
										: "password"
								}
								placeholder="Create a password"
								value={password}
								onChange={(e) =>
									setPassword(
										e.target.value,
									)
								}
								required
								minLength={8}
							/>

							<button
								type="button"
								className={
									styles.togglePassword
								}
								onClick={() =>
									setShowPassword(
										!showPassword,
									)
								}
							>
								{showPassword ? "Hide" : "Show"}
							</button>
						</div>
					</div>

					<div className={styles.formGroup}>
						<label htmlFor="confirmPassword">
							Confirm Password
						</label>

						<div className={styles.passwordWrapper}>
							<input
								id="confirmPassword"
								type={
									showConfirmPassword
										? "text"
										: "password"
								}
								placeholder="Confirm your password"
								value={confirmPassword}
								onChange={(e) =>
									setConfirmPassword(
										e.target.value,
									)
								}
								required
								minLength={8}
							/>

							<button
								type="button"
								className={
									styles.togglePassword
								}
								onClick={() =>
									setShowConfirmPassword(
										!showConfirmPassword,
									)
								}
							>
								{showConfirmPassword
									? "Hide"
									: "Show"}
							</button>
						</div>
					</div>

					<button
						type="submit"
						className={styles.submitButton}
						disabled={loading}
					>
						{loading
							? "Creating Account..."
							: "Create Account"}
					</button>
				</form>

				<div className={styles.footer}>
					<p>
						Already have an account?{" "}
						<Link href="/login">Sign In</Link>
					</p>
				</div>
			</div>
		</main>
	);
}
