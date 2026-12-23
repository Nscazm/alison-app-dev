import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket, ResultSetHeader } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import bcrypt from "bcryptjs";

import db from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";

interface UserPassword extends RowDataPacket {
	password: string;
}

export async function DELETE(request: NextRequest) {
	let connection: PoolConnection | null = null;
	let transactionStarted = false;

	try {
		// Verify authentication
		const user = await getAuthenticatedUser(request);

		if (!user) {
			return NextResponse.json(
				{ message: "Unauthorized. Please log in." },
				{ status: 401 },
			);
		}

		// Read and validate request body
		const body = await request.json().catch(() => null);

		const password =
			typeof body?.password === "string" ? body.password : "";

		if (!password) {
			return NextResponse.json(
				{ message: "Current password is required." },
				{ status: 400 },
			);
		}

		// Establish database connection
		connection = await db.getConnection();

		// Begin transaction before locking the user record
		await connection.beginTransaction();
		transactionStarted = true;

		const [users] = await connection.execute<UserPassword[]>(
			"SELECT password FROM users WHERE id = ? FOR UPDATE",
			[user.id],
		);

		if (users.length === 0) {
			await connection.rollback();
			transactionStarted = false;

			return NextResponse.json(
				{ message: "User account not found." },
				{ status: 404 },
			);
		}

		// Verify current password
		const passwordMatches = await bcrypt.compare(
			password,
			users[0].password,
		);

		if (!passwordMatches) {
			await connection.rollback();
			transactionStarted = false;

			return NextResponse.json(
				{ message: "Incorrect password." },
				{ status: 400 },
			);
		}

		// Delete user account
		const [result] = await connection.execute<ResultSetHeader>(
			"DELETE FROM users WHERE id = ?",
			[user.id],
		);

		if (result.affectedRows === 0) {
			await connection.rollback();
			transactionStarted = false;

			return NextResponse.json(
				{ message: "Unable to delete account." },
				{ status: 404 },
			);
		}

		// Commit transaction
		await connection.commit();
		transactionStarted = false;

		// Clear authentication cookie
		const response = NextResponse.json({
			message: "Account deleted successfully.",
		});

		response.cookies.set("token", "", {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
			maxAge: 0,
		});

		return response;
	} catch (error) {
		if (connection && transactionStarted) {
			await connection.rollback();
		}

		console.error("ACCOUNT DELETION ERROR:", error);

		return NextResponse.json(
			{ message: "An error occurred while deleting your account." },
			{ status: 500 },
		);
	} finally {
		connection?.release();
	}
}
