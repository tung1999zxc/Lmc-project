// Proxy sang Hàng đợi tiếp thị của web_app (https://webapp-kohl-sigma.vercel.app/api/mktqueue)
// - Check Page Token trong kho dùng chung (Mongo của web_app) trước khi gửi Page vào hàng.
// - Thiếu token: trả hasToken=false để client mở modal nhập Page ID; Page ID được lưu
//   vào bản ghi Page bên LMC (collection "pageName") để dùng lâu dài.
// - QUEUE_TOKEN chỉ nằm phía server (env), không lộ ra trình duyệt.
import { connectToDatabase } from "../../../app/lib/mongodb.js";

const QUEUE_API = (process.env.MKT_QUEUE_API_URL || "https://webapp-kohl-sigma.vercel.app/").replace(/\/+$/, "") + "/api/mktqueue";

async function queueApi(action, payload = {}) {
  const headers = { "Content-Type": "application/json" };
  if (process.env.QUEUE_TOKEN) headers["x-queue-token"] = process.env.QUEUE_TOKEN;
  try {
    const res = await fetch(QUEUE_API, {
      method: "POST",
      headers,
      body: JSON.stringify({ action, ...payload }),
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  } catch (e) {
    // Không gọi được web_app: trả mã riêng để client báo rõ, thay vì sập thành 500 chung chung
    return {
      status: 502,
      data: { error: `Không gọi được hàng đợi tiếp thị (${QUEUE_API}): ${e?.cause?.code || e?.message || e}` },
    };
  }
}

function queueErr(status, data, fallback) {
  return { http: status >= 400 && status < 600 ? status : 502, body: { error: data?.error || fallback } };
}

// POST /api/mktqueue  { mode: "check" | "enqueue", recordKey, pageName, employeeName, pageId? }
export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const mode = String(body.mode || "check");
    const pageName = String(body.pageName || "").trim().replace(/\s+/g, " ").slice(0, 200);
    const employeeName = String(body.employeeName || "").trim().slice(0, 80);
    const recordKey = Number(body.recordKey);
    const pageIdIn = String(body.pageId || "").replace(/\D/g, "").slice(0, 32);
    if (!pageName) return Response.json({ error: "Thiếu tên Page." }, { status: 400 });

    // Page ID đã lưu ở bản ghi LMC (nếu có) được ưu tiên khi client không gửi kèm.
    // Bước tra cứu này là PHỤ: Mongo LMC lỗi (DNS/topology lúc cold-start...) thì bỏ qua,
    // không để nó làm chết cả nút bấm thành 500.
    let savedPageId = pageIdIn;
    let record = null;
    if (Number.isFinite(recordKey)) {
      try {
        const { db } = await connectToDatabase();
        record = await db.collection("pageName").findOne({ key: recordKey });
        if (!savedPageId && record?.pageId) savedPageId = String(record.pageId).replace(/\D/g, "");
      } catch (e) {
        console.error("POST /api/mktqueue: tra cứu bản ghi LMC lỗi (bỏ qua):", e?.message || e);
      }
    }

    // 1) Check kho Page Token dùng chung bằng Page ID (nếu có), fallback theo tên Page.
    let ts = { status: 200, data: {} };
    if (savedPageId) ts = await queueApi("token-status", { pageId: savedPageId, pageName });
    if (!ts.data?.hasToken) {
      const byName = await queueApi("token-status", { pageName });
      if (byName.data?.hasToken || byName.data?.pageId) ts = byName;
    }
    if (ts.status >= 400) {
      const e = queueErr(ts.status, ts.data, "Không kết nối được hàng đợi tiếp thị.");
      return Response.json(e.body, { status: e.http });
    }
    const hasToken = !!ts.data?.hasToken;
    const knownPageId = savedPageId || String(ts.data?.pageId || "").replace(/\D/g, "");

    if (mode === "check") {
      return Response.json({ hasToken, pageId: knownPageId, expiresAt: ts.data?.expiresAt || null });
    }

    // 2) mode=enqueue: chưa có token & chưa có Page ID -> client cần nhập Page ID trước.
    if (!hasToken && !knownPageId) {
      return Response.json({ needPageId: true, hasToken: false, pageId: "" });
    }

    // Lưu Page ID vào bản ghi LMC khi vừa nhập / tra được từ kho token.
    // Lỗi bước này không được chặn việc gửi Page vào hàng đợi.
    if (knownPageId && Number.isFinite(recordKey)) {
      try {
        const { db } = await connectToDatabase();
        if (!record || String(record.pageId || "") !== knownPageId) {
          await db.collection("pageName").updateOne({ key: recordKey }, { $set: { pageId: knownPageId } });
        }
      } catch (e) {
        console.error("POST /api/mktqueue: lưu Page ID vào LMC lỗi (bỏ qua):", e?.message || e);
      }
    }

    // 3) Gửi vào hàng đợi tiếp thị (web_app tự chặn trùng + luật chờ 4 tiếng).
    if (!employeeName) return Response.json({ error: "Thiếu tên nhân viên gửi." }, { status: 400 });
    const sub = await queueApi("submit", { pageName, employeeName, pageId: knownPageId || undefined });
    if (sub.status >= 400) {
      return Response.json(
        { error: sub.data?.error || "Không gửi được vào hàng đợi.", code: sub.data?.code || "", position: sub.data?.position ?? null, readyAt: sub.data?.readyAt || null },
        { status: sub.status },
      );
    }
    return Response.json({
      ok: true,
      position: sub.data?.position ?? null,
      hasToken,
      pageId: knownPageId,
      needTokenFetch: !hasToken, // máy vận hành sẽ tự lấy Page Token khi tới lượt
    });
  } catch (error) {
    console.error("Lỗi POST /api/mktqueue (LMC proxy):", error);
    const detail = error?.cause?.code || error?.cause?.message || error?.message || String(error);
    return Response.json(
      { error: `Lỗi server nội bộ khi gửi Page vào hàng đợi: ${detail}` },
      { status: 500 },
    );
  }
}
