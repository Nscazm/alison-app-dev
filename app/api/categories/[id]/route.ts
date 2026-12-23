import { NextRequest, NextResponse } from "next/server";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";

interface Category extends RowDataPacket {
	id: number;
	user_id: number;
	name: string;
}

interface RouteContext {
	params: Promise<{
		id: string;
	}>;
}

// PUT: Update an existing category
export async function PUT(request: NextRequest, context: RouteContext) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const { id } = await context.params;
		const categoryId = Number(id);

		if (!Number.isInteger(categoryId) || categoryId <= 0) {
			return NextResponse.json(
				{ message: "Invalid category ID." },
				{ status: 400 },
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

		// Check whether the category belongs to the user
		const [categories] = await db.execute<Category[]>(
			`SELECT id, user_id, name
             FROM categories
             WHERE id = ? AND user_id = ?`,
			[categoryId, user.id],
		);

		if (categories.length === 0) {
			return NextResponse.json(
				{ message: "Category not found." },
				{ status: 404 },
			);
		}

		// Check for duplicate category names
		const [existingCategories] = await db.execute<Category[]>(
			`SELECT id
             FROM categories
             WHERE user_id = ?
             AND LOWER(name) = LOWER(?)
             AND id != ?`,
			[user.id, name, categoryId],
		);

		if (existingCategories.length > 0) {
			return NextResponse.json(
				{ message: "This category already exists." },
				{ status: 409 },
			);
		}

		await db.execute<ResultSetHeader>(
			`UPDATE categories
             SET name = ?
             WHERE id = ? AND user_id = ?`,
			[name, categoryId, user.id],
		);

		return NextResponse.json(
			{
				message: "Category updated successfully.",
				category: {
					id: categoryId,
					name,
				},
			},
			{ status: 200 },
		);
	} catch (error) {
		console.error("UPDATE CATEGORY ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to update category." },
			{ status: 500 },
		);
	}
}

// DELETE: Remove a category
export async function DELETE(request: NextRequest, context: RouteContext) {
	try {
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		const { id } = await context.params;
		const categoryId = Number(id);

		if (!Number.isInteger(categoryId) || categoryId <= 0) {
			return NextResponse.json(
				{ message: "Invalid category ID." },
				{ status: 400 },
			);
		}

		const [result] = await db.execute<ResultSetHeader>(
			`DELETE FROM categories
             WHERE id = ? AND user_id = ?`,
			[categoryId, user.id],
		);

		if (result.affectedRows === 0) {
			return NextResponse.json(
				{ message: "Category not found." },
				{ status: 404 },
			);
		}

		return NextResponse.json(
			{ message: "Category deleted successfully." },
			{ status: 200 },
		);
	} catch (error) {
		console.error("DELETE CATEGORY ERROR:", error);

		return NextResponse.json(
			{ message: "Failed to delete category." },
			{ status: 500 },
		);
	}
}
