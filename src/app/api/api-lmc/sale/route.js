
import { connectToDatabase } from '../../../../app/lib/mongodb.js';

// Mốc mặc định: lấy tất cả bản ghi từ 01/09/2026 trở đi khi không truyền thời gian
const DEFAULT_START_DATE = "2026-10-01";


/* ================== HÀM TẠO KHOẢNG THỜI GIAN ================== */
function getDateRangeByPeriod(period) {
  const now = new Date();
  let start, end;

  switch (period) {
    case 'day':
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;

    case 'week':
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;

    case 'month':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;

    case 'lastMonth':
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
      break;

    case 'twoMonthsAgo':
      start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      end = new Date(now.getFullYear(), now.getMonth() - 1, 0);
      break;

    default:
      return null;
  }

  return {
    $gte: start.toISOString().split('T')[0],
    $lte: end.toISOString().split('T')[0],
  };
}

/* ================== GET (CÓ LỌC THỜI GIAN) ================== */
export async function GET(req) {
  try {
    const { db } = await connectToDatabase();
    const url = new URL(req.url);
    const period = url.searchParams.get('period');
    const start = url.searchParams.get('start');
    const end = url.searchParams.get('end');

    // Mặc định: từ 01/09/2026 đến nay (không cần truyền tham số)
    let range = { $gte: DEFAULT_START_DATE };

    if (period) {
      range = getDateRangeByPeriod(period) || range;
    } else if (start || end) {
      range = {
        ...(start ? { $gte: start } : {}),
        ...(end ? { $lte: end } : {}),
      };
    }

    // Luôn chặn mốc 01/09/2026: không trả bản ghi cũ hơn mốc này
    const query = {
      date: {
        ...range,
        $gte: range.$gte && range.$gte > DEFAULT_START_DATE
          ? range.$gte
          : DEFAULT_START_DATE,
      },
    };

    const records = await db
      .collection('recordsSale')
      .find(query)
      .sort({ date: -1 })
      .toArray();

    return new Response(
      JSON.stringify({
        message: 'Lấy danh sách recordsSale thành công',
        data: records,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('GET /api/recordsSale error:', error);
    return new Response(
      JSON.stringify({ error: 'Lỗi server nội bộ' }),
      { status: 500 }
    );
  }
}

/* ================== POST (GIỮ NGUYÊN) ================== */

