import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import { logTaskActivity } from "@/lib/activity";

interface Task extends RowDataPacket {
	id: number;
	user_id: number;
	category_id: number | null;
	category_name: string | null;
	title: string;
	description: string | null;
	priority: "low" | "medium" | "high";
	status: "pending" | "in_progress" | "completed";
	due_date: Date | null;
	created_at: Date;
	updated_at: Date;
}

export async function GET(request: NextRequest) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const [tasks] = await db.execute<Task[]>(
			`
			SELECT
				tasks.*,
				categories.name AS category_name
			FROM tasks
			LEFT JOIN categories
				ON tasks.category_id = categories.id
			WHERE tasks.user_id = ?
			ORDER BY tasks.created_at DESC
	`,
			[user.id],
		);

		return NextResponse.json({
			message: "Tasks retrieved successfully.",
			tasks,
		});
	} catch (error) {
		console.error("GET TASKS ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to retrieve tasks." },
			{ status: 500 },
		);
	}
}

export async function POST(request: NextRequest) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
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

		const {
			title,
			description,
			category_id,
			priority,
			status,
			due_date,
		} = data;

		if (typeof title !== "string" || !title.trim()) {
			return NextResponse.json(
				{ message: "Task title is required." },
				{ status: 400 },
			);
		}

		if (title.trim().length > 255) {
			return NextResponse.json(
				{ message: "Task title cannot exceed 255 characters." },
				{ status: 400 },
			);
		}

		const validPriorities = ["low", "medium", "high"];
		const validStatuses = ["pending", "in_progress", "completed"];

		const taskPriority = priority ?? "medium";
		const taskStatus = status ?? "pending";

		if (
			typeof taskPriority !== "string" ||
			!validPriorities.includes(taskPriority)
		) {
			return NextResponse.json(
				{ message: "Invalid task priority." },
				{ status: 400 },
			);
		}

		if (
			typeof taskStatus !== "string" ||
			!validStatuses.includes(taskStatus)
		) {
			return NextResponse.json(
				{ message: "Invalid task status." },
				{ status: 400 },
			);
		}

		let categoryId: number | null = null;

		if (category_id !== undefined && category_id !== null) {
			if (
				typeof category_id !== "number" ||
				!Number.isInteger(category_id) ||
				category_id <= 0
			) {
				return NextResponse.json(
					{ message: "Invalid category ID." },
					{ status: 400 },
				);
			}

			const [categories] = await db.execute<RowDataPacket[]>(
				"SELECT id FROM categories WHERE id = ? AND user_id = ?",
				[category_id, user.id],
			);

			if (categories.length === 0) {
				return NextResponse.json(
					{ message: "Category not found." },
					{ status: 404 },
				);
			}

			categoryId = category_id;
		}

		const taskDescription =
			typeof description === "string"
				? description.trim() || null
				: null;

		let dueDate: Date | null = null;

		if (
			due_date !== undefined &&
			due_date !== null &&
			due_date !== ""
		) {
			if (
				typeof due_date !== "string" ||
				Number.isNaN(Date.parse(due_date))
			) {
				return NextResponse.json(
					{ message: "Invalid due date." },
					{ status: 400 },
				);
			}

			dueDate = new Date(due_date);

			if (Number.isNaN(dueDate.getTime())) {
				return NextResponse.json(
					{ message: "Invalid due date." },
					{ status: 400 },
				);
			}
		}

		const [result] = await db.execute<ResultSetHeader>(
			`INSERT INTO tasks
			 (user_id, category_id, title, description, priority, status, due_date)
			 VALUES (?, ?, ?, ?, ?, ?, ?)`,
			[
				user.id,
				categoryId,
				title.trim(),
				taskDescription,
				taskPriority,
				taskStatus,
				dueDate,
			],
		);

		await logTaskActivity({
			userId: user.id,
			taskId: result.insertId,
			taskTitle: title,
			action: "created",
			description: "Created a new task.",
		});
		return NextResponse.json(
			{
				message: "Task created successfully.",
				taskId: result.insertId,
			},
			{ status: 201 },
		);
	} catch (error) {
		console.error("CREATE TASK ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to create task." },
			{ status: 500 },
		);
	}
}
