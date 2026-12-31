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

    // Đối chiếu token HÀNG LOẠT cho các dòng đang hiển thị trên trang Quản lý Tên Page:
    // client gửi tối đa 50 Page một lần, server LMC bổ sung Page ID đã lưu trong
    // collection pageName (best-effort) rồi chuyển xuống kho token dùng chung.
    if (mode === "check-batch") {
      const pagesIn = Array.isArray(body.pages) ? body.pages.slice(0, 50) : [];
      const cleaned = pagesIn
        .map((p, i) => ({
          key: p?.key !== undefined ? p.key : p?.recordKey !== undefined ? p.recordKey : i,
          recordKey: Number(p?.recordKey ?? p?.key),
          pageName: String(p?.pageName || p?.name || "").trim().replace(/\s+/g, " ").slice(0, 200),
          pageId: String(p?.pageId || "").replace(/\D/g, "").slice(0, 32),
        }))
        .filter((p) => p.pageName);
      // Bổ sung Page ID đã lưu ở LMC cho các dòng client chưa gửi kèm.
      const keys = cleaned.filter((p) => !p.pageId && Number.isFinite(p.recordKey)).map((p) => p.recordKey);
      if (keys.length) {
        try {
          const { db } = await connectToDatabase();
          const docs = await db.collection("pageName").find({ key: { $in: keys } }).toArray();
          const byKey = new Map(docs.map((d) => [Number(d.key), String(d.pageId || "").replace(/\D/g, "")]));
          for (const p of cleaned) {
            if (!p.pageId && Number.isFinite(p.recordKey)) p.pageId = byKey.get(p.recordKey) || "";
          }
        } catch (e) {
          console.error("POST /api/mktqueue check-batch: tra Page ID đã lưu lỗi (bỏ qua):", e?.message || e);
        }
      }
      const ts = await queueApi("token-status-batch", {
        pages: cleaned.map((p) => ({ key: p.key, pageName: p.pageName, pageId: p.pageId })),
      });
      if (ts.status >= 400) {
        const e = queueErr(ts.status, ts.data, "Không kết nối được hàng đợi tiếp thị.");
        return Response.json(e.body, { status: e.http });
      }
      const results = (Array.isArray(ts.data?.results) ? ts.data.results : []).map((r) => ({
        key: r?.key,
        pageName: r?.pageName || "",
        hasToken: !!r?.hasToken,
        hasTokenAny: !!r?.hasTokenAny || !!r?.tokenExists,
        tokenExists: !!r?.tokenExists || !!r?.hasTokenAny,
        tokenExpired: !!r?.tokenExpired,
        pageId: String(r?.pageId || "").replace(/\D/g, ""),
        expiresAt: r?.expiresAt || null,
      }));
      return Response.json({ ok: true, results, count: results.length });
    }

    // Kho câu tiếp thị riêng của từng nick MKT (người đang đăng nhập = người gửi).
    // LMC chỉ chuyển câu gốc + ảnh sang web_app; máy vận hành tự dịch sang các ngôn ngữ còn lại.
    if (mode === "template-get" || mode === "template-save" || mode === "template-set-use") {
      if (!employeeName) return Response.json({ error: "Thiếu tên nhân viên MKT." }, { status: 400 });
      const actionMap = {
        "template-get": "template-get",
        "template-save": "template-upsert",
        "template-set-use": "template-set-use-personal",
      };
      const payload = { employeeName };
      if (mode === "template-save") {
        payload.sourceLang = String(body.sourceLang || "vi").slice(0, 8);
        payload.sourceText = String(body.sourceText ?? body.text ?? "").slice(0, 4000);
        payload.images = Array.isArray(body.images) ? body.images.slice(0, 5) : [];
        if (body.image) payload.image = String(body.image).slice(0, 2600000);
        payload.usePersonal = body.usePersonal !== undefined ? !!body.usePersonal : true;
      }
      if (mode === "template-set-use") payload.usePersonal = !!body.usePersonal;
      const r = await queueApi(actionMap[mode], payload);
      if (r.status >= 400) {
        const e = queueErr(r.status, r.data, "Không kết nối được kho câu tiếp thị.");
        return Response.json(e.body, { status: e.http });
      }
      return Response.json({ ok: true, template: r.data?.template || null });
    }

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

    // 1) Check kho Page Token dùng chung — ƯU TIÊN THEO TÊN PAGE trước:
    // server web_app tra token theo pageNorm trước, Page ID đã lưu chỉ là fallback.
    // Nhờ vậy sau khi máy vận hành bấm "Đổi hết token Page" và đồng bộ token lên
    // kho dùng chung, LMC thấy token ngay cả khi bản ghi LMC chưa có Page ID.
    const ts = await queueApi("token-status", { pageName, pageId: savedPageId });
    if (ts.status >= 400) {
      const e = queueErr(ts.status, ts.data, "Không kết nối được hàng đợi tiếp thị.");
      return Response.json(e.body, { status: e.http });
    }
    const hasToken = !!ts.data?.hasToken; // token còn hạn
    const hasTokenAny = !!ts.data?.hasTokenAny || !!ts.data?.tokenExists; // có token kể cả hết hạn
    // Page ID suy từ token theo tên thắng Page ID đã lưu trong LMC nếu lệch nhau.
    const knownPageId = String(ts.data?.pageId || "").replace(/\D/g, "") || savedPageId;

    if (mode === "check") {
      return Response.json({
        hasToken,
        hasTokenAny,
        tokenExpired: !!ts.data?.tokenExpired,
        pageId: knownPageId,
        expiresAt: ts.data?.expiresAt || null,
      });
    }

    // 2) mode=enqueue: chỉ hiện modal nhập Page ID khi THIẾU CẢ Page ID lẫn token.
    // Đã có Page ID (hoặc đã có token theo tên, kể cả token hết hạn) -> vào hàng luôn;
    // máy vận hành tự lấy/đổi lại Page Token khi tới lượt chạy.
    if (!knownPageId && !hasTokenAny) {
      return Response.json({ needPageId: true, hasToken: false, hasTokenAny: false, pageId: "" });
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
    const subPayload = { pageName, employeeName, pageId: knownPageId || undefined };
    if (body.usePersonal !== undefined) subPayload.usePersonal = !!body.usePersonal;
    const sub = await queueApi("submit", subPayload);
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
      hasTokenAny,
      tokenExpired: !!ts.data?.tokenExpired,
      pageId: knownPageId,
      needTokenFetch: !hasToken, // chưa có token còn hạn -> máy vận hành tự lấy/đổi khi tới lượt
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
