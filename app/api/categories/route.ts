import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";

interface Category extends RowDataPacket {
	id: number;
	user_id: number;
	name: string;
	created_at: Date;
}

// GET: Retrieve all categories belonging to the authenticated user
export async function GET(request: NextRequest) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const [categories] = await db.execute<Category[]>(
			`SELECT id, name, created_at
             FROM categories
             WHERE user_id = ?
             ORDER BY created_at DESC`,
			[user.id],
		);

		return NextResponse.json(
			{
				message: "Categories retrieved successfully.",
				categories,
			},
			{ status: 200 },
		);
	} catch (error) {
		console.error("GET CATEGORIES ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to retrieve categories." },
			{ status: 500 },
		);
	}
}

// POST: Create a new category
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
			!("name" in body) ||
			typeof body.name !== "string"
		) {
			return NextResponse.json(
				{ message: "A valid category name is required." },
				{ status: 400 },
			);
		}

		const name = body.name.trim();

		if (!name) {
			return NextResponse.json(
				{ message: "Category name cannot be empty." },
				{ status: 400 },
			);
		}

		if (name.length > 100) {
			return NextResponse.json(
				{
					message: "Category name cannot exceed 100 characters.",
				},
				{ status: 400 },
			);
		}

		const [existingCategories] = await db.execute<Category[]>(
			`SELECT id
             FROM categories
             WHERE user_id = ? AND LOWER(name) = LOWER(?)`,
			[user.id, name],
		);

		if (existingCategories.length > 0) {
			return NextResponse.json(
				{ message: "This category already exists." },
				{ status: 409 },
			);
		}

		const [result] = await db.execute<ResultSetHeader>(
			`INSERT INTO categories (user_id, name)
             VALUES (?, ?)`,
			[user.id, name],
		);

		return NextResponse.json(
			{
				message: "Category created successfully.",
				category: {
					id: result.insertId,
					name,
				},
			},
			{ status: 201 },
		);
	} catch (error) {
		console.error("CREATE CATEGORY ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to create category." },
			{ status: 500 },
		);
	}
}
