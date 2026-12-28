// src/app/api/recordsMKT/route.js
import { connectToDatabase } from '../../../../app/lib/mongodb.js';
import moment from "moment";

// Mốc mặc định: lấy tất cả bản ghi từ 01/09/2026 trở đi khi không truyền thời gian
const DEFAULT_START_DATE = "2026-10-01";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const start = searchParams.get("start");
    const end = searchParams.get("end");

    const { db } = await connectToDatabase();

    // Không truyền thời gian → mặc định từ 01/09/2026; có truyền → vẫn không lấy trước mốc này
    const from = start
      ? moment(start).format("YYYY-MM-DD")
      : DEFAULT_START_DATE;
    const query = {
      date: {
        $gte: from > DEFAULT_START_DATE ? from : DEFAULT_START_DATE,
        ...(end ? { $lte: moment(end).format("YYYY-MM-DD") } : {}),
      },
    };

    const records = await db.collection("recordsMKT2").find(query).toArray();

    return new Response(
      JSON.stringify({ message: "Lấy danh sách thành công", data: records }),
      { status: 200 }
    );
  } catch (error) {
    console.error("❌ Lỗi GET /api/recordsMKT2:", error);
    return new Response(
      JSON.stringify({ error: "Lỗi server nội bộ" }),
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const { id, date,stk,nh, oldMoney,tiendu, request1,isLocked,totalReceived, request2, request3, excessMoney, teamnv, adsMoney, adsMoney2, name, userId } = await req.json();

    // Có thể thêm kiểm tra các trường bắt buộc nếu cần
    if (!id || !date) {
      return new Response(
        JSON.stringify({ error: 'Thiếu thông tin bắt buộc' }),
        { status: 400 }
      );
    }

    const newRecord = {
      id, // id thường được tạo bằng Date.now() và là số
      date,
      oldMoney,
      request1,
      request2,
      request3,
      excessMoney,
      totalReceived,
      teamnv,
      adsMoney,
      adsMoney2,
      tiendu,
      stk,
      nh,
      name,
      userId,
      isLocked,
      createdAt: new Date()
    };

    const { db } = await connectToDatabase();
    await db.collection('recordsMKT2').insertOne(newRecord);

    return new Response(
      JSON.stringify({ message: 'Thêm mới thành công', data: newRecord }),
      { status: 201 }
    );
  } catch (error) {
    console.error("Lỗi POST /api/recordsMKT2:", error);
    return new Response(
      JSON.stringify({ error: 'Lỗi server nội bộ' }),
      { status: 500 }
    );
  }
}
