"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./login.module.css";

export default function LoginPage() {
	const router = useRouter();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");

	const [showPassword, setShowPassword] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();

		setError("");
		setLoading(true);

		try {
			const response = await fetch("/api/auth/login", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					email,
					password,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				setError(data.message || "Login failed.");
				return;
			}

			router.push("/dashboard");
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

					<p>Welcome back!</p>

					<span>
						Sign in to manage your tasks and goals.
					</span>
				</div>

				<form onSubmit={handleLogin}>
					{error && (
						<div className={styles.error}>{error}</div>
					)}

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
								placeholder="Enter your password"
								value={password}
								onChange={(e) =>
									setPassword(
										e.target.value,
									)
								}
								required
							/>

							<button
								type="button"
								onClick={() =>
									setShowPassword(
										!showPassword,
									)
								}
								className={
									styles.togglePassword
								}
							>
								{showPassword ? "Hide" : "Show"}
							</button>
						</div>
					</div>

					<button
						type="submit"
						className={styles.submitButton}
						disabled={loading}
					>
						{loading ? "Signing in..." : "Sign In"}
					</button>
				</form>

				<div className={styles.footer}>
					<p>
						Don`t have an account?{" "}
						<Link href="/register">
							Create an account
						</Link>
					</p>
				</div>
			</div>
		</main>
	);
}
