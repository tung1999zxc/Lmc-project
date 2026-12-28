// src/app/api/employees/route.js

import { connectToDatabase } from "../../../../app/lib/mongodb.js";
import bcrypt from "bcryptjs";

/**
 * Tạo nhân viên mới
 * Endpoint: POST /api/employees
 */

export async function GET(req) {
  try {
    const { db } = await connectToDatabase();

    const employees = await db.collection("employees").find({}).toArray();
    const employeesWithDefaultCountry = employees.map((employee) => ({
      ...employee,
      quocgia: employee.quocgia || "kr",
    }));

    return new Response(
      JSON.stringify({
        message: "Danh sách nhân viên",
        data: employeesWithDefaultCountry,
      }),
      { status: 200 },
    );
  } catch (error) {
    console.error("Lỗi trong GET /api/employees:", error);
    return new Response(JSON.stringify({ error: "Lỗi server nội bộ" }), {
      status: 500,
    });
  }
}

