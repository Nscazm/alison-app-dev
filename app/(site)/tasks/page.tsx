"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./tasks.module.css";

type Priority = "low" | "medium" | "high";
type Status = "pending" | "in_progress" | "completed";

interface Task {
	id: number;
	category_id: number | null;
	category_name: string | null;
	title: string;
	description: string | null;
	priority: Priority;
	status: Status;
	due_date: string | null;
	created_at: string;
}

interface Category {
	id: number;
	name: string;
	created_at: string;
}

interface TaskForm {
	title: string;
	description: string;
	category_id: string;
	priority: Priority;
	status: Status;
	due_date: string;
}

const initialForm: TaskForm = {
	title: "",
	description: "",
	category_id: "",
	priority: "medium",
	status: "pending",
	due_date: "",
};

export default function TasksPage() {
	const router = useRouter();

	const [tasks, setTasks] = useState<Task[]>([]);
	const [categories, setCategories] = useState<Category[]>([]);
	const [form, setForm] = useState<TaskForm>(initialForm);
	const [editingTask, setEditingTask] = useState<number | null>(null);

	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const [showForm, setShowForm] = useState(false);
	const [search, setSearch] = useState("");
	const [filterStatus, setFilterStatus] = useState("all");
	const [filterCategory, setFilterCategory] = useState("all");
	const [sortBy, setSortBy] = useState("newest");

	// Retrieve tasks belonging to the authenticated user.
	const fetchTasks = useCallback(async (): Promise<Task[]> => {
		const response = await fetch("/api/tasks", {
			method: "GET",
			credentials: "include",
		});

		const data = await response.json();

		if (response.status === 401) {
			router.push("/login");
			throw new Error("Unauthorized. Please log in.");
		}

		if (!response.ok) {
			throw new Error(data.message || "Failed to retrieve tasks.");
		}

		return data.tasks as Task[];
	}, [router]);

	// Retrieve categories belonging to the authenticated user.
	const fetchCategories = useCallback(async (): Promise<Category[]> => {
		const response = await fetch("/api/categories", {
			method: "GET",
			credentials: "include",
		});

		const data = await response.json();

		if (response.status === 401) {
			router.push("/login");
			throw new Error("Unauthorized. Please log in.");
		}

		if (!response.ok) {
			throw new Error(
				data.message || "Failed to retrieve categories.",
			);
		}

		return data.categories as Category[];
	}, [router]);

	// Load tasks and categories when the page opens.
	useEffect(() => {
		let ignore = false;

		Promise.all([fetchTasks(), fetchCategories()])
			.then(([loadedTasks, loadedCategories]) => {
				if (!ignore) {
					setTasks(loadedTasks);
					setCategories(loadedCategories);
					setError("");
				}
			})
			.catch((err: unknown) => {
				if (!ignore) {
					setError(
						err instanceof Error
							? err.message
							: "Something went wrong.",
					);
				}
			})
			.finally(() => {
				if (!ignore) {
					setLoading(false);
				}
			});

		return () => {
			ignore = true;
		};
	}, [fetchTasks, fetchCategories]);

	// Open the create task form.
	function openCreateForm() {
		setEditingTask(null);
		setForm(initialForm);
		setError("");
		setSuccess("");
		setShowForm(true);
	}

	// Open the update task form with existing task information.
	function openEditForm(task: Task) {
		setEditingTask(task.id);

		setForm({
			title: task.title,
			description: task.description ?? "",
			category_id: task.category_id ? String(task.category_id) : "",
			priority: task.priority,
			status: task.status,
			due_date: task.due_date
				? new Date(task.due_date).toISOString().slice(0, 16)
				: "",
		});

		setError("");
		setSuccess("");
		setShowForm(true);
	}

	// Close and reset the form.
	function closeForm() {
		setShowForm(false);
		setEditingTask(null);
		setForm(initialForm);
		setError("");
	}

	// Create or update a task.
	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();

		setSaving(true);
		setError("");
		setSuccess("");

		try {
			const endpoint = editingTask
				? `/api/tasks/${editingTask}`
				: "/api/tasks";

			const method = editingTask ? "PUT" : "POST";

			const response = await fetch(endpoint, {
				method,
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					title: form.title,
					description: form.description,
					category_id: form.category_id
						? Number(form.category_id)
						: null,
					priority: form.priority,
					status: form.status,
					due_date: form.due_date
						? new Date(form.due_date).toISOString()
						: null,
				}),
			});

			const data = await response.json();

			if (response.status === 401) {
				router.push("/login");
				return;
			}

			if (!response.ok) {
				throw new Error(data.message || "Failed to save task.");
			}

			const updatedTasks = await fetchTasks();

			setTasks(updatedTasks);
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

	// Delete a task.
	async function handleDelete(taskId: number) {
		const confirmed = window.confirm(
			"Are you sure you want to delete this task?",
		);

		if (!confirmed) return;

		try {
			setError("");
			setSuccess("");

			const response = await fetch(`/api/tasks/${taskId}`, {
				method: "DELETE",
				credentials: "include",
			});

			const data = await response.json();

			if (response.status === 401) {
				router.push("/login");
				return;
			}

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to delete task.",
				);
			}

			const updatedTasks = await fetchTasks();

			setTasks(updatedTasks);
			setSuccess(data.message);
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Something went wrong.",
			);
		}
	}

	async function toggleTaskCompletion(task: Task) {
		const newStatus: Status =
			task.status === "completed" ? "pending" : "completed";

		try {
			setError("");
			setSuccess("");

			const response = await fetch(`/api/tasks/${task.id}`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include",
				body: JSON.stringify({
					title: task.title,
					description: task.description,
					category_id: task.category_id,
					priority: task.priority,
					status: newStatus,
					due_date: task.due_date,
				}),
			});

			const data = await response.json();

			if (response.status === 401) {
				router.push("/login");
				return;
			}

			if (!response.ok) {
				throw new Error(
					data.message || "Failed to update task status.",
				);
			}

			const updatedTasks = await fetchTasks();

			setTasks(updatedTasks);
			setSuccess(
				newStatus === "completed"
					? "Task marked as completed."
					: "Task moved back to pending.",
			);
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "Something went wrong.",
			);
		}
	}

	// Log out the current user.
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

	function getStatusLabel(status: Status) {
		switch (status) {
			case "pending":
				return "Pending";
			case "in_progress":
				return "In Progress";
			case "completed":
				return "Completed";
		}
	}

	// Search and filter tasks.
	const filteredTasks = tasks.filter((task) => {
		const matchesSearch =
			task.title.toLowerCase().includes(search.toLowerCase()) ||
			(task.description ?? "")
				.toLowerCase()
				.includes(search.toLowerCase()) ||
			(task.category_name ?? "")
				.toLowerCase()
				.includes(search.toLowerCase());

		const matchesStatus =
			filterStatus === "all" || task.status === filterStatus;

		const matchesCategory =
			filterCategory === "all" ||
			String(task.category_id) === filterCategory;

		return matchesSearch && matchesStatus && matchesCategory;
	});

	const sortedTasks = [...filteredTasks].sort((a, b) => {
		switch (sortBy) {
			case "oldest":
				return (
					new Date(a.created_at).getTime() -
					new Date(b.created_at).getTime()
				);

			case "priority_high":
				return (
					{ high: 3, medium: 2, low: 1 }[b.priority] -
					{ high: 3, medium: 2, low: 1 }[a.priority]
				);

			case "priority_low":
				return (
					{ high: 3, medium: 2, low: 1 }[a.priority] -
					{ high: 3, medium: 2, low: 1 }[b.priority]
				);

			case "due_earliest":
				return (
					(a.due_date
						? new Date(a.due_date).getTime()
						: Number.MAX_SAFE_INTEGER) -
					(b.due_date
						? new Date(b.due_date).getTime()
						: Number.MAX_SAFE_INTEGER)
				);

			case "due_latest":
				return (
					(b.due_date
						? new Date(b.due_date).getTime()
						: Number.MIN_SAFE_INTEGER) -
					(a.due_date
						? new Date(a.due_date).getTime()
						: Number.MIN_SAFE_INTEGER)
				);

			case "newest":
			default:
				return (
					new Date(b.created_at).getTime() -
					new Date(a.created_at).getTime()
				);
		}
	});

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

					<Link href="/tasks" className={styles.activeLink}>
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
					<Link href="/profile" className={styles.navLink}>
						Profile
					</Link>
				</nav>

				<button
					className={styles.logout}
					onClick={handleLogout}
				>
					Log Out
				</button>
			</aside>

			{/* Main Content */}
			<main className={styles.main}>
				<header className={styles.header}>
					<div>
						<h1>My Tasks</h1>
						<p>
							Create, organize, and manage your
							tasks.
						</p>
					</div>

					<button
						className={styles.addButton}
						onClick={openCreateForm}
					>
						+ Create Task
					</button>
				</header>

				{/* Statistics */}
				<section className={styles.statistics}>
					<div className={styles.statCard}>
						<p>Total Tasks</p>
						<h2>{tasks.length}</h2>
					</div>

					<div className={styles.statCard}>
						<p>Pending</p>
						<h2>
							{
								tasks.filter(
									(task) =>
										task.status ===
										"pending",
								).length
							}
						</h2>
					</div>

					<div className={styles.statCard}>
						<p>In Progress</p>
						<h2>
							{
								tasks.filter(
									(task) =>
										task.status ===
										"in_progress",
								).length
							}
						</h2>
					</div>

					<div className={styles.statCard}>
						<p>Completed</p>
						<h2>
							{
								tasks.filter(
									(task) =>
										task.status ===
										"completed",
								).length
							}
						</h2>
					</div>
				</section>

				{/* Feedback */}
				{error && <div className={styles.error}>{error}</div>}
				{success && (
					<div className={styles.success}>{success}</div>
				)}

				{/* Filters */}
				<section className={styles.filters}>
					<input
						type="text"
						placeholder="Search tasks..."
						value={search}
						onChange={(event) =>
							setSearch(event.target.value)
						}
					/>

					<select
						value={filterStatus}
						onChange={(event) =>
							setFilterStatus(event.target.value)
						}
					>
						<option value="all">All Tasks</option>
						<option value="pending">Pending</option>
						<option value="in_progress">
							In Progress
						</option>
						<option value="completed">Completed</option>
					</select>

					<select
						value={filterCategory}
						onChange={(event) =>
							setFilterCategory(event.target.value)
						}
					>
						<option value="all">All Categories</option>

						{categories.map((category) => (
							<option
								key={category.id}
								value={String(category.id)}
							>
								{category.name}
							</option>
						))}
					</select>
					<select
						value={sortBy}
						onChange={(event) =>
							setSortBy(event.target.value)
						}
					>
						<option value="newest">Newest First</option>
						<option value="oldest">Oldest First</option>
						<option value="priority_high">
							Highest Priority
						</option>
						<option value="priority_low">
							Lowest Priority
						</option>
						<option value="due_earliest">
							Earliest Due Date
						</option>
						<option value="due_latest">
							Latest Due Date
						</option>
					</select>
				</section>

				{/* Task List */}
				<section className={styles.taskSection}>
					<div className={styles.sectionHeader}>
						<h2>Task List</h2>
						<p>{filteredTasks.length} task(s) found</p>
					</div>

					{loading ? (
						<div className={styles.emptyState}>
							<p>Loading tasks...</p>
						</div>
					) : filteredTasks.length === 0 ? (
						<div className={styles.emptyState}>
							<h3>No tasks found</h3>
							<p>
								Create a task or change your
								search filters.
							</p>
						</div>
					) : (
						<div className={styles.taskList}>
							{sortedTasks.map((task) => (
								<article
									key={task.id}
									className={
										styles.taskCard
									}
								>
									<div
										className={
											styles.taskInfo
										}
									>
										<div
											className={
												styles.taskTitle
											}
										>
											<h3>
												{
													task.title
												}
											</h3>

											<span
												className={`${styles.status} ${
													styles[
														task
															.status
													]
												}`}
											>
												{getStatusLabel(
													task.status,
												)}
											</span>
										</div>

										<p>
											{task.description ||
												"No description provided."}
										</p>

										{task.category_name && (
											<p
												className={
													styles.taskCategory
												}
											>
												Category:{" "}
												{
													task.category_name
												}
											</p>
										)}

										<div
											className={
												styles.taskMeta
											}
										>
											<span>
												Priority:{" "}
												{
													task.priority
												}
											</span>

											<span>
												Due
												Date:{" "}
												{task.due_date
													? new Date(
															task.due_date,
														).toLocaleString()
													: "Not set"}
											</span>
										</div>
									</div>

									<div
										className={
											styles.taskActions
										}
									>
										<button
											onClick={() =>
												toggleTaskCompletion(
													task,
												)
											}
											disabled={
												task.status ===
												"completed"
											}
										>
											{task.status ===
											"completed"
												? "Completed"
												: "Mark Complete"}
										</button>

										<button
											onClick={() =>
												openEditForm(
													task,
												)
											}
										>
											Edit
										</button>

										<button
											onClick={() =>
												handleDelete(
													task.id,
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

			{/* Create / Update Modal */}
			{showForm && (
				<div className={styles.modalOverlay}>
					<div className={styles.modal}>
						<div className={styles.modalHeader}>
							<h2>
								{editingTask
									? "Update Task"
									: "Create Task"}
							</h2>

							<button onClick={closeForm}>×</button>
						</div>

						<form onSubmit={handleSubmit}>
							<label htmlFor="title">
								Task Title
							</label>
							<input
								id="title"
								type="text"
								maxLength={255}
								value={form.title}
								onChange={(event) =>
									setForm({
										...form,
										title: event.target
											.value,
									})
								}
								placeholder="Enter task title"
								required
							/>

							<label htmlFor="description">
								Description
							</label>
							<textarea
								id="description"
								value={form.description}
								onChange={(event) =>
									setForm({
										...form,
										description:
											event.target
												.value,
									})
								}
								placeholder="Describe your task"
								rows={4}
							/>

							<label htmlFor="category_id">
								Category
							</label>
							<select
								id="category_id"
								value={form.category_id}
								onChange={(event) =>
									setForm({
										...form,
										category_id:
											event.target
												.value,
									})
								}
							>
								<option value="">
									No Category
								</option>

								{categories.map((category) => (
									<option
										key={category.id}
										value={category.id}
									>
										{category.name}
									</option>
								))}
							</select>

							<label htmlFor="priority">
								Priority
							</label>
							<select
								id="priority"
								value={form.priority}
								onChange={(event) =>
									setForm({
										...form,
										priority: event
											.target
											.value as Priority,
									})
								}
							>
								<option value="low">Low</option>
								<option value="medium">
									Medium
								</option>
								<option value="high">
									High
								</option>
							</select>

							<label htmlFor="status">Status</label>
							<select
								id="status"
								value={form.status}
								onChange={(event) =>
									setForm({
										...form,
										status: event.target
											.value as Status,
									})
								}
							>
								<option value="pending">
									Pending
								</option>
								<option value="in_progress">
									In Progress
								</option>
								<option value="completed">
									Completed
								</option>
							</select>

							<label htmlFor="due_date">
								Due Date
							</label>
							<input
								id="due_date"
								type="datetime-local"
								value={form.due_date}
								onChange={(event) =>
									setForm({
										...form,
										due_date: event
											.target.value,
									})
								}
							/>

							{error && (
								<div className={styles.error}>
									{error}
								</div>
							)}

							<div className={styles.modalActions}>
								<button
									type="button"
									onClick={closeForm}
									disabled={saving}
								>
									Cancel
								</button>

								<button
									type="submit"
									disabled={saving}
								>
									{saving
										? "Saving..."
										: editingTask
											? "Update Task"
											: "Create Task"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
