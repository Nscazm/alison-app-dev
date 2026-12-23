"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./categories.module.css";

interface Category {
	id: number;
	name: string;
	created_at: string;
}

interface CategoryForm {
	name: string;
}

export default function CategoriesPage() {
	const router = useRouter();

	const [categories, setCategories] = useState<Category[]>([]);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);

	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const [showForm, setShowForm] = useState(false);
	const [editingCategory, setEditingCategory] = useState<number | null>(
		null,
	);

	const [form, setForm] = useState<CategoryForm>({
		name: "",
	});

	// Retrieve categories
	const fetchCategories = useCallback(async (): Promise<Category[]> => {
		const response = await fetch("/api/categories", {
			method: "GET",
			credentials: "include",
		});

		const data = await response.json();

		if (response.status === 401) {
			router.push("/login");
			throw new Error("Unauthorized.");
		}

		if (!response.ok) {
			throw new Error(
				data.message || "Failed to retrieve categories.",
			);
		}

		return data.categories as Category[];
	}, [router]);

	useEffect(() => {
		let active = true;

		fetchCategories()
			.then((loadedCategories) => {
				if (active) {
					setCategories(loadedCategories);
				}
			})
			.catch((err: unknown) => {
				if (active) {
					setError(
						err instanceof Error
							? err.message
							: "Something went wrong.",
					);
				}
			})
			.finally(() => {
				if (active) {
					setLoading(false);
				}
			});

		return () => {
			active = false;
		};
	}, [fetchCategories]);

	// Open create form
	function openCreateForm() {
		setEditingCategory(null);
		setForm({ name: "" });
		setError("");
		setSuccess("");
		setShowForm(true);
	}

	// Open edit form
	function openEditForm(category: Category) {
		setEditingCategory(category.id);
		setForm({ name: category.name });
		setError("");
		setSuccess("");
		setShowForm(true);
	}

	// Close form
	function closeForm() {
		setShowForm(false);
		setEditingCategory(null);
		setForm({ name: "" });
		setError("");
	}

	// Create or update category
	async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();

		setError("");
		setSuccess("");

		const name = form.name.trim();

		if (!name) {
			setError("Category name is required.");
			return;
		}

		if (name.length > 100) {
			setError("Category name cannot exceed 100 characters.");
			return;
		}

		setSaving(true);

		try {
			const isEditing = editingCategory !== null;

			const url = isEditing
				? `/api/categories/${editingCategory}`
				: "/api/categories";

			const response = await fetch(url, {
				method: isEditing ? "PUT" : "POST",
				credentials: "include",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ name }),
			});

			const data = await response.json();

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to save category.",
				);
			}

			const updatedCategories = await fetchCategories();

			setCategories(updatedCategories);

			setSuccess(data.message);
			closeForm();
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Something went wrong.",
			);
		} finally {
			setSaving(false);
		}
	}

	// Delete category
	async function handleDelete(category: Category) {
		const confirmed = window.confirm(
			`Are you sure you want to delete "${category.name}"?`,
		);

		if (!confirmed) return;

		setError("");
		setSuccess("");

		try {
			const response = await fetch(
				`/api/categories/${category.id}`,
				{
					method: "DELETE",
					credentials: "include",
				},
			);

			const data = await response.json();

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to delete category.",
				);
			}

			const updatedCategories = await fetchCategories();

			setCategories(updatedCategories);
			setSuccess("Category deleted successfully.");
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Something went wrong.",
			);
		}
	}

	// Logout
	async function handleLogout() {
		try {
			await fetch("/api/auth/logout", {
				method: "POST",
				credentials: "include",
			});
		} finally {
			router.push("/login");
		}
	}

	return (
		<div className={styles.container}>
			{/* Sidebar */}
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
						className={styles.activeLink}
					>
						Categories
					</Link>

					<Link href="/activity" className={styles.navLink}>
						Activity History
					</Link>

					<Link href="/profile" className={styles.navLink}>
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

			{/* Main Content */}
			<main className={styles.main}>
				<header className={styles.header}>
					<div>
						<h1>Categories</h1>
						<p>
							Organize your tasks by creating and
							managing categories.
						</p>
					</div>

					<button
						type="button"
						className={styles.addButton}
						onClick={openCreateForm}
					>
						+ Create Category
					</button>
				</header>

				{/* Messages */}
				{error && (
					<div className={styles.error} role="alert">
						{error}
					</div>
				)}

				{success && (
					<div className={styles.success} role="status">
						{success}
					</div>
				)}

				{/* Category Statistics */}
				<section className={styles.statistics}>
					<div className={styles.statCard}>
						<p>Total Categories</p>
						<h2>{categories.length}</h2>
					</div>
				</section>

				{/* Category List */}
				<section className={styles.categorySection}>
					<div className={styles.sectionHeader}>
						<h2>Your Categories</h2>
						<p>
							{categories.length} categories
							available
						</p>
					</div>

					{loading ? (
						<div className={styles.emptyState}>
							Loading categories...
						</div>
					) : categories.length === 0 ? (
						<div className={styles.emptyState}>
							<h3>No categories yet</h3>
							<p>
								Create your first category to
								organize your tasks.
							</p>
						</div>
					) : (
						<div className={styles.categoryGrid}>
							{categories.map((category) => (
								<article
									key={category.id}
									className={
										styles.categoryCard
									}
								>
									<div
										className={
											styles.categoryInfo
										}
									>
										<h3>
											{
												category.name
											}
										</h3>
										<p>
											Created:{" "}
											{new Date(
												category.created_at,
											).toLocaleDateString()}
										</p>
									</div>

									<div
										className={
											styles.actions
										}
									>
										<button
											type="button"
											onClick={() =>
												openEditForm(
													category,
												)
											}
										>
											Edit
										</button>

										<button
											type="button"
											onClick={() =>
												handleDelete(
													category,
												)
											}
										>
											Delete
										</button>
									</div>
								</article>
							))}
						</div>
					)}
				</section>
			</main>

			{/* Create / Edit Modal */}
			{showForm && (
				<div className={styles.modalOverlay}>
					<div
						className={styles.modal}
						role="dialog"
						aria-modal="true"
						aria-labelledby="category-form-title"
					>
						<div className={styles.modalHeader}>
							<h2 id="category-form-title">
								{editingCategory !== null
									? "Edit Category"
									: "Create Category"}
							</h2>

							<button
								type="button"
								onClick={closeForm}
								className={styles.closeButton}
								aria-label="Close"
							>
								×
							</button>
						</div>

						<form onSubmit={handleSubmit}>
							<div className={styles.formGroup}>
								<label htmlFor="categoryName">
									Category Name
								</label>

								<input
									id="categoryName"
									type="text"
									placeholder="Enter category name"
									value={form.name}
									maxLength={100}
									onChange={(event) =>
										setForm({
											name: event
												.target
												.value,
										})
									}
									required
								/>
							</div>

							{error && (
								<p className={styles.formError}>
									{error}
								</p>
							)}

							<div className={styles.modalActions}>
								<button
									type="button"
									onClick={closeForm}
									className={
										styles.cancelButton
									}
									disabled={saving}
								>
									Cancel
								</button>

								<button
									type="submit"
									className={
										styles.saveButton
									}
									disabled={saving}
								>
									{saving
										? "Saving..."
										: editingCategory !==
											  null
											? "Save Changes"
											: "Create Category"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
