import { NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";

interface Activity extends RowDataPacket {
	id: number;
	user_id: number;
	task_id: number | null;
	task_title: string;
	action: "created" | "updated" | "completed" | "reopened" | "deleted";
	description: string | null;
	created_at: Date;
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

		const [activities] = await db.execute<Activity[]>(
			`SELECT
                id,
                user_id,
                task_id,
                task_title,
                action,
                description,
                created_at
             FROM task_activities
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT 100`,
			[user.id],
		);

		return NextResponse.json({
			message: "Activities retrieved successfully.",
			activities,
		});
	} catch (error) {
		console.error("GET ACTIVITIES ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to retrieve activities." },
			{ status: 500 },
		);
	}
}
