import db from "@/lib/db";
import type { ResultSetHeader } from "mysql2";

export type ActivityAction =
	| "created"
	| "updated"
	| "completed"
	| "reopened"
	| "deleted";

interface LogActivityParams {
	userId: number;
	taskId: number | null;
	taskTitle: string;
	action: ActivityAction;
	description?: string;
}

export async function logTaskActivity({
	userId,
	taskId,
	taskTitle,
	action,
	description,
}: LogActivityParams): Promise<void> {
	await db.execute<ResultSetHeader>(
		`
		INSERT INTO task_activities
		(user_id, task_id, task_title, action, description)
		VALUES (?, ?, ?, ?, ?)
		`,
		[userId, taskId, taskTitle, action, description ?? null],
	);
}
