import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET() {
	try {
		const [rows] = await db.query("SELECT 1 AS connection");

		return NextResponse.json({
			success: true,
			message: "Database connection successful!",
			data: rows,
		});
	} catch (error) {
		console.error("Database connection error:", error);

		return NextResponse.json(
			{
				success: false,
				message: "Database connection failed.",
			},
			{ status: 500 },
		);
	}
}

