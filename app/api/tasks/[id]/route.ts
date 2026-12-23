import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { logTaskActivity } from "@/lib/activity";

interface Task extends RowDataPacket {
	id: number;
	user_id: number;
	category_id: number | null;
	title: string;
	description: string | null;
	priority: "low" | "medium" | "high";
	status: "pending" | "in_progress" | "completed";
	due_date: Date | null;
}

type Priority = "low" | "medium" | "high";

type Status = "pending" | "in_progress" | "completed";

interface RouteContext {
	params: Promise<{ id: string }>;
}

async function getTaskId(context: RouteContext): Promise<number | null> {
	const { id } = await context.params;
	const taskId = Number(id);

	if (!Number.isInteger(taskId) || taskId <= 0) {
		return null;
	}

	return taskId;
}

// UPDATE TASK
export async function PUT(request: NextRequest, context: RouteContext) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const taskId = await getTaskId(context);

		if (!taskId) {
			return NextResponse.json(
				{ message: "Invalid task ID." },
				{ status: 400 },
			);
		}

		const [existingTasks] = await db.execute<Task[]>(
			"SELECT * FROM tasks WHERE id = ? AND user_id = ?",
			[taskId, user.id],
		);

		if (existingTasks.length === 0) {
			return NextResponse.json(
				{ message: "Task not found." },
				{ status: 404 },
			);
		}

		const body: unknown = await request.json();

		if (
			typeof body !== "object" ||
			body === null ||
			Array.isArray(body)
		) {
			return NextResponse.json(
				{ message: "Invalid request body." },
				{ status: 400 },
			);
		}

		const data = body as Record<string, unknown>;
		const existingTask = existingTasks[0];

		const title = data.title ?? existingTask.title;
		const description = data.description ?? existingTask.description;
		const categoryId = data.category_id ?? existingTask.category_id;
		const priority = data.priority ?? existingTask.priority;
		const status = data.status ?? existingTask.status;
		const dueDate = data.due_date ?? existingTask.due_date;

		if (
			typeof title !== "string" ||
			!title.trim() ||
			title.trim().length > 255
		) {
			return NextResponse.json(
				{ message: "Invalid task title." },
				{ status: 400 },
			);
		}

		if (description !== null && typeof description !== "string") {
			return NextResponse.json(
				{ message: "Invalid task description." },
				{ status: 400 },
			);
		}

		const validPriorities: Priority[] = ["low", "medium", "high"];

		const validStatuses: Status[] = [
			"pending",
			"in_progress",
			"completed",
		];

		if (
			typeof priority !== "string" ||
			!validPriorities.includes(priority as Priority)
		) {
			return NextResponse.json(
				{ message: "Invalid task priority." },
				{ status: 400 },
			);
		}

		if (
			typeof status !== "string" ||
			!validStatuses.includes(status as Status)
		) {
			return NextResponse.json(
				{ message: "Invalid task status." },
				{ status: 400 },
			);
		}

		const validatedPriority = priority as Priority;
		const validatedStatus = status as Status;
		let validatedCategoryId: number | null = null;

		if (categoryId !== null) {
			if (
				typeof categoryId !== "number" ||
				!Number.isInteger(categoryId) ||
				categoryId <= 0
			) {
				return NextResponse.json(
					{ message: "Invalid category ID." },
					{ status: 400 },
				);
			}

			const [categories] = await db.execute<RowDataPacket[]>(
				"SELECT id FROM categories WHERE id = ? AND user_id = ?",
				[categoryId, user.id],
			);

			if (categories.length === 0) {
				return NextResponse.json(
					{ message: "Category not found." },
					{ status: 404 },
				);
			}

			validatedCategoryId = categoryId;
		}

		let validatedDueDate: Date | null = null;

		if (dueDate !== null && dueDate !== "") {
			if (
				typeof dueDate !== "string" ||
				Number.isNaN(Date.parse(dueDate))
			) {
				return NextResponse.json(
					{ message: "Invalid due date." },
					{ status: 400 },
				);
			}

			validatedDueDate = new Date(dueDate);

			if (Number.isNaN(validatedDueDate.getTime())) {
				return NextResponse.json(
					{ message: "Invalid due date." },
					{ status: 400 },
				);
			}
		}

		const [result] = await db.execute<ResultSetHeader>(
			`UPDATE tasks
			 SET category_id = ?,
			     title = ?,
			     description = ?,
			     priority = ?,
			     status = ?,
			     due_date = ?
			 WHERE id = ? AND user_id = ?`,
			[
				validatedCategoryId,
				title.trim(),
				typeof description === "string"
					? description.trim() || null
					: null,
				validatedPriority,
				validatedStatus,
				validatedDueDate,
				taskId,
				user.id,
			],
		);

		let action: "updated" | "completed" | "reopened" = "updated";
		let activityDescription = "Updated the task.";

		if (
			existingTask.status !== "completed" &&
			validatedStatus === "completed"
		) {
			action = "completed";
			activityDescription = "Marked the task as completed.";
		} else if (
			existingTask.status === "completed" &&
			validatedStatus !== "completed"
		) {
			action = "reopened";
			activityDescription = "Reopened the task.";
		}

		try {
			await logTaskActivity({
				userId: user.id,
				taskId,
				taskTitle: title.trim(),
				action,
				description: activityDescription,
			});
		} catch (activityError) {
			console.error("TASK ACTIVITY LOG ERROR:", activityError);
		}

		return NextResponse.json({
			message: "Task updated successfully.",
			affectedRows: result.affectedRows,
		});
	} catch (error) {
		console.error("UPDATE TASK ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to update task." },
			{ status: 500 },
		);
	}
}

// DELETE TASK
export async function DELETE(request: NextRequest, context: RouteContext) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const taskId = await getTaskId(context);

		if (!taskId) {
			return NextResponse.json(
				{ message: "Invalid task ID." },
				{ status: 400 },
			);
		}

		const [existingTasks] = await db.execute<Task[]>(
			"SELECT * FROM tasks WHERE id = ? AND user_id = ?",
			[taskId, user.id],
		);

		if (existingTasks.length === 0) {
			return NextResponse.json(
				{ message: "Task not found." },
				{ status: 404 },
			);
		}

		const existingTask = existingTasks[0];

		const [result] = await db.execute<ResultSetHeader>(
			"DELETE FROM tasks WHERE id = ? AND user_id = ?",
			[taskId, user.id],
		);

		if (result.affectedRows === 0) {
			return NextResponse.json(
				{ message: "Task not found." },
				{ status: 404 },
			);
		}

		try {
			await logTaskActivity({
				userId: user.id,
				taskId: null,
				taskTitle: existingTask.title,
				action: "deleted",
				description: "Deleted the task.",
			});
		} catch (activityError) {
			console.error("TASK ACTIVITY LOG ERROR:", activityError);
		}
		return NextResponse.json({
			message: "Task deleted successfully.",
		});
	} catch (error) {
		console.error("DELETE TASK ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to delete task." },
			{ status: 500 },
		);
	}
}
