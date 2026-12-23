"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./dashboard.module.css";

type TaskStatus = "pending" | "in_progress" | "completed";

type ActivityAction =
	| "created"
	| "updated"
	| "completed"
	| "reopened"
	| "deleted";

interface Task {
	id: number;
	title: string;
	description: string | null;
	priority: "low" | "medium" | "high";
	status: TaskStatus;
	due_date: string | null;
	created_at: string;
}

interface Activity {
	id: number;
	task_id: number | null;
	task_title: string;
	action: ActivityAction;
	description: string | null;
	created_at: string;
}

export default function DashboardPage() {
	const router = useRouter();

	const [tasks, setTasks] = useState<Task[]>([]);
	const [activities, setActivities] = useState<Activity[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		let active = true;

		async function fetchDashboardData() {
			try {
				const [taskResponse, activityResponse] =
					await Promise.all([
						fetch("/api/tasks", {
							method: "GET",
							credentials: "include",
						}),
						fetch("/api/activities", {
							method: "GET",
							credentials: "include",
						}),
					]);

				const taskData = await taskResponse.json();
				const activityData = await activityResponse.json();

				if (
					taskResponse.status === 401 ||
					activityResponse.status === 401
				) {
					router.push("/login");
					return;
				}

				if (!taskResponse.ok) {
					throw new Error(
						taskData.message ||
							"Failed to retrieve tasks.",
					);
				}

				if (!activityResponse.ok) {
					throw new Error(
						activityData.message ||
							"Failed to retrieve activities.",
					);
				}

				if (active) {
					setTasks(taskData.tasks as Task[]);
					setActivities(
						activityData.activities as Activity[],
					);
				}
			} catch (err: unknown) {
				if (active) {
					setError(
						err instanceof Error
							? err.message
							: "Something went wrong.",
					);
				}
			} finally {
				if (active) {
					setLoading(false);
				}
			}
		}

		fetchDashboardData();

		return () => {
			active = false;
		};
	}, [router]);

	const totalTasks = tasks.length;

	const pendingTasks = tasks.filter(
		(task) => task.status === "pending",
	).length;

	const inProgressTasks = tasks.filter(
		(task) => task.status === "in_progress",
	).length;

	const completedTasks = tasks.filter(
		(task) => task.status === "completed",
	).length;

	const recentActivities = activities.slice(0, 5);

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
						className={styles.activeLink}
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

					<Link href="/profile" className={styles.navLink}>
						Profile
					</Link>
				</nav>

				<div className={styles.sidebarBottom}>
					<button
						type="button"
						className={styles.logout}
						onClick={async () => {
							await fetch("/api/auth/logout", {
								method: "POST",
								credentials: "include",
							});

							router.push("/login");
						}}
					>
						Log Out
					</button>
				</div>
			</aside>

			{/* Main Content */}
			<main className={styles.main}>
				<header className={styles.header}>
					<div>
						<h1>Dashboard</h1>
						<p>
							Manage your tasks and track your
							productivity.
						</p>
					</div>

					<Link href="/tasks" className={styles.addButton}>
						+ Create Task
					</Link>
				</header>

				{/* Welcome Section */}
				<section className={styles.welcome}>
					<div>
						<h2>Welcome to Task Buddy!</h2>
						<p>
							Stay organized, manage your
							priorities, and make progress toward
							your goals.
						</p>
					</div>
				</section>

				{/* Statistics */}
				<section className={styles.statistics}>
					<div className={styles.statCard}>
						<p>Total Tasks</p>
						<h2>{loading ? "..." : totalTasks}</h2>
					</div>

					<div className={styles.statCard}>
						<p>Pending Tasks</p>
						<h2>{loading ? "..." : pendingTasks}</h2>
					</div>

					<div className={styles.statCard}>
						<p>In Progress</p>
						<h2>{loading ? "..." : inProgressTasks}</h2>
					</div>

					<div className={styles.statCard}>
						<p>Completed Tasks</p>
						<h2>{loading ? "..." : completedTasks}</h2>
					</div>
				</section>

				{error && <p role="alert">{error}</p>}

				{/* Task Overview */}
				<section className={styles.contentGrid}>
					{/* Recent Tasks */}
					<div className={styles.contentCard}>
						<div className={styles.cardHeader}>
							<h3>Recent Tasks</h3>
							<Link href="/tasks">View All</Link>
						</div>

						{loading ? (
							<div className={styles.emptyState}>
								<p>Loading recent tasks...</p>
							</div>
						) : tasks.length === 0 ? (
							<div className={styles.emptyState}>
								<h4>No tasks yet</h4>
								<p>
									Your recently created
									tasks will appear here.
								</p>
							</div>
						) : (
							<div className={styles.taskList}>
								{tasks
									.slice(0, 5)
									.map((task) => (
										<div
											key={task.id}
											className={
												styles.taskItem
											}
										>
											<div>
												<h4>
													{
														task.title
													}
												</h4>
												<p>
													{task.description ||
														"No description"}
												</p>
											</div>

											<span>
												{task.status.replace(
													"_",
													" ",
												)}
											</span>
										</div>
									))}
							</div>
						)}
					</div>

					{/* Upcoming Deadlines */}
					<div className={styles.contentCard}>
						<div className={styles.cardHeader}>
							<h3>Upcoming Deadlines</h3>
						</div>

						{loading ? (
							<div className={styles.emptyState}>
								<p>Loading deadlines...</p>
							</div>
						) : tasks.filter(
								(task) =>
									task.due_date &&
									new Date(
										task.due_date,
									).getTime() >=
										new Date(
											new Date().toDateString(),
										).getTime() &&
									task.status !==
										"completed",
						  ).length === 0 ? (
							<div className={styles.emptyState}>
								<h4>No upcoming deadlines</h4>
								<p>
									Tasks with upcoming due
									dates will appear here.
								</p>
							</div>
						) : (
							<div className={styles.taskList}>
								{tasks
									.filter(
										(task) =>
											task.due_date &&
											new Date(
												task.due_date,
											).getTime() >=
												new Date(
													new Date().toDateString(),
												).getTime() &&
											task.status !==
												"completed",
									)
									.sort(
										(a, b) =>
											new Date(
												a.due_date!,
											).getTime() -
											new Date(
												b.due_date!,
											).getTime(),
									)
									.slice(0, 5)
									.map((task) => (
										<div
											key={task.id}
											className={
												styles.taskItem
											}
										>
											<div>
												<h4>
													{
														task.title
													}
												</h4>
												<p>
													Due:{" "}
													{new Date(
														task.due_date!,
													).toLocaleDateString()}
												</p>
											</div>

											<span>
												{task.status.replace(
													"_",
													" ",
												)}
											</span>
										</div>
									))}
							</div>
						)}
					</div>

					{/* Recent Activity */}
					<div className={styles.contentCard}>
						<div className={styles.cardHeader}>
							<h3>Recent Activity</h3>
							<Link href="/activity">View All</Link>
						</div>

						{loading ? (
							<div className={styles.emptyState}>
								<p>
									Loading recent
									activities...
								</p>
							</div>
						) : recentActivities.length === 0 ? (
							<div className={styles.emptyState}>
								<h4>No recent activities</h4>
								<p>
									Your task activities will
									appear here.
								</p>
							</div>
						) : (
							<div className={styles.taskList}>
								{recentActivities.map(
									(activity) => (
										<div
											key={
												activity.id
											}
											className={
												styles.taskItem
											}
										>
											<div>
												<h4>
													{activity.action
														.charAt(
															0,
														)
														.toUpperCase() +
														activity.action.slice(
															1,
														)}{" "}
													-{" "}
													{
														activity.task_title
													}
												</h4>

												<p>
													{activity.description ||
														"No additional description."}
												</p>

												<small>
													{new Date(
														activity.created_at,
													).toLocaleString()}
												</small>
											</div>
										</div>
									),
								)}
							</div>
						)}
					</div>
				</section>
			</main>
		</div>
	);
}
