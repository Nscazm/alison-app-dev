"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./activity.module.css";

type ActivityAction =
	| "created"
	| "updated"
	| "completed"
	| "reopened"
	| "deleted";

interface Activity {
	id: number;
	task_id: number | null;
	task_title: string;
	action: ActivityAction;
	description: string | null;
	created_at: string;
}

type DateFilter = "all" | "today" | "7days" | "30days";

export default function ActivityPage() {
	const router = useRouter();

	const [activities, setActivities] = useState<Activity[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [filter, setFilter] = useState("all");
	const [dateFilter, setDateFilter] = useState<DateFilter>("all");
	const [currentPage, setCurrentPage] = useState(1);
	const [searchTerm, setSearchTerm] = useState("");

	const ACTIVITIES_PER_PAGE = 10;

	const fetchActivities = useCallback(async () => {
		const response = await fetch("/api/activities", {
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
				data.message || "Failed to retrieve activities.",
			);
		}

		return data.activities as Activity[];
	}, [router]);

	useEffect(() => {
		let active = true;

		fetchActivities()
			.then((loadedActivities) => {
				if (active) {
					setActivities(loadedActivities);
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
	}, [fetchActivities]);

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

	function getActionLabel(action: ActivityAction) {
		const labels: Record<ActivityAction, string> = {
			created: "Created",
			updated: "Updated",
			completed: "Completed",
			reopened: "Reopened",
			deleted: "Deleted",
		};

		return labels[action];
	}

	// Filter activities by action and date
	const filteredActivities = activities.filter((activity) => {
		const matchesSearch =
			activity.task_title
				.toLowerCase()
				.includes(searchTerm.toLowerCase()) ||
			(activity.description ?? "")
				.toLowerCase()
				.includes(searchTerm.toLowerCase());
		const matchesAction =
			filter === "all" || activity.action === filter;

		const activityDate = new Date(activity.created_at);
		const now = new Date();

		let matchesDate = true;

		if (dateFilter === "today") {
			const startOfToday = new Date(
				now.getFullYear(),
				now.getMonth(),
				now.getDate(),
			);

			const startOfTomorrow = new Date(
				now.getFullYear(),
				now.getMonth(),
				now.getDate() + 1,
			);

			matchesDate =
				activityDate >= startOfToday &&
				activityDate < startOfTomorrow;
		} else if (dateFilter === "7days") {
			const sevenDaysAgo = new Date(now);
			sevenDaysAgo.setDate(now.getDate() - 7);

			matchesDate = activityDate >= sevenDaysAgo;
		} else if (dateFilter === "30days") {
			const thirtyDaysAgo = new Date(now);
			thirtyDaysAgo.setDate(now.getDate() - 30);

			matchesDate = activityDate >= thirtyDaysAgo;
		}

		return matchesAction && matchesDate && matchesSearch;
	});

	// Pagination
	const totalPages = Math.ceil(
		filteredActivities.length / ACTIVITIES_PER_PAGE,
	);

	const paginatedActivities = filteredActivities.slice(
		(currentPage - 1) * ACTIVITIES_PER_PAGE,
		currentPage * ACTIVITIES_PER_PAGE,
	);

	const completedCount = activities.filter(
		(activity) => activity.action === "completed",
	).length;

	const createdCount = activities.filter(
		(activity) => activity.action === "created",
	).length;

	const deletedCount = activities.filter(
		(activity) => activity.action === "deleted",
	).length;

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
						className={styles.navLink}
					>
						Categories
					</Link>

					<Link
						href="/activity"
						className={styles.activeLink}
					>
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
						<h1>Activity History</h1>
						<p>
							Track your recent actions and task
							updates.
						</p>
					</div>
				</header>

				{error && (
					<div className={styles.error} role="alert">
						{error}
					</div>
				)}

				{/* Statistics */}
				<section className={styles.statistics}>
					<article className={styles.statCard}>
						<p>Total Activities</p>
						<h2>{activities.length}</h2>
					</article>

					<article className={styles.statCard}>
						<p>Tasks Created</p>
						<h2>{createdCount}</h2>
					</article>

					<article className={styles.statCard}>
						<p>Tasks Completed</p>
						<h2>{completedCount}</h2>
					</article>

					<article className={styles.statCard}>
						<p>Tasks Deleted</p>
						<h2>{deletedCount}</h2>
					</article>
				</section>

				{/* Activity History */}
				<section className={styles.activitySection}>
					<div className={styles.sectionHeader}>
						<div>
							<h2>Recent Activities</h2>
							<p>
								{filteredActivities.length}{" "}
								activities found
							</p>
						</div>

						<div className={styles.filters}>
							<input
								type="text"
								placeholder="Search activities..."
								value={searchTerm}
								onChange={(event) => {
									setSearchTerm(
										event.target.value,
									);
									setCurrentPage(1);
								}}
							/>
							<select
								value={filter}
								onChange={(event) => {
									setFilter(
										event.target.value,
									);
									setCurrentPage(1);
								}}
								aria-label="Filter activities"
							>
								<option value="all">
									All Activities
								</option>
								<option value="created">
									Created
								</option>
								<option value="updated">
									Updated
								</option>
								<option value="completed">
									Completed
								</option>
								<option value="reopened">
									Reopened
								</option>
								<option value="deleted">
									Deleted
								</option>
							</select>

							<select
								value={dateFilter}
								onChange={(event) => {
									setDateFilter(
										event.target
											.value as DateFilter,
									);
									setCurrentPage(1);
								}}
								aria-label="Filter activities by date"
							>
								<option value="all">
									All Time
								</option>
								<option value="today">
									Today
								</option>
								<option value="7days">
									Last 7 Days
								</option>
								<option value="30days">
									Last 30 Days
								</option>
							</select>
						</div>
					</div>

					{loading ? (
						<div className={styles.emptyState}>
							Loading activities...
						</div>
					) : filteredActivities.length === 0 ? (
						<div className={styles.emptyState}>
							<h3>No activities found</h3>
							<p>
								Your task activities will appear
								here.
							</p>
						</div>
					) : (
						<>
							<div className={styles.activityList}>
								{paginatedActivities.map(
									(activity) => (
										<article
											key={
												activity.id
											}
											className={
												styles.activityCard
											}
										>
											<div
												className={
													styles.activityInfo
												}
											>
												<span
													className={
														styles.action
													}
												>
													{getActionLabel(
														activity.action,
													)}
												</span>

												<h3>
													{
														activity.task_title
													}
												</h3>

												<p>
													{activity.description ||
														"No additional description."}
												</p>

												<time>
													{new Date(
														activity.created_at,
													).toLocaleString()}
												</time>
											</div>
										</article>
									),
								)}
							</div>

							{/* Pagination */}
							{totalPages > 1 && (
								<div
									className={
										styles.pagination
									}
								>
									<button
										type="button"
										disabled={
											currentPage ===
											1
										}
										onClick={() =>
											setCurrentPage(
												(
													page,
												) =>
													page -
													1,
											)
										}
									>
										Previous
									</button>

									<span>
										Page {currentPage}{" "}
										of {totalPages}
									</span>

									<button
										type="button"
										disabled={
											currentPage ===
											totalPages
										}
										onClick={() =>
											setCurrentPage(
												(
													page,
												) =>
													page +
													1,
											)
										}
									>
										Next
									</button>
								</div>
							)}
						</>
					)}
				</section>
			</main>
		</div>
	);
}
