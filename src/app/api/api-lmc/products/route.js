// src/app/api/products/route.js
import { connectToDatabase } from "../../../../app/lib/mongodb.js";

export async function GET(req) {
  try {
    const { db } = await connectToDatabase();
    // Lấy toàn bộ sản phẩm, loại bỏ trường image cho nhẹ
    const products = await db
      .collection("products")
      .find({}, { projection: { image: 0 } })
      .toArray();

    return new Response(
      JSON.stringify({
        message: "Lấy danh sách sản phẩm thành công",
        data: products,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Lỗi GET /api/products:", error);
    return new Response(JSON.stringify({ error: "Lỗi server nội bộ" }), {
      status: 500,
    });
  }
}


