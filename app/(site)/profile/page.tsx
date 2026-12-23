"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./profile.module.css";

interface UserProfile {
	id: number;
	first_name: string;
	last_name: string;
	email: string;
	created_at: string;
}

interface ProfileForm {
	first_name: string;
	last_name: string;
	email: string;
}

export default function ProfilePage() {
	const router = useRouter();

	const [profile, setProfile] = useState<UserProfile | null>(null);
	const [form, setForm] = useState<ProfileForm>({
		first_name: "",
		last_name: "",
		email: "",
	});

	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [isEditing, setIsEditing] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [passwordForm, setPasswordForm] = useState({
		current_password: "",
		new_password: "",
		confirm_password: "",
	});

	const [changingPassword, setChangingPassword] = useState(false);
	const [passwordError, setPasswordError] = useState("");
	const [passwordSuccess, setPasswordSuccess] = useState("");
	const [showPasswords, setShowPasswords] = useState(false);
	const [showDeleteModal, setShowDeleteModal] = useState(false);
	const [deletePassword, setDeletePassword] = useState("");
	const [deletingAccount, setDeletingAccount] = useState(false);
	const [deleteError, setDeleteError] = useState("");

	useEffect(() => {
		let active = true;

		async function fetchProfile() {
			try {
				const response = await fetch("/api/profile", {
					method: "GET",
					credentials: "include",
				});

				const data = await response.json();

				if (response.status === 401) {
					router.push("/login");
					return;
				}

				if (!response.ok) {
					throw new Error(
						data.message ||
							"Failed to retrieve profile.",
					);
				}

				if (active) {
					setProfile(data.user);
					setForm({
						first_name: data.user.first_name,
						last_name: data.user.last_name,
						email: data.user.email,
					});
				}
			} catch (err) {
				if (active) {
					setError(
						err instanceof Error
							? err.message
							: "An unexpected error occurred.",
					);
				}
			} finally {
				if (active) {
					setLoading(false);
				}
			}
		}

		void fetchProfile();

		return () => {
			active = false;
		};
	}, [router]);

	const handleDeleteAccount = async (
		event: React.FormEvent<HTMLFormElement>,
	) => {
		event.preventDefault();

		if (!deletePassword.trim()) {
			setDeleteError("Please enter your current password.");
			return;
		}

		setDeletingAccount(true);
		setDeleteError("");

		try {
			const response = await fetch("/api/profile/delete", {
				method: "DELETE",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					password: deletePassword,
				}),
			});

			const data = await response.json();

			if (!response.ok) {
				setDeleteError(
					data.message || "Unable to delete your account.",
				);
				return;
			}

			router.push("/login");
			router.refresh();
		} catch {
			setDeleteError("Something went wrong. Please try again.");
		} finally {
			setDeletingAccount(false);
		}
	};

	async function handleChangePassword(
		event: React.FormEvent<HTMLFormElement>,
	) {
		event.preventDefault();

		setPasswordError("");
		setPasswordSuccess("");

		if (
			!passwordForm.current_password ||
			!passwordForm.new_password ||
			!passwordForm.confirm_password
		) {
			setPasswordError("All password fields are required.");
			return;
		}

		if (passwordForm.new_password.length < 8) {
			setPasswordError(
				"New password must contain at least 8 characters.",
			);
			return;
		}

		if (passwordForm.new_password !== passwordForm.confirm_password) {
			setPasswordError("New passwords do not match.");
			return;
		}

		try {
			setChangingPassword(true);

			const response = await fetch("/api/profile/password", {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify(passwordForm),
			});

			const data = await response.json();

			if (response.status === 401) {
				router.push("/login");
				return;
			}

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to change password.",
				);
			}

			setPasswordForm({
				current_password: "",
				new_password: "",
				confirm_password: "",
			});

			setPasswordSuccess(
				"Your password has been changed successfully.",
			);
		} catch (err) {
			setPasswordError(
				err instanceof Error
					? err.message
					: "An unexpected error occurred.",
			);
		} finally {
			setChangingPassword(false);
		}
	}

	async function handleLogout() {
		try {
			const response = await fetch("/api/auth/logout", {
				method: "POST",
				credentials: "include",
			});

			if (!response.ok) {
				throw new Error("Failed to log out.");
			}

			router.replace("/login");
			router.refresh();
		} catch (error) {
			console.error("Logout error:", error);
			setError("Unable to log out. Please try again.");
		}
	}

	function handleEdit() {
		if (!profile) return;

		setForm({
			first_name: profile.first_name,
			last_name: profile.last_name,
			email: profile.email,
		});

		setError("");
		setSuccess("");
		setIsEditing(true);
	}

	function handleCancel() {
		if (!profile) return;

		setForm({
			first_name: profile.first_name,
			last_name: profile.last_name,
			email: profile.email,
		});

		setError("");
		setIsEditing(false);
	}

	function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
		const { name, value } = event.target;

		setForm((previous) => ({
			...previous,
			[name]: value,
		}));
	}

	async function handleSave(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();

		setError("");
		setSuccess("");

		if (
			!form.first_name.trim() ||
			!form.last_name.trim() ||
			!form.email.trim()
		) {
			setError("All profile fields are required.");
			return;
		}

		try {
			setSaving(true);

			const response = await fetch("/api/profile", {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					first_name: form.first_name,
					last_name: form.last_name,
					email: form.email,
				}),
			});

			const data = await response.json();

			if (response.status === 401) {
				router.push("/login");
				return;
			}

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to update profile.",
				);
			}

			if (profile) {
				setProfile({
					...profile,
					first_name: data.user.first_name,
					last_name: data.user.last_name,
					email: data.user.email,
				});
			}

			setForm({
				first_name: data.user.first_name,
				last_name: data.user.last_name,
				email: data.user.email,
			});

			setIsEditing(false);
			setSuccess("Your profile has been updated successfully.");
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "An unexpected error occurred.",
			);
		} finally {
			setSaving(false);
		}
	}

	function formatDate(date: string) {
		return new Date(date).toLocaleDateString("en-US", {
			year: "numeric",
			month: "long",
			day: "numeric",
		});
	}

	return (
		<div className={styles.container}>
			<aside className={styles.sidebar}>
				<div className={styles.logo}>
					<h2>Task Buddy</h2>
				</div>

				<nav className={styles.navigation}>
					<Link
						href="/dashboard"
						className={styles.navLink}
					>
						Dashboard
					</Link>

					<Link href="/tasks" className={styles.navLink}>
						My Tasks
					</Link>

					<Link
						href="/categories"
						className={styles.navLink}
					>
						Categories
					</Link>

					<Link href="/activity" className={styles.navLink}>
						Activity History
					</Link>

					<Link
						href="/profile"
						className={styles.activeLink}
					>
						Profile
					</Link>
				</nav>

				<div className={styles.sidebarBottom}>
					<button
						type="button"
						className={styles.logout}
						onClick={handleLogout}
					>
						Log Out
					</button>
				</div>
			</aside>

			<main className={styles.main}>
				<header className={styles.header}>
					<div>
						<h1>My Profile</h1>
						<p>
							Manage your personal account
							information.
						</p>
					</div>
				</header>

				{loading ? (
					<div className={styles.emptyState}>
						<p>Loading profile...</p>
					</div>
				) : error && !profile ? (
					<div className={styles.error}>
						<p>{error}</p>
					</div>
				) : profile ? (
					<div className={styles.profileContent}>
						{success && (
							<div className={styles.success}>
								<p>{success}</p>
							</div>
						)}

						{error && (
							<div className={styles.error}>
								<p>{error}</p>
							</div>
						)}

						<section className={styles.profileCard}>
							<div className={styles.profileAvatar}>
								{profile.first_name
									.charAt(0)
									.toUpperCase()}
								{profile.last_name
									.charAt(0)
									.toUpperCase()}
							</div>

							<div
								className={
									styles.profileIdentity
								}
							>
								<h2>
									{profile.first_name}{" "}
									{profile.last_name}
								</h2>
								<p>{profile.email}</p>
							</div>
						</section>

						<section className={styles.infoSection}>
							<div className={styles.sectionHeader}>
								<div>
									<h2>
										Account Information
									</h2>
									<p>
										Your registered
										account details.
									</p>
								</div>

								{!isEditing && (
									<button
										type="button"
										className={
											styles.editButton
										}
										onClick={handleEdit}
									>
										Edit Profile
									</button>
								)}
							</div>

							{isEditing ? (
								<form
									className={
										styles.profileForm
									}
									onSubmit={handleSave}
								>
									<div
										className={
											styles.formGroup
										}
									>
										<label htmlFor="first_name">
											First Name
										</label>
										<input
											id="first_name"
											name="first_name"
											type="text"
											value={
												form.first_name
											}
											onChange={
												handleChange
											}
											maxLength={
												100
											}
											required
										/>
									</div>

									<div
										className={
											styles.formGroup
										}
									>
										<label htmlFor="last_name">
											Last Name
										</label>
										<input
											id="last_name"
											name="last_name"
											type="text"
											value={
												form.last_name
											}
											onChange={
												handleChange
											}
											maxLength={
												100
											}
											required
										/>
									</div>

									<div
										className={
											styles.formGroup
										}
									>
										<label htmlFor="email">
											Email Address
										</label>
										<input
											id="email"
											name="email"
											type="email"
											value={
												form.email
											}
											onChange={
												handleChange
											}
											maxLength={
												255
											}
											required
										/>
									</div>

									<div
										className={
											styles.formActions
										}
									>
										<button
											type="submit"
											className={
												styles.saveButton
											}
											disabled={
												saving
											}
										>
											{saving
												? "Saving..."
												: "Save Changes"}
										</button>

										<button
											type="button"
											className={
												styles.cancelButton
											}
											onClick={
												handleCancel
											}
											disabled={
												saving
											}
										>
											Cancel
										</button>
									</div>
								</form>
							) : (
								<div
									className={
										styles.infoGrid
									}
								>
									<div
										className={
											styles.infoItem
										}
									>
										<label>
											First Name
										</label>
										<p>
											{
												profile.first_name
											}
										</p>
									</div>

									<div
										className={
											styles.infoItem
										}
									>
										<label>
											Last Name
										</label>
										<p>
											{
												profile.last_name
											}
										</p>
									</div>

									<div
										className={
											styles.infoItem
										}
									>
										<label>
											Email Address
										</label>
										<p>
											{
												profile.email
											}
										</p>
									</div>

									<div
										className={
											styles.infoItem
										}
									>
										<label>
											Account ID
										</label>
										<p>#{profile.id}</p>
									</div>

									<div
										className={
											styles.infoItem
										}
									>
										<label>
											Account
											Created
										</label>
										<p>
											{formatDate(
												profile.created_at,
											)}
										</p>
									</div>
								</div>
							)}
						</section>
						<section className={styles.infoSection}>
							<div className={styles.sectionHeader}>
								<div>
									<h2>Change Password</h2>
									<p>
										Update your account
										password.
									</p>
								</div>
							</div>

							{passwordSuccess && (
								<div className={styles.success}>
									<p>{passwordSuccess}</p>
								</div>
							)}

							{passwordError && (
								<div className={styles.error}>
									<p>{passwordError}</p>
								</div>
							)}

							<form
								className={styles.profileForm}
								onSubmit={handleChangePassword}
							>
								<div
									className={
										styles.formGroup
									}
								>
									<label htmlFor="current_password">
										Current Password
									</label>

									<input
										id="current_password"
										type={
											showPasswords
												? "text"
												: "password"
										}
										autoComplete="current-password"
										value={
											passwordForm.current_password
										}
										onChange={(event) =>
											setPasswordForm(
												(
													previous,
												) => ({
													...previous,
													current_password:
														event
															.target
															.value,
												}),
											)
										}
										required
									/>
								</div>

								<div
									className={
										styles.formGroup
									}
								>
									<label htmlFor="new_password">
										New Password
									</label>

									<input
										id="new_password"
										type={
											showPasswords
												? "text"
												: "password"
										}
										autoComplete="new-password"
										minLength={8}
										maxLength={72}
										value={
											passwordForm.new_password
										}
										onChange={(event) =>
											setPasswordForm(
												(
													previous,
												) => ({
													...previous,
													new_password:
														event
															.target
															.value,
												}),
											)
										}
										required
									/>
								</div>

								<div
									className={
										styles.formGroup
									}
								>
									<label htmlFor="confirm_password">
										Confirm New Password
									</label>

									<input
										id="confirm_password"
										type={
											showPasswords
												? "text"
												: "password"
										}
										autoComplete="new-password"
										minLength={8}
										maxLength={72}
										value={
											passwordForm.confirm_password
										}
										onChange={(event) =>
											setPasswordForm(
												(
													previous,
												) => ({
													...previous,
													confirm_password:
														event
															.target
															.value,
												}),
											)
										}
										required
									/>
								</div>

								<div
									className={
										styles.passwordOptions
									}
								>
									<label>
										<input
											type="checkbox"
											checked={
												showPasswords
											}
											onChange={(
												event,
											) =>
												setShowPasswords(
													event
														.target
														.checked,
												)
											}
										/>
										Show passwords
									</label>
								</div>

								<div
									className={
										styles.formActions
									}
								>
									<button
										type="submit"
										className={
											styles.saveButton
										}
										disabled={
											changingPassword
										}
									>
										{changingPassword
											? "Changing Password..."
											: "Change Password"}
									</button>
								</div>
							</form>
						</section>
						<section className={styles.infoSection}>
							<div className={styles.sectionHeader}>
								<h2>Delete Account</h2>
							</div>

							<p>
								Permanently delete your account
								and all associated data. This
								action cannot be undone.
							</p>

							<button
								type="button"
								className={styles.deleteButton}
								onClick={() => {
									setDeleteError("");
									setDeletePassword("");
									setShowDeleteModal(true);
								}}
							>
								Delete Account
							</button>
						</section>
					</div>
				) : (
					<div className={styles.emptyState}>
						<h3>Profile Not Found</h3>
						<p>
							We could not retrieve your account
							information.
						</p>
					</div>
				)}
			</main>
			{showDeleteModal && (
				<div className={styles.modalOverlay}>
					<div
						className={styles.modal}
						role="dialog"
						aria-modal="true"
						aria-labelledby="deleteModalTitle"
					>
						<h2 id="deleteModalTitle">
							Confirm Account Deletion
						</h2>

						<p>
							Are you sure you want to permanently
							delete your account? All your tasks,
							categories, and activity history will
							be deleted. This action cannot be
							undone.
						</p>

						<form onSubmit={handleDeleteAccount}>
							<div className={styles.formGroup}>
								<label htmlFor="deletePassword">
									Enter your current
									password
								</label>

								<input
									id="deletePassword"
									type="password"
									value={deletePassword}
									onChange={(event) =>
										setDeletePassword(
											event.target
												.value,
										)
									}
									placeholder="Current password"
									required
								/>
							</div>

							{deleteError && (
								<p className={styles.error}>
									{deleteError}
								</p>
							)}

							<div className={styles.formActions}>
								<button
									type="button"
									className={
										styles.cancelButton
									}
									onClick={() => {
										setShowDeleteModal(
											false,
										);
										setDeletePassword(
											"",
										);
										setDeleteError("");
									}}
									disabled={deletingAccount}
								>
									Cancel
								</button>

								<button
									type="submit"
									className={
										styles.deleteButton
									}
									disabled={deletingAccount}
								>
									{deletingAccount
										? "Deleting..."
										: "Permanently Delete"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
