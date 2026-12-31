"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  CopyOutlined,
  SearchOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  AppstoreOutlined,
  FileTextOutlined,
  TeamOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  DownOutlined,
  UndoOutlined,
  UpOutlined,
  CloseOutlined,
  NumberOutlined,
  UserOutlined,
  SettingOutlined,
  SaveOutlined,
  ReloadOutlined,
  ClockCircleOutlined,
  PlusCircleOutlined,
  MinusCircleOutlined,
  HistoryOutlined,
  RocketOutlined,
  PictureOutlined,
  GlobalOutlined,
} from "@ant-design/icons";
import {
  Table,
  Input,
  Select,
  Button,
  Space,
  Popconfirm,
  message,
  Modal,
  Tooltip,
  Switch,
} from "antd";
import { useDispatch, useSelector } from "react-redux";
import axios from "axios";
import { DatePicker } from "antd";
import dayjs from "dayjs";
const { Option } = Select;
import { useRouter } from "next/navigation";
import { setCurrentUser } from "../store/userSlice";

// ===== useCountUp — animate a number from 0 → target =====
function useCountUp(target, duration = 600) {
  const [value, setValue] = useState(0);
  const prevTargetRef = useRef(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const start = performance.now();
    const from = prevTargetRef.current;
    const to = Number(target) || 0;
    const delta = to - from;

    const tick = (now) => {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      // easeOutCubic — nhanh ở đầu, mượt ở cuối
      const eased = 1 - Math.pow(1 - t, 3);
      const current = Math.round(from + delta * eased);
      setValue(current);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        prevTargetRef.current = to;
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return value;
}

const EmployeePageTable = () => {
  const router = useRouter();
  const currentUser = useSelector((state) => state.user.currentUser);
  const dispatch = useDispatch();

  // Refresh thông tin user từ DB để lấy assignedTeams/team_id mới nhất
  // (khi admin đổi team, sale chỉ cần reload trang hoặc đợi 30s là thấy page mới)
  const refreshCurrentUser = async () => {
    if (!currentUser?.username) return;
    try {
      const { data } = await axios.get(
        `/api/employees/me?username=${encodeURIComponent(currentUser.username)}`,
      );
      if (data?.data) {
        dispatch(setCurrentUser(data.data));
      }
    } catch (err) {
      console.warn("refreshCurrentUser failed:", err?.message);
    }
  };

  useEffect(() => {
    // Chỉ redirect khi chưa đăng nhập. Không đẩy user khỏi /pagesName
    // dựa trên position — nếu menu đã cho phép click thì phải cho vào.
    if (!currentUser || !currentUser.name) {
      router.push("/login");
    }
  }, [currentUser, router]);
  const [messageApi, contextHolder] = message.useMessage();
  const [pageName, setPageName] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState(
    currentUser?.name || null,
  );
  const [data, setData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [editingRecord, setEditingRecord] = useState(null);
  const [startDate, setStartDate] = useState(null);
  const [activePreset, setActivePreset] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [showCustomDate, setShowCustomDate] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [appliedSearchText, setAppliedSearchText] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [pageListInput, setPageListInput] = useState("");
  const [filteredPages, setFilteredPages] = useState([]);
  const [checkPageName, setCheckPageName] = useState("");
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editPageName, setEditPageName] = useState("");
  const [editEmployee, setEditEmployee] = useState(null);
  const [showCheckForm, setShowCheckForm] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyRows, setHistoryRows] = useState([]);
  const [viaData, setViaData] = useState([]);
  const [editingViaId, setEditingViaId] = useState(null);
  const [tempViaLink, setTempViaLink] = useState("");
  const [tempSaleReports, setTempSaleReports] = useState({});
  const [tempNoteMKT, setTempNoteMKT] = useState({});
  const [savingNoteKey, setSavingNoteKey] = useState(null);
  const [tempSaleMessages, setTempSaleMessages] = useState({});
  // 📣 Hàng đợi tiếp thị dùng chung (web_app): nút Tiếp thị lại ở cột Tên Page
  const [mktBusyKey, setMktBusyKey] = useState(null); // record.key đang xử lý
  const [mktPageIdModalOpen, setMktPageIdModalOpen] = useState(false);
  const [mktPendingRecord, setMktPendingRecord] = useState(null);
  const [mktPageIdInput, setMktPageIdInput] = useState("");
  const [mktPageIdSaving, setMktPageIdSaving] = useState(false);
  // 🗂️ Kho câu tiếp thị riêng của nick đang đăng nhập (người bấm "Tiếp thị lại")
  const [mktTemplatePanelOpen, setMktTemplatePanelOpen] = useState(false);
  const [mktTemplateText, setMktTemplateText] = useState("");
  const [mktTemplateImages, setMktTemplateImages] = useState([]); // URL hoặc data:image base64 (tối đa 5)
  const [mktTemplateImageUrl, setMktTemplateImageUrl] = useState("");
  const [mktTemplateUsePersonal, setMktTemplateUsePersonal] = useState(true);
  const [mktTemplateSourceLang, setMktTemplateSourceLang] = useState("vi");
  const [mktTemplateSaving, setMktTemplateSaving] = useState(false);
  const [mktTemplateLoading, setMktTemplateLoading] = useState(false);
  const [mktTemplateStatus, setMktTemplateStatus] = useState(""); // ready | partial | pending_translate | ""
  const [mktTemplateUpdatedAt, setMktTemplateUpdatedAt] = useState(null);
  const mktTemplateFileRef = useRef(null);
  // 🔑 Trạng thái Page Token của từng dòng đang hiển thị (đối chiếu kho dùng chung khi vào trang):
  // { [record.key]: { status: "checking"|"ready"|"error", hasToken, hasTokenAny, tokenExpired, pageId, expiresAt } }
  const [mktTokenStatusByKey, setMktTokenStatusByKey] = useState({});
  const [mktTableView, setMktTableView] = useState({ current: 1, pageSize: 10 });
  const [mktTokenRefreshTick, setMktTokenRefreshTick] = useState(0);
  const mktTokenCheckSeqRef = useRef(0);
  const mktTokenLastSigRef = useRef("");

  const applyDatePreset = (preset) => {
    // Toggle off nếu click lại đúng preset đang chọn
    if (activePreset === preset) {
      setActivePreset(null);
      setStartDate(null);
      setEndDate(null);
      return;
    }

    setActivePreset(preset);
    const today = dayjs().endOf("day");
    switch (preset) {
      case "today":
        setStartDate(today.startOf("day"));
        setEndDate(today);
        break;
      case "yesterday": {
        const y = dayjs().subtract(1, "day");
        setStartDate(y.startOf("day"));
        setEndDate(y.endOf("day"));
        break;
      }
      case "7days":
        setStartDate(today.subtract(6, "day").startOf("day"));
        setEndDate(today);
        break;
      case "lastMonth": {
        const lastMonthStart = dayjs().subtract(1, "month").startOf("month");
        const lastMonthEnd = dayjs().subtract(1, "month").endOf("month");
        setStartDate(lastMonthStart);
        setEndDate(lastMonthEnd);
        break;
      }
      default:
        break;
    }
  };
  // Danh sách options
  useEffect(() => {
    fetchNamePage();
    fetchEmployees();
    fetchViaLinks();
    // Đồng bộ team_id cho các nhân viên đã có assignedTeams (để filter page hoạt động đúng)
    if (currentUser?.position === "admin") {
      axios.post("/api/employees/sync-team-id").catch((err) =>
        console.warn("sync-team-id failed:", err?.message)
      );
    }

    // Refresh currentUser từ DB để lấy team mới nhất (admin đổi team -> sale thấy ngay)
    refreshCurrentUser();

    // Tự động refresh mỗi 30s để bắt thay đổi team từ admin
    // (cả currentUser + employees để bảng "Gán Team cho Sale Nhập Đơn" luôn mới nhất)
    const interval = setInterval(async () => {
      await Promise.all([refreshCurrentUser(), fetchEmployees()]);
    }, 30000);

    // Lắng nghe broadcast từ tab khác (admin đổi team -> báo tất cả tab reload)
    let channel;
    if (typeof window !== "undefined" && window.BroadcastChannel) {
      channel = new BroadcastChannel("team-updated");
      channel.onmessage = (event) => {
        if (event.data?.type === "team-changed") {
          refreshCurrentUser();
          fetchEmployees();
        }
      };
    }

    return () => {
      clearInterval(interval);
      if (channel) channel.close();
    };
  }, [currentUser?.position, currentUser?.username]);

  const fetchViaLinks = async () => {
    try {
      const res = await axios.get("/api/viaLinks");
      let list = res.data.data;
      // Đảm bảo luôn có ít nhất 8 hàng (hàng trống nếu chưa đủ)
      const filler = Array.from({ length: Math.max(0, 8 - list.length) }).map(
        (_, i) => ({
          _id: `empty-${i}`,
          link: "",
          isEmpty: true,
        }),
      );
      setViaData([...list, ...filler]);
    } catch (err) {
      message.error("Không thể tải danh sách Via");
    }
  };

  const saveVia = async (record) => {
    if (!tempViaLink) return message.warning("Vui lòng nhập link");
    try {
      if (record.isEmpty) {
        await axios.post("/api/viaLinks", { link: tempViaLink });
      } else {
        await axios.put("/api/viaLinks", { id: record._id, link: tempViaLink });
      }
      message.success("Thành công");
      setEditingViaId(null);
      fetchViaLinks();
    } catch (err) {
      message.error("Có lỗi xảy ra");
    }
  };

  const deleteVia = async (id) => {
    try {
      await axios.delete(`/api/viaLinks?id=${id}`);
      message.success("Đã xóa");
      fetchViaLinks();
    } catch (err) {
      message.error("Lỗi khi xóa");
    }
  };

  const [refreshing, setRefreshing] = useState(false);

  // Tải lại thủ công: refresh thông tin user + page + employees
  const handleRefreshAll = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        refreshCurrentUser(),
        fetchNamePage(),
        fetchEmployees(),
        fetchViaLinks(),
      ]);
      message.success("Đã cập nhật dữ liệu mới nhất");
    } catch (err) {
      console.error("handleRefreshAll:", err);
      message.error("Lỗi khi tải lại dữ liệu");
    } finally {
      setRefreshing(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get("/api/employees");
      // response.data.data chứa danh sách nhân viên theo API đã viết
      setEmployees(response.data.data);
    } catch (error) {
      console.error("Lỗi khi lấy danh sách nhân viên:", error);
      message.error("Lỗi khi lấy danh sách nhân viên");
    } finally {
    }
  };

  // Gọi API khi component được mount
  const teamsList = [
    {
      id: 1,
      name: `TEAM SƠN `,
      members: employees
        .filter((employee) => employee.team_id === "SON")
        .map((employee) => employee.employee_code),
    },

    // {
    //   id: 3,
    //   name: `TEAM CHI `,
    //   members: employees
    //     .filter(employee => employee.team_id === 'CHI')
    //     .map(employee => employee.employee_code)
    // },
    {
      id: 4,
      name: `TEAM LẺ `,
      members: employees
        .filter((employee) => employee.team_id === "LE")
        .map((employee) => employee.employee_code),
    },
    {
      id: 5,
      name: `TEAM TUẤN ANH `,
      members: employees
        .filter((employee) => employee.team_id === "TUANANH")
        .map((employee) => employee.employee_code),
    },
    {
      id: 6,
      name: `TEAM DIỆN `,
      members: employees
        .filter((employee) => employee.team_id === "DIEN")
        .map((employee) => employee.employee_code),
    },

    // {
    //   id: 8,
    //   name: `TEAM DIỆU`,
    //   members: employees
    //     .filter((employee) => employee.team_id === "DIEU")
    //     .map((employee) => employee.employee_code),
    // },
    {
      id: 9,
      name: `TEAM PHI`,
      members: employees
        .filter((employee) => employee.team_id === "PHI")
        .map((employee) => employee.employee_code),
    },
  ];

  const fetchNamePage = async () => {
    try {
      const response = await axios.get("/api/pageName");
      setData(response.data.data); // Danh sách đơn hàng
      // Tải lại danh sách xong thì đối chiếu token lại cho các dòng đang hiển thị
      setMktTokenRefreshTick((t) => t + 1);
    } catch (error) {
      console.error("Lỗi khi lấy đơn hàng:", error);
    }
  };
  // Lưu đơn hàng vào localStorage mỗi khi orders thay đổi (chỉ chạy trên client)

  const leadTeamMembers = useMemo(() => {
    return employees
      .filter((employee) => employee.team_id === currentUser.team_id)
      .map((employee) => employee.name);
  }, [employees, currentUser.team_id]);

  const mktOptions = employees
    .filter((order) => order.position_team === "mkt")
    .map((order) => order.name);

  // ============ Phân công Sale theo ca (3 ngày gần nhất) ============

  // Định nghĩa ca theo giờ VN
  // Thứ 2–Thứ 7 (4 ca): sáng 5:30–8:30, trưa 12:00–14:00, hành chính 8:30–12:00 + 14:00–18:00, tối 18:00–23:00
  // Chủ nhật (3 ca): sáng 5:30–12:00, chiều 12:00–18:00, tối 18:00–23:00
  const SHIFTS_WEEKDAY = [
    { key: "morning", label: "Sáng", time: "05:30 – 08:30" },
    { key: "office", label: "Hành chính", time: "08:30 – 12:00 & 14:00 – 18:00" },
    { key: "noon", label: "Trưa", time: "12:00 – 14:00" },
    { key: "evening", label: "Tối", time: "18:00 – 23:00" },
  ];
  const SHIFTS_SUNDAY = [
    { key: "sunday-morning", label: "Sáng", time: "05:30 – 12:00" },
    { key: "sunday-afternoon", label: "Chiều", time: "12:00 – 18:00" },
    { key: "sunday-evening", label: "Tối", time: "18:00 – 23:00" },
  ];

  // 5 hàng cố định theo label — mỗi hàng biết key nào dùng cho T2–T7, key nào cho CN
  const SHIFTS_BY_LABEL = [
    { label: "Sáng",         weekdayKey: "morning",         sundayKey: "sunday-morning",    timeWeekday: "05:30 – 08:30", timeSunday: "05:30 – 12:00" },
    { label: "Hành chính",  weekdayKey: "office",          sundayKey: null,                timeWeekday: "08:30 – 12:00 & 14:00 – 18:00" },
    { label: "Trưa",         weekdayKey: "noon",            sundayKey: null,                timeWeekday: "12:00 – 14:00" },
    { label: "Chiều",        weekdayKey: null,              sundayKey: "sunday-afternoon",   timeSunday: "12:00 – 18:00" },
    { label: "Tối",          weekdayKey: "evening",         sundayKey: "sunday-evening",    timeWeekday: "18:00 – 23:00", timeSunday: "18:00 – 23:00" },
  ];

  function getShiftForDay(labelRow, day) {
    const key = day.isSunday ? labelRow.sundayKey : labelRow.weekdayKey;
    const time = day.isSunday ? labelRow.timeSunday : labelRow.timeWeekday;
    if (!key || !time) return null;
    return { key, label: labelRow.label, time };
  }

  // Xác định ca hiện tại theo giờ VN — trả về { dateKey, shiftKey } hoặc null
  function getCurrentShiftVN() {
    try {
      const now = new Date();
      const vnParts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(now);
      const get = (t) => vnParts.find((p) => p.type === t)?.value;
      const day = get("day");
      const month = get("month");
      const year = get("year");
      const hour = parseInt(get("hour"), 10);
      const minute = parseInt(get("minute"), 10);
      const weekdayStr = get("weekday");
      const dateKey = `${year}-${month}-${day}`;
      const isSunday = weekdayStr === "Sun";
      const timeMin = hour * 60 + minute;
      const inRange = (sh, sm, eh, em) => {
        const start = sh * 60 + sm;
        const end = eh * 60 + em;
        return timeMin >= start && timeMin < end;
      };
      if (isSunday) {
        if (inRange(5, 30, 12, 0)) return { dateKey, shiftKey: "sunday-morning" };
        if (inRange(12, 0, 18, 0)) return { dateKey, shiftKey: "sunday-afternoon" };
        if (inRange(18, 0, 23, 0)) return { dateKey, shiftKey: "sunday-evening" };
        return null;
      }
      if (inRange(5, 30, 8, 30)) return { dateKey, shiftKey: "morning" };
      if (inRange(8, 30, 12, 0)) return { dateKey, shiftKey: "office" };
      if (inRange(12, 0, 14, 0)) return { dateKey, shiftKey: "noon" };
      if (inRange(14, 0, 18, 0)) return { dateKey, shiftKey: "office" };
      if (inRange(18, 0, 23, 0)) return { dateKey, shiftKey: "evening" };
      return null;
    } catch (e) {
      return null;
    }
  }

  // Sinh 3 ngày gần nhất tính từ hôm nay (giờ VN)
  function getThreeDaysVN() {
    const out = [];
    const now = new Date();
    for (let i = 0; i < 3; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      // TEMP: force day 2 (index 2) = Sunday to test CN layout
      
      const vn = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
      }).formatToParts(d);
      const get = (t) => vn.find((p) => p.type === t)?.value;
      const dateKey = `${get("year")}-${get("month")}-${get("day")}`;
      const weekdayStr = get("weekday");
      out.push({
        dateKey,
        weekdayLabel: weekdayStr,
        isSunday: weekdayStr === "Sun",
        shifts: weekdayStr === "Sun" ? SHIFTS_SUNDAY : SHIFTS_WEEKDAY,
      });
    }
    return out;
  }

  const [nowTick, setNowTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setNowTick((x) => x + 1), 60 * 1000);
    return () => clearInterval(t);
  }, []);
  const currentShift = useMemo(() => getCurrentShiftVN(), [nowTick]);
  const threeDays = useMemo(() => getThreeDaysVN(), []);

  const [shiftGridCollapsed, setShiftGridCollapsed] = useState(true);

  const [shiftAssignments, setShiftAssignments] = useState({}); // { dateKey: { shiftKey: [{ sale, teamsMKT: [] }] } }

  // Danh sách sale hợp lệ (salenhapdon / salefull + quocgia = kr)
  const saleOptions = useMemo(() => {
    return employees
      .filter((emp) => {
        if (emp.position !== "salenhapdon" && emp.position !== "salefull") return false;
        if (emp.quocgia !== "kr") return false;
        if (
          currentUser.position === "salenhapdon" ||
          currentUser.position === "salefull"
        ) {
          return emp.name === currentUser.name;
        }
        return true;
      })
      .map((emp) => emp.name);
  }, [employees, currentUser]);

  const teamMKTOptions = useMemo(() => {
    return [
      { value: "SON", label: "TEAM SƠN" },
      { value: "HIEP", label: "TEAM HIỆP" },
      { value: "MANH", label: "TEAM MẠNH" },
      { value: "LE", label: "TEAM LE" },
      { value: "TUANANH", label: "TEAM TUẤN ANH" },
      { value: "DIEN", label: "TEAM DIỆN" },
      { value: "DIENON", label: "TEAM DIỆN ON" },
      { value: "TUNG", label: "TEAM TÙNG" },
      { value: "ANH", label: "TEAM ÁNH" },
      ...mktOptions.map((name) => ({ value: name, label: name })),
    ];
  }, [mktOptions]);

  const isAdminMKT =
    currentUser.position === "admin" ||
    currentUser.position === "managerSALE" ||
    currentUser.position === "leadSALE" ||
    currentUser.position === "salenhapdon" ||
    currentUser.position === "salefull";

  // Helper: lấy slot cho 1 ca — luôn trả về đúng 5 dòng (T2–T7) hoặc 3 dòng (CN)
  const getShiftSlots = (dateKey, shiftKey, _isSunday) => {
    const expectedRows = 5;
    const existing = shiftAssignments[dateKey]?.[shiftKey] || [];
    const slots = existing.map((s) => ({
      sale: s.sale || "",
      teamsMKT: Array.isArray(s.teamsMKT) ? s.teamsMKT : [],
    }));
    while (slots.length < expectedRows) slots.push({ sale: "", teamsMKT: [] });
    return slots.slice(0, expectedRows);
  };

  const updateShiftSlot = (dateKey, shiftKey, _isSunday, index, patch) => {
    const expectedRows = 5;
    const existing = shiftAssignments[dateKey]?.[shiftKey] || [];
    const slots = existing.map((s) => ({
      sale: s.sale || "",
      teamsMKT: Array.isArray(s.teamsMKT) ? s.teamsMKT : [],
    }));
    while (slots.length < expectedRows) slots.push({ sale: "", teamsMKT: [] });
    const current = slots[index] || { sale: "", teamsMKT: [] };
    const updated = { ...current, ...patch };
    if (patch.sale !== undefined && !patch.sale) {
      updated.teamsMKT = [];
      updated.sale = "";
    }
    slots[index] = updated;
    setShiftAssignments((prev) => ({
      ...prev,
      [dateKey]: { ...(prev[dateKey] || {}), [shiftKey]: slots },
    }));
  };

  const handleAssignShift = async (dateKey, shiftKey, slots) => {
    try {
      const clean = (slots || [])
        .filter((s) => s && s.sale)
        .map((s) => ({
          date: dateKey,
          shift: shiftKey,
          sale: s.sale,
          teamsMKT: Array.isArray(s.teamsMKT) ? s.teamsMKT : [],
        }));
      console.log("[DEBUG] handleAssignShift payload:", {
        dateKey,
        shiftKey,
        slots,
        clean,
      });
      await axios.delete("/api/shift-assignments", {
        data: { date: dateKey, shift: shiftKey },
      });
      if (clean.length > 0) {
        await axios.put("/api/shift-assignments", { assignments: clean });
      }
      message.success("Đã lưu phân công ca");
      fetchShiftAssignments();
    } catch (error) {
      console.error(error);
      message.error("Lỗi khi lưu phân công ca");
    }
  };

  const fetchShiftAssignments = async () => {
    try {
      const response = await axios.get("/api/shift-assignments");
      const docs = response.data?.data || [];
      const map = {};
      for (const d of docs) {
        if (!d.sale) continue;
        if (!map[d.date]) map[d.date] = {};
        if (!map[d.date][d.shift]) map[d.date][d.shift] = [];
        const teams = Array.isArray(d.teamsMKT)
          ? d.teamsMKT
          : d.teamMKT
            ? [d.teamMKT]
            : [];
        map[d.date][d.shift].push({ sale: d.sale, teamsMKT: teams });
      }
      setShiftAssignments(map);
      console.log("[DEBUG] fetchShiftAssignments loaded:", {
        totalDocs: docs.length,
        dateKeys: Object.keys(map),
        map,
      });
    } catch (error) {
      console.error("[DEBUG] Lỗi khi lấy shiftAssignments:", error);
    }
  };

  // Lấy lịch sử chia ca của tất cả nhân viên (mặc định 30 ngày gần nhất)
  const fetchShiftHistory = async () => {
    setHistoryLoading(true);
    try {
      const now = new Date();
      const start = new Date(now);
      start.setDate(start.getDate() - 30);
      const end = new Date(now);
      end.setDate(end.getDate() + 7);
      const fmt = (d) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const res = await axios.get("/api/shift-assignments", {
        params: { from: fmt(start), to: fmt(end) },
      });
      const docs = res.data?.data || [];
      const rows = [];
      for (const d of docs) {
        if (!d.sale) continue;
        const teams = Array.isArray(d.teamsMKT)
          ? d.teamsMKT
          : d.teamMKT
            ? [d.teamMKT]
            : [];
        rows.push({
          date: d.date,
          shift: d.shift,
          sale: d.sale,
          teamsMKT: teams.join(", ") || "—",
          updatedAt: d.updatedAt
            ? new Date(d.updatedAt).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })
            : "",
        });
      }
      rows.sort((a, b) => (a.date === b.date ? 0 : a.date > b.date ? -1 : 1));
      setHistoryRows(rows);
    } catch (error) {
      console.error("[DEBUG] Lỗi khi lấy lịch sử chia ca:", error);
      message.error("Lỗi khi tải lịch sử chia ca");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleOpenHistory = async () => {
    setHistoryOpen(true);
    setHistoryRows([]);
    await fetchShiftHistory();
  };

  useEffect(() => {
    fetchShiftAssignments();
    const t = setInterval(fetchShiftAssignments, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.BroadcastChannel) return;
    const channel = new BroadcastChannel("team-updated");
    channel.onmessage = () => fetchShiftAssignments();
    return () => channel.close();
  }, []);

  const filteredData = useMemo(() => {
    let tempData = [];

    console.log("[DEBUG] === filteredData START ===", {
      currentUserName: currentUser.name,
      currentUserPosition: currentUser.position,
      currentUserPositionTeam: currentUser.position_team,
      currentUserTeamId: currentUser.team_id,
      currentUserAssignedTeam: currentUser.assignedTeam,
      currentUserAssignedTeams: currentUser.assignedTeams,
      totalData: data.length,
      totalActiveData: data.filter((r) => r.status === true).length,
      dataSample: data.slice(0, 2).map((r) => ({
        pageName: r.pageName,
        employee: r.employee,
        status: r.status,
      })),
    });

    if (
      currentUser.position === "admin" ||
      currentUser.position === "managerMKT" ||
      currentUser.position === "leadSALE" ||
      currentUser.position === "managerSALE"
    ) {
      console.log("[DEBUG] BRANCH: admin/managerMKT/leadSALE/managerSALE");
      // Admin + Manager MKT + Lead sale + Manager sale: thấy tất cả page
      tempData = data;
    } else if (
      currentUser.position === "salenhapdon" ||
      currentUser.position === "salefull"
    ) {
      console.log("[DEBUG] BRANCH: salenhapdon/salefull");
      // Sale nhập đơn + sale full:
      // 1) ƯU TIÊN: lấy teamsMKT từ shiftAssignments của user (mọi ca/mọi ngày đã phân công)
      // 2) FALLBACK: dùng assignedTeams/assignedTeam/team_id gắn sẵn trên employee
      const assignedTeams =
        Array.isArray(currentUser.assignedTeams) &&
        currentUser.assignedTeams.length > 0
          ? currentUser.assignedTeams
          : currentUser.assignedTeam
            ? [currentUser.assignedTeam]
            : currentUser.team_id
              ? [currentUser.team_id]
              : [];

      // ===== DEBUG LOG =====
      const csDebug = getCurrentShiftVN();
      console.log("[DEBUG] Filter salenhapdon/salefull:", {
        currentUserName: currentUser.name,
        currentUserPosition: currentUser.position,
        assignedTeams,
        currentShiftVN: csDebug,
        shiftAssignmentsKeys: Object.keys(shiftAssignments || {}),
      });

      // Chỉ lấy teamsMKT từ CA HIỆN TẠI theo giờ Việt Nam (không gộp ca cũ)
      let shiftTeams = [];
      const cs = getCurrentShiftVN();
      if (cs && shiftAssignments?.[cs.dateKey]?.[cs.shiftKey]) {
        const slots = shiftAssignments[cs.dateKey][cs.shiftKey] || [];
        for (const slot of slots) {
          if (
            slot?.sale &&
            slot.sale === currentUser.name &&
            Array.isArray(slot.teamsMKT) &&
            slot.teamsMKT.length > 0
          ) {
            shiftTeams = [...shiftTeams, ...slot.teamsMKT];
          }
        }
      }
      shiftTeams = Array.from(new Set(shiftTeams));

      console.log("[DEBUG] shiftTeams from CURRENT shift only:", shiftTeams);

      // Ưu tiên SHIFT filter (chỉ khi tìm được team)
      if (shiftTeams.length > 0) {
        const teamMembers = employees
          .filter((emp) => emp.team_id && shiftTeams.includes(emp.team_id))
          .map((emp) => emp.name);
        console.log("[DEBUG] Using SHIFT filter:", {
          shiftTeams,
          teamMembersFound: teamMembers,
          totalMatchingPages: data.filter(
            (r) => r.status === true && teamMembers.includes(r.employee),
          ).length,
        });
        tempData = data.filter(
          (record) =>
            record.status === true && teamMembers.includes(record.employee),
        );
      } else if (assignedTeams.length > 0) {
        // Fallback: logic cũ
        const teamMembers = employees
          .filter((emp) => emp.team_id && assignedTeams.includes(emp.team_id))
          .map((emp) => emp.name);
        console.log("[DEBUG] Using FALLBACK filter (no shift assignment):", {
          assignedTeams,
          teamMembersFound: teamMembers,
          totalMatchingPages: data.filter(
            (r) => r.status === true && teamMembers.includes(r.employee),
          ).length,
        });
        tempData = data.filter(
          (record) =>
            record.status === true && teamMembers.includes(record.employee),
        );
      } else {
        console.log("[DEBUG] salenhapdon/salefull: no shiftTeams, no assignedTeams — empty");
        tempData = [];
      }
    } else if (currentUser.position === "salexuly") {
      console.log("[DEBUG] BRANCH: salexuly");
      // Sale online + sale xử lý: chỉ thấy page có status: true
      tempData = data.filter((record) => record.status === true);
    } else if (currentUser.position_team === "sale") {
      console.log("[DEBUG] BRANCH: position_team=sale");
      // Tất cả nhân viên sale khác: chỉ thấy page có status: true
      tempData = data.filter((record) => record.status === true);
    } else if (currentUser.position === "lead") {
      console.log("[DEBUG] BRANCH: lead");
      tempData = data.filter((record) =>
        leadTeamMembers.includes(record.employee),
      );
    } else {
      console.log("[DEBUG] BRANCH: else (own name only)");
      tempData = data.filter((record) => record.employee === currentUser.name);
    }

    if (appliedSearchText) {
      tempData = tempData.filter(
        (record) =>
          record.pageName
            .toLowerCase()
            .includes(appliedSearchText.toLowerCase()) ||
          record.employee
            .toLowerCase()
            .includes(appliedSearchText.toLowerCase()),
      );
    }

    // Bộ lọc "Chỉ page đang hoạt động" (status === true)
    if (activeOnly) {
      tempData = tempData.filter((record) => record.status === true);
    }

    if (startDate && endDate) {
      tempData = tempData.filter((record) => {
        const recordDate = dayjs(record.createdAt);
        return (
          recordDate.isAfter(startDate.startOf("day")) &&
          recordDate.isBefore(endDate.endOf("day"))
        );
      });
    }

    if (selectedTeam) {
      // lọc theo team_id
      const teamMembers = employees
        .filter((emp) => emp.team_id === selectedTeam)
        .map((emp) => emp.name);
      tempData = tempData.filter((record) =>
        teamMembers.includes(record.employee),
      );
    }

    console.log("[DEBUG] filteredData result:", {
      total: tempData.length,
      sample: tempData.slice(0, 3).map((r) => ({
        pageName: r.pageName,
        employee: r.employee,
        status: r.status,
      })),
    });
    return tempData;
  }, [
    data,
    currentUser,
    leadTeamMembers,
    appliedSearchText,
    startDate,
    endDate,
    selectedTeam,
    employees,
    activeOnly,
    shiftAssignments,
    nowTick,
  ]);

  // 🔑 Đối chiếu Page Token cho CHỈ CÁC DÒNG ĐANG HIỂN THỊ (theo trang/phân trang hiện tại).
  // Nhãn nút: có token còn hạn HOẶC đã có Page ID -> "Tiếp thị lại";
  // thiếu cả hai -> "Cần nhập ID"; đang kiểm tra -> "Đang kiểm tra token…"; lỗi -> "Lỗi kiểm tra ↻".
  const mktSortedData = useMemo(
    () => [...filteredData].sort((a, b) => a.employee?.localeCompare(b.employee) || 0),
    [filteredData],
  );
  const mktMaxPage = Math.max(1, Math.ceil(mktSortedData.length / mktTableView.pageSize));
  const mktSafePage = Math.min(mktTableView.current || 1, mktMaxPage);
  const mktVisibleRecords = useMemo(() => {
    const start = (mktSafePage - 1) * mktTableView.pageSize;
    return mktSortedData.slice(start, start + mktTableView.pageSize);
  }, [mktSortedData, mktSafePage, mktTableView.pageSize]);

  const mktCheckTokens = async (records) => {
    const list = (records || []).filter((r) => r && r.pageName && r.key !== undefined && r.key !== null);
    if (!list.length) return;
    const seq = ++mktTokenCheckSeqRef.current;
    setMktTokenStatusByKey((prev) => {
      const next = { ...prev };
      for (const r of list) {
        next[String(r.key)] = { status: "checking", hasToken: false, hasTokenAny: false, tokenExpired: false, pageId: String(r.pageId || "").replace(/\D/g, ""), expiresAt: null };
      }
      return next;
    });
    try {
      const res = await axios.post("/api/mktqueue", {
        mode: "check-batch",
        pages: list.map((r) => ({ key: r.key, recordKey: r.key, pageName: r.pageName, pageId: r.pageId || "" })),
      });
      if (seq !== mktTokenCheckSeqRef.current) return; // đã có lượt kiểm tra mới hơn
      const byKey = new Map();
      for (const item of res.data?.results || []) byKey.set(String(item.key), item);
      setMktTokenStatusByKey((prev) => {
        const next = { ...prev };
        for (const r of list) {
          const item = byKey.get(String(r.key));
          next[String(r.key)] = item
            ? { status: "ready", hasToken: !!item.hasToken, hasTokenAny: !!item.hasTokenAny || !!item.tokenExists, tokenExpired: !!item.tokenExpired, pageId: String(item.pageId || r.pageId || "").replace(/\D/g, ""), expiresAt: item.expiresAt || null }
            : { status: "error", hasToken: false, hasTokenAny: false, tokenExpired: false, pageId: String(r.pageId || "").replace(/\D/g, ""), expiresAt: null };
        }
        return next;
      });
    } catch (e) {
      if (seq !== mktTokenCheckSeqRef.current) return;
      console.warn("mktCheckTokens failed:", e?.response?.data?.error || e?.message);
      setMktTokenStatusByKey((prev) => {
        const next = { ...prev };
        for (const r of list) {
          next[String(r.key)] = { status: "error", hasToken: false, hasTokenAny: false, tokenExpired: false, pageId: String(r.pageId || "").replace(/\D/g, ""), expiresAt: null };
        }
        return next;
      });
    }
  };

  const mktVisibleSig = useMemo(
    () => mktVisibleRecords.map((r) => `${r.key}|${r.pageName}|${String(r.pageId || "").replace(/\D/g, "")}`).join("\n"),
    [mktVisibleRecords],
  );
  useEffect(() => {
    const sig = `${mktTokenRefreshTick}\n${mktVisibleSig}`;
    if (!mktVisibleSig) {
      mktTokenLastSigRef.current = sig;
      return;
    }
    if (mktTokenLastSigRef.current === sig) return;
    mktTokenLastSigRef.current = sig;
    mktCheckTokens(mktVisibleRecords);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mktVisibleSig, mktTokenRefreshTick]);

  const mktRetryTokenCheck = (record) => {
    if (!record) return;
    mktCheckTokens([record]);
  };

  const mktOpenPageIdModal = (record) => {
    setMktPendingRecord(record);
    setMktPageIdInput(String(record?.pageId || ""));
    setMktPageIdModalOpen(true);
  };

  const handleAdd = async () => {
    if (!pageName || !selectedEmployee) {
      message.error("Vui lòng nhập đầy đủ thông tin");
      return;
    }
    try {
      const response = await axios.post("/api/pageName", {
        pageName,
        employee: selectedEmployee,
        employee_code: currentUser.employee_code,
      });
      message.success(response.data.message);
      // Làm mới danh sách đơn hàng sau khi thêm
      fetchNamePage();
      // Reset form
      setPageName("");
      setSelectedEmployee(null);
    } catch (error) {
      console.error(error.response?.data?.error || error.message);
      message.error(error.response?.data?.error || "Lỗi khi thêm đơn hàng");
    }
  };
  const handleDelete = async (key) => {
    try {
      const response = await axios.delete(`/api/pageName/${key}`);
      message.success(response.data.message);
      // Làm mới danh sách đơn hàng sau khi xóa
      fetchNamePage();
    } catch (error) {
      console.error(error.response?.data?.error || error.message);
      message.error(error.response?.data?.error || "Lỗi khi xóa đơn hàng");
    }
  };

  const handleEdit = (record) => {
    setEditingRecord(record);
    setEditPageName(record.pageName);
    setEditEmployee(record.employee);
    setEditModalOpen(true);
  };

  const handleCloseEdit = () => {
    setEditModalOpen(false);
    setEditingRecord(null);
    setEditPageName("");
    setEditEmployee(null);
  };

  const handleSaveEdit = async () => {
    if (!editingRecord) return;
    try {
      const updateData = {
        pageName: editPageName,
        employee: editEmployee,
      };
      await axios.put(`/api/pageName/${editingRecord.key}`, updateData);
      message.success("Đã cập nhật tên page !");
      fetchNamePage();
      handleCloseEdit();
    } catch (error) {
      console.error(error.response?.data?.error || error.message);
      message.error(error.response?.data?.error || "Lỗi khi cập nhật tên page");
    }
  };

  const handleToggleStatus = async (record, checked) => {
    try {
      await axios.put(`/api/pageName/${record.key}`, { status: checked });
      message.success(
        checked ? "Đã bật trạng thái hoạt động" : "Đã tắt trạng thái hoạt động",
      );
      fetchNamePage();
    } catch (error) {
      console.error(error.response?.data?.error || error.message);
      message.error(
        error.response?.data?.error || "Lỗi khi cập nhật trạng thái",
      );
    }
  };

  const handleToggleStatus2 = async (record, checked) => {
    try {
      await axios.put(`/api/pageName/${record.key}`, { status2: checked });
      message.success(
        checked ? "Đã bật trạng thái 2" : "Đã tắt trạng thái 2",
      );
      fetchNamePage();
    } catch (error) {
      console.error(error.response?.data?.error || error.message);
      message.error(
        error.response?.data?.error || "Lỗi khi cập nhật trạng thái 2",
      );
    }
  };

  const handleSaveSaleReports = async () => {
    const updates = Object.entries(tempSaleReports);
    if (updates.length === 0) {
      message.warning("Không có thay đổi nào để lưu");
      return;
    }
    try {
      const savedAt = new Date().toISOString();
      await Promise.all(
        updates.map(([key, saleReport]) =>
          axios.put(`/api/pageName/${key}`, {
            saleReport,
            saleReportUpdatedAt: savedAt,
            saleReportUpdatedBy: currentUser?.name || currentUser?.email || "",
          }),
        ),
      );
      message.success(`Đã lưu ${updates.length} trạng thái Sale Báo`);
      setTempSaleReports({});
      fetchNamePage();
    } catch (error) {
      console.error(error);
      message.error("Lỗi khi lưu trạng thái Sale Báo");
    }
  };

  const handleSaveSaleMessages = async () => {
    const updates = Object.entries(tempSaleMessages);
    if (updates.length === 0) {
      message.warning("Không có thay đổi mẫu tin nhắn để lưu");
      return;
    }
    try {
      const savedAt = new Date().toISOString();
      await Promise.all(
        updates.map(([key, saleMessage]) =>
          axios.put(`/api/pageName/${key}`, {
            saleMessage,
            saleMessageUpdatedAt: savedAt,
            saleMessageUpdatedBy: currentUser?.name || currentUser?.email || "",
          }),
        ),
      );
      message.success(`Đã lưu ${updates.length} mẫu tin nhắn sale`);
      setTempSaleMessages({});
      fetchNamePage();
    } catch (error) {
      console.error(error);
      message.error("Lỗi khi lưu mẫu tin nhắn sale");
    }
  };

  const handleResetSaleReports = async () => {
    const recordsInTable = filteredData;
    // Chỉ reset những page đang hoạt động (status = true)
    const recordsToReset = recordsInTable.filter(
      (record) => record.status === true,
    );
    if (recordsInTable.length === 0) {
      message.warning("Không có đơn nào trong bảng để reset");
      return;
    }
    if (recordsToReset.length === 0) {
      message.warning("Không có page nào đang hoạt động (status = true) để reset");
      return;
    }
    try {
      const savedAt = new Date().toISOString();
      await Promise.all(
        recordsToReset.map((record) =>
          axios.put(`/api/pageName/${record.key}`, {
            saleReport: "",
            saleReportUpdatedAt: null,
            saleReportUpdatedBy: null,
          }),
        ),
      );
      message.success(`Đã reset ${recordsToReset.length} đơn đang hoạt động về trống`);
      setTempSaleReports({});
      fetchNamePage();
    } catch (error) {
      console.error(error);
      message.error("Lỗi khi reset Sale Báo");
    }
  };

  const handleSaveNoteMKT = async (recordKey) => {
    const noteMKT = tempNoteMKT[recordKey];
    if (noteMKT === undefined || noteMKT === null) {
      message.warning("Chưa có thay đổi ghi chú để lưu");
      return;
    }
    try {
      setSavingNoteKey(recordKey);
      await axios.put(`/api/pageName/${recordKey}`, { noteMKT });
      message.success("Đã lưu ghi chú MKT");
      setTempNoteMKT((prev) => {
        const next = { ...prev };
        delete next[recordKey];
        return next;
      });
      fetchNamePage();
    } catch (error) {
      console.error(error);
      message.error("Lỗi khi lưu ghi chú MKT");
    } finally {
      setSavingNoteKey(null);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    messageApi.success(`  Đã copy: ${text}`);
  };

  // 🗂️ Kho câu riêng: tải câu hiện tại của nick đang đăng nhập để soạn/sửa.
  const mktLoadTemplate = async () => {
    if (!currentUser?.name) return;
    setMktTemplateLoading(true);
    try {
      const res = await axios.post("/api/mktqueue", {
        mode: "template-get",
        employeeName: currentUser.name,
      });
      const t = res.data?.template;
      if (t) {
        setMktTemplateText(String(t.sourceText || ""));
        setMktTemplateImages(Array.isArray(t.images) ? t.images : []);
        setMktTemplateUsePersonal(t.usePersonal !== false);
        setMktTemplateSourceLang(t.sourceLang || "vi");
        setMktTemplateStatus(t.status || "");
        setMktTemplateUpdatedAt(t.updatedAt || null);
      }
    } catch (e) {
      console.error("mktLoadTemplate:", e?.response?.data || e?.message);
    } finally {
      setMktTemplateLoading(false);
    }
  };

  const mktToggleTemplatePanel = () => {
    setMktTemplatePanelOpen((open) => {
      if (!open) mktLoadTemplate();
      return !open;
    });
  };

  // Tải ảnh từ máy lên -> data:image base64 (tối đa 1.8MB/ảnh để bản base64 không vượt giới hạn lưu trên server, 5 ảnh/câu).
  const mktHandleTemplateFiles = (files) => {
    const list = Array.from(files || []).slice(0, 5);
    list.forEach((file) => {
      if (!String(file.type || "").startsWith("image/")) {
        messageApi.error(`File "${file.name}" không phải ảnh.`);
        return;
      }
      if (file.size > 1.8 * 1024 * 1024) {
        messageApi.error(`Ảnh "${file.name}" quá lớn (tối đa 1.8MB/ảnh).`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setMktTemplateImages((prev) => (prev.length >= 5 ? prev : [...prev, String(reader.result || "")]));
      };
      reader.onerror = () => messageApi.error(`Không đọc được ảnh "${file.name}".`);
      reader.readAsDataURL(file);
    });
  };

  const mktAddTemplateImageUrl = () => {
    const url = String(mktTemplateImageUrl || "").trim();
    if (!/^https?:\/\/\S+$/i.test(url)) {
      messageApi.warning("Vui lòng dán link ảnh hợp lệ (http:// hoặc https://).");
      return;
    }
    setMktTemplateImages((prev) => (prev.length >= 5 ? prev : [...prev, url]));
    setMktTemplateImageUrl("");
  };

  // Lưu câu mới = ghi đè kho cũ của nick này; máy vận hành sẽ tự dịch sang các ngôn ngữ còn lại.
  // Không tích "dùng câu này" thì job dùng kho câu chung set sẵn trên máy vận hành.
  const mktSaveTemplate = async () => {
    if (!currentUser?.name) {
      messageApi.error("Chưa xác định được nick đang đăng nhập.");
      return;
    }
    if (mktTemplateUsePersonal && !String(mktTemplateText || "").trim() && mktTemplateImages.length === 0) {
      messageApi.warning("Chưa nhập câu tiếp thị và chưa có ảnh nào. Hoặc bỏ tích “dùng câu này” để dùng câu chung máy vận hành.");
      return;
    }
    setMktTemplateSaving(true);
    try {
      const res = await axios.post("/api/mktqueue", {
        mode: "template-save",
        employeeName: currentUser.name,
        sourceLang: mktTemplateSourceLang || "vi",
        sourceText: mktTemplateText || "",
        images: mktTemplateImages,
        usePersonal: mktTemplateUsePersonal,
      });
      const t = res.data?.template;
      if (t) {
        setMktTemplateStatus(t.status || "");
        setMktTemplateUpdatedAt(t.updatedAt || null);
      }
      messageApi.success(
        mktTemplateUsePersonal
          ? "✅ Đã gửi câu sang máy vận hành. Máy vận hành sẽ tự dịch sang các ngôn ngữ còn lại và lưu vào kho riêng của bạn (câu cũ đã được thay bằng câu mới)."
          : "✅ Đã tắt dùng câu riêng. Các lượt “Tiếp thị lại” của bạn sẽ dùng kho câu chung trên máy vận hành."
      );
    } catch (e) {
      const d = e?.response?.data || {};
      messageApi.error(d.error || e?.message || "Không gửi được câu tiếp thị sang máy vận hành");
      console.error("mktSaveTemplate:", d || e?.message);
    } finally {
      setMktTemplateSaving(false);
    }
  };

  // 📣 Gửi Page vào Hàng đợi tiếp thị dùng chung (web_app qua proxy /api/mktqueue).
  // Server LMC check kho Page Token dùng chung + luật chờ 4h/chặn trùng phía web_app.
  // usePersonal: true = dùng kho câu riêng của nick bấm; false = dùng câu chung máy vận hành.
  const mktEnqueue = async (record, pageIdOverride, usePersonalOverride) => {
    const res = await axios.post("/api/mktqueue", {
      mode: "enqueue",
      recordKey: record?.key,
      pageName: record?.pageName,
      employeeName: currentUser?.name || "",
      pageId: pageIdOverride || record?.pageId || "",
      // Không gửi usePersonal mặc định: server tự đọc lựa chọn đã Lưu trong kho của nick bấm
      // (tránh reload trang là state mặc định true ghi đè lựa chọn "dùng câu chung" đã lưu).
      ...(usePersonalOverride !== undefined ? { usePersonal: !!usePersonalOverride } : {}),
    });
    return res.data;
  };

  const handleMarketingQueue = async (record) => {
    if (!record?.pageName || mktBusyKey !== null) return;
    setMktBusyKey(record.key);
    try {
      // Server tự check: đã có Page Token trong kho dùng chung chưa, đã có Page ID chưa.
      const data = await mktEnqueue(record);
      if (data?.needPageId) {
        setMktPendingRecord(record);
        setMktPageIdInput(String(record.pageId || ""));
        setMktPageIdModalOpen(true);
        return;
      }
      if (data?.ok) {
        messageApi.success(
          `📣 Đã đưa Page "${record.pageName}" vào hàng đợi tiếp thị (vị trí #${data.position ?? "?"}).` +
            (data.needTokenFetch
              ? " Page chưa có Page Token — máy vận hành sẽ tự lấy token khi tới lượt."
              : ""),
        );
        // Chỉ cập nhật trạng thái token của ĐÚNG dòng vừa bấm — KHÔNG tải lại
        // danh sách/không kiểm tra lại token của các dòng đang hiển thị khác.
        setMktTokenStatusByKey((prev) => ({
          ...prev,
          [String(record.key)]: {
            status: "ready",
            hasToken: !!data.hasToken,
            hasTokenAny: !!data.hasTokenAny,
            tokenExpired: !!data.tokenExpired,
            pageId: String(data.pageId || record.pageId || "").replace(/\D/g, ""),
            expiresAt: prev[String(record.key)]?.expiresAt || null,
          },
        }));
      }
    } catch (err) {
      const d = err?.response?.data || {};
      if (d.needPageId) {
        setMktPendingRecord(record);
        setMktPageIdInput(String(record.pageId || ""));
        setMktPageIdModalOpen(true);
      } else {
        messageApi.error(d.error || err?.message || "Không gửi được vào hàng đợi tiếp thị");
      }
      console.error("handleMarketingQueue:", err?.response?.data || err?.message);
    } finally {
      setMktBusyKey(null);
    }
  };

  const handleMarketingPageIdSave = async () => {
    const record = mktPendingRecord;
    if (!record) return;
    const pageId = String(mktPageIdInput || "").replace(/\D/g, "");
    if (!pageId) {
      messageApi.warning("Vui lòng nhập Page ID (chỉ gồm chữ số).");
      return;
    }
    setMktPageIdSaving(true);
    try {
      // Lưu Page ID vào bản ghi LMC + đưa Page vào hàng đợi luôn (server làm cả hai).
      const data = await mktEnqueue(record, pageId);
      if (data?.ok) {
        messageApi.success(
          `✅ Đã lưu Page ID ${pageId} và đưa Page "${record.pageName}" vào hàng đợi tiếp thị (vị trí #${data.position ?? "?"}).` +
            (data.needTokenFetch
              ? " Máy vận hành sẽ lấy Page Token cho Page này khi tới lượt."
              : ""),
        );
        setMktPageIdModalOpen(false);
        setMktPendingRecord(null);
        setMktPageIdInput("");
        // Đã có Page ID -> nhãn dòng chuyển ngay sang "Tiếp thị lại".
        // KHÔNG tải lại danh sách/không kiểm tra lại token của các dòng khác.
        setMktTokenStatusByKey((prev) => ({
          ...prev,
          [String(record.key)]: {
            status: "ready",
            hasToken: !!data.hasToken,
            hasTokenAny: !!data.hasTokenAny,
            tokenExpired: !!data.tokenExpired,
            pageId,
            expiresAt: prev[String(record.key)]?.expiresAt || null,
          },
        }));
      }
    } catch (err) {
      const d = err?.response?.data || {};
      messageApi.error(d.error || err?.message || "Không lưu được Page ID / không gửi được vào hàng đợi");
      console.error("handleMarketingPageIdSave:", err?.response?.data || err?.message);
    } finally {
      setMktPageIdSaving(false);
    }
  };
  const viaColumns = [
    {
      title: "STT",
      render: (_, __, index) => index + 1,
      width: 80,
    },
    {
      title: "Link Via",
      dataIndex: "link",
      render: (text, record) => {
        if (editingViaId === record._id) {
          return (
            <Input
              value={tempViaLink}
              onChange={(e) => setTempViaLink(e.target.value)}
              style={{ borderRadius: 8 }}
            />
          );
        }
        return (
          <div className="pages-name-cell">
            <span
              className="pages-name-text"
              style={{ flex: 1, wordBreak: "break-all" }}
            >
              {text || "—"}
            </span>
            <button
              className="pages-copy-btn"
              onClick={() => handleCopy(text)}
              style={{ flexShrink: 0 }}
            >
              <CopyOutlined style={{ fontSize: 14 }} />
              Copy
            </button>
          </div>
        );
      },
    },
    {
      title: "Hành động",
      width: 160,
      render: (_, record) => (
        <Space>
          {editingViaId === record._id ? (
            <button
              className="btn-prod-success pages-action-btn"
              onClick={() => saveVia(record)}
            >
              Lưu
            </button>
          ) : (
            <button
              className="btn-prod-info pages-action-btn"
              onClick={() => {
                setEditingViaId(record._id);
                setTempViaLink(record.link);
              }}
            >
              Sửa
            </button>
          )}
          {!record.isEmpty && (
            <Popconfirm
              title="Xóa link này?"
              onConfirm={() => deleteVia(record._id)}
            >
              <button className="btn-prod-danger pages-action-btn">Xóa</button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];
  const columns = [
    {
      title: (
        <span className="pages-table-th">
          <NumberOutlined className="pages-table-th-icon" />
          <span>STT</span>
        </span>
      ),
      key: "stt",
      width: 70,
      align: "center",
      render: (_v, _record, index) => (
        <span className="pages-stt-cell">
          {(mktSafePage - 1) * mktTableView.pageSize + index + 1}
        </span>
      ),
    },
    {
      title: (
        <span className="pages-table-th">
          <FileTextOutlined className="pages-table-th-icon" />
          <span>Tên Page</span>
        </span>
      ),
      dataIndex: "pageName",
      key: "pageName",
      width: 450,
      render: (text, record) => {
        const tokenInfo = mktTokenStatusByKey[String(record?.key)];
        const knownPageId = String(tokenInfo?.pageId || record?.pageId || "").replace(/\D/g, "");
        const isChecking = !tokenInfo || tokenInfo.status === "checking";
        const isError = tokenInfo?.status === "error";
        const canMarket = !!tokenInfo && tokenInfo.status === "ready" && (!!tokenInfo.hasToken || !!knownPageId);
        const isBusyThis = mktBusyKey === record?.key;
        return (
        <div className="pages-name-cell">
          <span className="pages-name-text" style={{ flex: 1 }}>
            {text}
          </span>
          <button
            className="pages-copy-btn"
            style={{
              flexShrink: 0,
              ...(isError
                ? { color: "#b91c1c", borderColor: "#fecaca", background: "#fef2f2" }
                : canMarket
                  ? { color: "#7c3aed", borderColor: "#ddd6fe", background: "#f5f3ff" }
                  : isChecking
                    ? { color: "#6b7280", borderColor: "#e5e7eb", background: "#f9fafb", opacity: 0.75 }
                    : { color: "#be185d", borderColor: "#fbcfe8", background: "#fdf2f8" }),
            }}
            disabled={isBusyThis || mktBusyKey !== null || isChecking}
            onClick={(e) => {
              e.stopPropagation();
              if (isError) {
                mktRetryTokenCheck(record);
              } else if (canMarket) {
                handleMarketingQueue(record);
              } else if (!isChecking) {
                mktOpenPageIdModal(record);
              }
            }}
            title={
              isChecking
                ? `Đang đối chiếu Page Token của "${text}" trong kho dùng chung...`
                : isError
                  ? `Không kiểm tra được Page Token của "${text}". Bấm để thử kiểm tra lại.`
                  : canMarket
                    ? `Thêm Page "${text}"${knownPageId ? ` (ID: ${knownPageId})` : ""} vào hàng đợi tiếp thị`
                    : `Page "${text}" chưa có Page Token trong kho dùng chung và chưa có Page ID. Bấm để nhập Page ID.`
            }
          >
            {canMarket && <RocketOutlined style={{ fontSize: 14 }} />}
            {isBusyThis
              ? "Đang gửi..."
              : isChecking
                ? "Đang kiểm tra token…"
                : isError
                  ? "Lỗi kiểm tra ↻"
                  : canMarket
                    ? "Tiếp thị lại"
                    : "Cần nhập ID"}
          </button>
          <button className="pages-copy-btn" style={{ flexShrink: 0 }} onClick={() => handleCopy(text)}>
            <CopyOutlined style={{ fontSize: 14 }} />
            Copy
          </button>
        </div>
        );
      },
    },
    ...(currentUser.position !== "salenhapdon" &&
    currentUser.position !== "salefull"
      ? [
          {
            title: (
              <span className="pages-table-th">
                <UserOutlined className="pages-table-th-icon" />
                <span>Nhân Viên</span>
              </span>
            ),
            dataIndex: "employee",
            key: "employee",
            render: (text) => (
              <span className="pages-employee-badge">
                <TeamOutlined style={{ fontSize: 12 }} />
                {text}
              </span>
            ),
          },
        ]
      : []),
    {
      title: (
        <span className="pages-table-th">
          <CalendarOutlined className="pages-table-th-icon" />
          <span>Ngày tạo</span>
        </span>
      ),
      dataIndex: "createdAt",
      key: "createdAt",
      render: (value) => {
        const date = new Date(value);
        return (
          <span className="pages-date-badge">
            <CalendarOutlined style={{ fontSize: 12 }} />
            {date.toLocaleDateString("vi-VN")}
          </span>
        );
      },
    },
    ...(currentUser.position !== "salenhapdon" &&
    currentUser.position !== "salefull"
      ? [
          {
            title: (
              <span className="pages-table-th">
                <CheckCircleOutlined className="pages-table-th-icon" />
                <span>Trạng thái</span>
              </span>
            ),
            key: "status",
            width: 110,
            align: "center",
            render: (_, record) => (
              <Switch
                checked={record.status === true}
                onChange={(checked) => handleToggleStatus(record, checked)}
                checkedChildren="ON"
                unCheckedChildren="OFF"
                size="small"
              />
            ),
          },
        ]
      : []),
      
    {
      title: (
        <span className="pages-table-th">
          <FileTextOutlined className="pages-table-th-icon" />
          <span>Ghi chú MKT</span>
        </span>
      ),
      key: "noteMKT",
      width: 260,
      align: "center",
      render: (_, record) => {
        const value =
          tempNoteMKT[record.key] !== undefined
            ? tempNoteMKT[record.key]
            : (record.noteMKT ?? "");
        const dirty =
          tempNoteMKT[record.key] !== undefined &&
          tempNoteMKT[record.key] !== (record.noteMKT ?? "");
        const isSaving = savingNoteKey === record.key;
        const canEdit = !(
          currentUser.position === "salenhapdon" ||
          currentUser.position === "salefull" ||
          currentUser.position === "salexuly"
        );
        return (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <Input.TextArea
              value={value}
              
              placeholder="Nhập ghi chú..."
              autoSize={{ minRows: 1, maxRows: 3 }}
              style={{ flex: 1, minWidth: 0 }}
              onChange={(e) => {
                const v = e.target.value;
                setTempNoteMKT((prev) => ({ ...prev, [record.key]: v }));
              }}
            />
            <Button
              type="primary"
              size="small"
              loading={isSaving}
              disabled={!canEdit || !dirty || currentUser.position_team === "sale"}
              onClick={() => handleSaveNoteMKT(record.key)}
              icon={<SaveOutlined />}
              title="Lưu ghi chú"
            />
          </div>
        );
      },
    },
    {
      title: (
        <div className="pages-sale-report-header">
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <span className="pages-table-th-icon">📊</span>
            <span className="pages-table-th">SALE BÁO</span>
          </div>
          <div style={{ display: "flex", gap: 4, marginTop: 4 }}>
            <button
              type="button"
              className="pages-sale-btn pages-sale-btn-save"
              onClick={handleSaveSaleReports}
              disabled={Object.keys(tempSaleReports).length === 0}
              title="Lưu hàng loạt"
            >
              <CheckCircleOutlined /> Lưu ({Object.keys(tempSaleReports).length}
              )
            </button>
            <button
              disabled={currentUser.position_team === "mkt" }
              type="button"
              className="pages-sale-btn pages-sale-btn-reset"
              onClick={handleResetSaleReports}
              title="Reset tất cả về trống"
            >
              <UndoOutlined />
            </button>
          </div>
        </div>
      ),
      key: "saleReport",
      width: 180,
      align: "center",
      render: (_, record) => (
        <div className="pages-sale-report-cell">
          <Select
            disabled={currentUser.position_team === "mkt"}
            value={tempSaleReports[record.key] ?? record.saleReport ?? undefined}
            onChange={(value) =>
              setTempSaleReports((prev) => ({ ...prev, [record.key]: value }))
            }
            placeholder="Chọn..."
            style={{ width: "100%" }}
            allowClear
            options={[
              { value: "TTL", label: "TTL" },
              { value: "CHƯA MỜI", label: "CHƯA MỜI" },
              { value: "5 NGÀY KO MESS", label: "5 NGÀY KO MESS" },
              
            ]}
          />
          {record.saleReportUpdatedAt && (
            <div
              className="pages-sale-report-meta"
              title={`Lưu lúc ${dayjs(record.saleReportUpdatedAt).format(
                "DD/MM/YYYY HH:mm:ss",
              )}`}
            >
              <ClockCircleOutlined />
              <span>
                {dayjs(record.saleReportUpdatedAt).format("DD/MM HH:mm")}
                {/* {record.saleReportUpdatedBy && (
                  <> · {record.saleReportUpdatedBy}</>
                )} */}
              </span>
            </div>
          )}
        </div>
      ),
    },
    // {
    //   title: "Mẫu tin nhắn sale",
    //   key: "saleMessage",
    //   width: 180,
    //   align: "center",
    //   render: (_, record) => {
    //     const dirty = tempSaleMessages[record.key] !== undefined;
    //     return (
    //       <div className="pages-sale-message-cell">
    //         <Input.TextArea
    //           rows={3}
    //           placeholder="Nhập mẫu tin nhắn..."
    //           value={tempSaleMessages[record.key] ?? record.saleMessage ?? ""}
    //           onChange={(e) =>
    //             setTempSaleMessages((prev) => ({
    //               ...prev,
    //               [record.key]: e.target.value,
    //             }))
    //           }
    //           disabled={currentUser.position_team === "mkt"}
    //         />
    //         {dirty && currentUser.position_team !== "mkt" && (
    //           <Button
    //             type="primary"
    //             size="small"
    //             onClick={handleSaveSaleMessages}
    //             style={{ marginTop: 4 }}
    //           >
    //             Lưu tin nhắn
    //           </Button>
    //         )}
    //         {record.saleMessageUpdatedAt && (
    //           <div
    //             className="pages-sale-report-meta"
    //             title={`Lưu lúc ${dayjs(record.saleMessageUpdatedAt).format(
    //               "DD/MM/YYYY HH:mm:ss",
    //             )}${record.saleMessageUpdatedBy ? ` bởi ${record.saleMessageUpdatedBy}` : ""}`}
    //           >
    //             <ClockCircleOutlined />
    //             <span>
    //               {dayjs(record.saleMessageUpdatedAt).format("DD/MM HH:mm")}
    //               {record.saleMessageUpdatedBy && (
    //                 <> · {record.saleMessageUpdatedBy}</>
    //               )}
    //             </span>
    //           </div>
    //         )}
    //       </div>
    //     );
    //   },
    // },
    ...(currentUser.position === "leaderSALE" || currentUser.name === "Tung99"
      ? [
{
  title: (
    <span className="pages-table-th">
      <CheckCircleOutlined className="pages-table-th-icon" />
      <span>Tắt (lên đơn)</span>
    </span>
  ),
  key: "status2",
  width: 110,
  align: "center",
  render: (_, record) => (
    <Switch
      checked={record.status2 !== false}
      onChange={(checked) => handleToggleStatus2(record, checked)}
      checkedChildren="ON"
      unCheckedChildren="OFF"
      size="small"
    />
  ),
}, ]
: []),
    {
      title: (
        <span className="pages-table-th">
          <SettingOutlined className="pages-table-th-icon" />
          <span>Thao Tác</span>
        </span>
      ),
      key: "action",
      width: 110,
      align: "center",
      render: (_, record) => {
        if (
          currentUser.position === "admin" ||
          currentUser.position === "managerSALE" ||
          currentUser.position === "managerMKT"
        ) {
          return (
            <div className="pages-action-group">
              <button
                type="button"
                className="pages-icon-btn pages-icon-btn-edit"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdit(record);
                }}
                title="Sửa bản ghi"
                aria-label="Sửa"
              >
                <EditOutlined />
              </button>
              <Popconfirm
                title="Xóa bản ghi?"
                okText="Xóa"
                cancelText="Hủy"
                okButtonProps={{ danger: true }}
                onConfirm={() => handleDelete(record.key)}
              >
                <button
                  type="button"
                  className="pages-icon-btn pages-icon-btn-delete"
                  title="Xóa bản ghi"
                  aria-label="Xóa"
                >
                  <DeleteOutlined />
                </button>
              </Popconfirm>
            </div>
          );
        } else {
          if (record.employee === currentUser.name) {
            return (
              <div className="pages-action-group">
                <button
                  type="button"
                  className="pages-icon-btn pages-icon-btn-edit"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEdit(record);
                  }}
                  title="Sửa bản ghi"
                  aria-label="Sửa"
                >
                  <EditOutlined />
                </button>
                <Popconfirm
                  title="Xóa bản ghi?"
                  okText="Xóa"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => handleDelete(record.key)}
                >
                  <button
                    type="button"
                    className="pages-icon-btn pages-icon-btn-delete"
                    title="Xóa bản ghi"
                    aria-label="Xóa"
                  >
                    <DeleteOutlined />
                  </button>
                </Popconfirm>
              </div>
            );
          } else {
            return (
              <span style={{ color: "#94a3b8", fontSize: 12 }}>Chỉ xem</span>
            );
          }
        }
      },
    },
  ];

  const normalizeText = (text) =>
    text.toLowerCase().trim().replace(/\s+/g, " ");

  // Calculate stats
  const totalPages = filteredData.length;
  const uniqueEmployees = [...new Set(filteredData.map((p) => p.employee))]
    .length;
  const activePages = filteredData.filter((p) => {
    if (p && typeof p === "object") {
      if (p.archived || p.deleted || p.status === "inactive") return false;
      if (typeof p.active === "boolean") return p.active;
    }
    return true;
  }).length;
  const totalPagesAnim = useCountUp(totalPages, 600);
  const uniqueEmployeesAnim = useCountUp(uniqueEmployees, 600);
  const activePagesAnim = useCountUp(activePages, 600);

  // ===== CHECK PAGE EFFECT =====
  const showCheckEffect = (isDup) => {
    if (typeof document === "undefined") return;
    document.querySelectorAll(".check-overlay").forEach((e) => e.remove());
    const overlay = document.createElement("div");
    overlay.className = "check-overlay";
    overlay.style.background = isDup
      ? "rgba(255,40,40,0.12)"
      : "rgba(34,197,94,0.1)";
    const txt = document.createElement("div");
    txt.className = "check-text " + (isDup ? "ne" : "vut");
    txt.textContent = isDup ? "🚫 NÉ RA" : "✅ VỤT ĐI";
    overlay.appendChild(txt);
    const colors = isDup
      ? ["#ff4444", "#ff6b6b", "#fca5a5", "#ef4444"]
      : ["#22c55e", "#4ade80", "#86efac", "#16a34a"];
    for (let i = 0; i < 18; i++) {
      const p = document.createElement("div");
      p.className = "check-particle";
      p.style.width = p.style.height = 6 + Math.random() * 10 + "px";
      p.style.background = colors[Math.floor(Math.random() * colors.length)];
      p.style.left = 50 + Math.random() * 20 - 10 + "%";
      p.style.top = 50 + Math.random() * 20 - 10 + "%";
      p.style.setProperty("--dx", Math.random() * 400 - 200 + "px");
      p.style.setProperty("--dy", Math.random() * 400 - 200 + "px");
      p.style.animationDelay = Math.random() * 0.3 + "s";
      overlay.appendChild(p);
    }
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add("show"));
    setTimeout(() => {
      overlay.classList.remove("show");
      setTimeout(() => overlay.remove(), 400);
    }, 1400);
  };

  const handleCheckDup = () => {
    const v = (checkPageName || "").trim();
    if (!v) {
      message.warning("Vui lòng nhập tên page để check");
      return;
    }
    const vLow = v.toLowerCase();
    const matched = (data || []).find(
      (d) => (d.pageName || "").trim().toLowerCase() === vLow,
    );
    const isDup = Boolean(matched);
    showCheckEffect(isDup);
    if (isDup) {
      messageApi.info("Page này đã có trong hệ thống");
    } else {
      messageApi.success("Tên page này có thể dùng");
    }
  };

  return (
    <div className="pages-name-container">
      {contextHolder}

      <style>{`
        .ant-select-disabled .ant-select-selector,
        .ant-select.ant-select-disabled .ant-select-selector {
          background-color: #ffffff !important;
          color: rgba(0, 0, 0, 0.88) !important;
          cursor: default !important;
          opacity: 1 !important;
        }
        .ant-select-disabled .ant-select-selection-item,
        .ant-select.ant-select-disabled .ant-select-selection-item {
          color: #4f46e5 !important;
          background: #eef2ff !important;
          border: 1px solid #c7d2fe !important;
        }
        .ant-select-disabled .ant-select-selection-placeholder,
        .ant-select.ant-select-disabled .ant-select-selection-placeholder {
          color: #94a3b8 !important;
        }
      `}</style>

      {/* Page Header */}
      <div className="pages-header">
        <h1>
          <span className="icon">📋</span>
          Quản Lý Tên Page
        </h1>
        <button
          type="button"
          className={`pages-add-btn-header ${addFormOpen ? "is-active" : ""}`}
          onClick={() => {
            if (addFormOpen) {
              setAddFormOpen(false);
            } else {
              setAddFormOpen(true);
              setShowCheckForm(false);
            }
          }}
          title={addFormOpen ? "Đóng form" : "Mở form thêm page mới"}
          aria-expanded={addFormOpen}
        >
          <PlusOutlined />
          Thêm Page Mới
        </button>
        <button
          type="button"
          className={`pages-check-btn-header ${showCheckForm ? "is-active" : ""}`}
          onClick={() => {
            if (showCheckForm) {
              setShowCheckForm(false);
              setCheckPageName("");
            } else {
              setAddFormOpen(false);
              setShowCheckForm(true);
            }
          }}
          title={showCheckForm ? "Đóng check page" : "Mở check page trùng"}
          aria-expanded={showCheckForm}
        >
          <SearchOutlined />
          Check Page Trùng
        </button>
        <button
          type="button"
          className={`pages-check-btn-header ${mktTemplatePanelOpen ? "is-active" : ""}`}
          onClick={() => {
            if (mktTemplatePanelOpen) {
              setMktTemplatePanelOpen(false);
            } else {
              setAddFormOpen(false);
              setShowCheckForm(false);
              mktToggleTemplatePanel();
            }
          }}
          title="Soạn câu tiếp thị + ảnh riêng của bạn, gửi sang máy vận hành để tự dịch đa ngôn ngữ"
          aria-expanded={mktTemplatePanelOpen}
          style={mktTemplatePanelOpen ? { background: "#7c3aed", borderColor: "#7c3aed" } : undefined}
        >
          <GlobalOutlined />
          Câu tiếp thị của tôi
        </button>
        <div style={{ display: "flex", gap: 12 }}>
          <div className="pages-stat-card" style={{ minWidth: 140 }}>
            <div className="pages-stat-icon gold">
              <FileTextOutlined />
            </div>
            <div>
              <div className="pages-stat-label">Tổng Page</div>
              <div className="pages-stat-value">
                {totalPagesAnim.toLocaleString("vi-VN")}
              </div>
            </div>
          </div>
          <div className="pages-stat-card" style={{ minWidth: 140 }}>
            <div className="pages-stat-icon blue">
              <TeamOutlined />
            </div>
            <div>
              <div className="pages-stat-label">Nhân viên</div>
              <div className="pages-stat-value">
                {uniqueEmployeesAnim.toLocaleString("vi-VN")}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 🗂️ Bảng soạn câu tiếp thị riêng — kho của nick đang đăng nhập */}
      {mktTemplatePanelOpen && (
        <div className="pages-add-form" style={{ borderColor: "#ddd6fe" }}>
          <div className="pages-add-header">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <GlobalOutlined style={{ color: "#7c3aed", fontSize: 16 }} />
              <span style={{ fontWeight: 700, fontSize: 15 }}>
                Câu tiếp thị của tôi — {currentUser?.name || "?"}
              </span>
              {mktTemplateStatus ? (
                <span style={{ fontSize: 11, color: mktTemplateStatus === "ready" ? "#15803d" : "#b45309", background: mktTemplateStatus === "ready" ? "#dcfce7" : "#fef3c7", padding: "2px 8px", borderRadius: 999 }}>
                  {mktTemplateStatus === "ready" ? "✅ Đã dịch đủ ngôn ngữ" : mktTemplateStatus === "partial" ? "⚠️ Dịch thiếu, sẽ dùng câu chung cho ngôn ngữ thiếu" : "⏳ Chờ máy vận hành dịch"}
                </span>
              ) : null}
            </div>
            <button type="button" className="pages-add-btn-close" onClick={() => setMktTemplatePanelOpen(false)} title="Đóng" aria-label="Đóng form">
              <CloseOutlined />
            </button>
          </div>
          <div className="pages-add-body" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 12, color: "#6d28d9", lineHeight: 1.5 }}>
              Soạn 1 câu + ảnh của riêng bạn rồi bấm <b>Lưu &amp; gửi sang máy vận hành</b>. Máy vận hành sẽ tự dịch sang các ngôn ngữ còn lại và lưu vào kho của bạn; gửi câu mới sẽ thay thế câu cũ. Nếu không tích “Dùng câu này”, nút <b>Tiếp thị lại</b> sẽ dùng kho câu chung do máy vận hành soạn sẵn.
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <label style={{ fontSize: 12, fontWeight: 600 }}>Ngôn ngữ gốc của câu:</label>
              <Select
                size="small"
                value={mktTemplateSourceLang}
                onChange={setMktTemplateSourceLang}
                style={{ width: 180 }}
                options={[
                  { value: "vi", label: "🇻🇳 Tiếng Việt" },
                  { value: "en", label: "🇬🇧 English" },
                  { value: "fil", label: "🇵🇭 Filipino (Tagalog)" },
                  { value: "ms", label: "🇲🇾 Malay" },
                  { value: "id", label: "🇮🇩 Indonesian" },
                  { value: "th", label: "🇹🇭 ไทย (Thai)" },
                  { value: "ja", label: "🇯🇵 日本語 (Japanese)" },
                  { value: "ko", label: "🇰🇷 한국어 (Korean)" },
                  { value: "mn", label: "🇲🇳 Mongolian" },
                  { value: "ru", label: "🇷🇺 Русский (Russian)" },
                  { value: "km", label: "🇰🇭 ខ្មែរ (Khmer)" },
                ]}
              />
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: "#7c3aed", cursor: "pointer" }}>
                <input type="checkbox" checked={mktTemplateUsePersonal} onChange={(e) => setMktTemplateUsePersonal(e.target.checked)} />
                Dùng câu này khi bấm “Tiếp thị lại”
              </label>
              {mktTemplateUpdatedAt ? <span style={{ fontSize: 11, color: "#94a3b8" }}>Cập nhật: {new Date(mktTemplateUpdatedAt).toLocaleString("vi-VN")}</span> : null}
            </div>
            <Input.TextArea
              rows={4}
              value={mktTemplateText}
              onChange={(e) => setMktTemplateText(e.target.value)}
              placeholder="Nhập câu tiếp thị của riêng bạn (có thể để trống nếu chỉ gửi ảnh)…"
              disabled={mktTemplateLoading}
            />
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <input
                ref={mktTemplateFileRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: "none" }}
                onChange={(e) => { mktHandleTemplateFiles(e.target.files); e.target.value = ""; }}
              />
              <Button icon={<PictureOutlined />} onClick={() => mktTemplateFileRef.current?.click()}>
                Tải ảnh từ máy (tối đa 5 ảnh, ≤1.8MB/ảnh)
              </Button>
              <Input
                style={{ flex: 1, minWidth: 260 }}
                value={mktTemplateImageUrl}
                onChange={(e) => setMktTemplateImageUrl(e.target.value)}
                onPressEnter={mktAddTemplateImageUrl}
                placeholder="Hoặc dán link ảnh https://… rồi Enter"
              />
              <Button onClick={mktAddTemplateImageUrl}>+ Thêm link ảnh</Button>
            </div>
            {mktTemplateImages.length > 0 && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {mktTemplateImages.map((src, idx) => (
                  <div key={idx} style={{ position: "relative", width: 96, height: 96, border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden", background: "#fff" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <button
                      type="button"
                      onClick={() => setMktTemplateImages((prev) => prev.filter((_, i) => i !== idx))}
                      style={{ position: "absolute", top: 2, right: 2, width: 22, height: 22, borderRadius: "50%", border: "none", background: "rgba(0,0,0,.65)", color: "#fff", cursor: "pointer", lineHeight: 1 }}
                      title="Xoá ảnh này"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <Button onClick={() => setMktTemplatePanelOpen(false)}>Đóng</Button>
              <Button type="primary" icon={<SaveOutlined />} style={{ background: "#7c3aed", borderColor: "#7c3aed" }} loading={mktTemplateSaving} onClick={mktSaveTemplate}>
                Lưu &amp; gửi sang máy vận hành
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Page Form — accordion, ẩn khi đóng (đã có nút trên header) */}
      {addFormOpen && (
        <div className="pages-add-form pages-add-collapse">
          <div className="pages-add-header">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <DownOutlined style={{ color: "var(--gold)", fontSize: 14 }} />
              <span style={{ fontWeight: 700, fontSize: 15 }}>
                Thêm Page Mới
              </span>
            </div>
            <button
              type="button"
              className="pages-add-btn-close"
              onClick={() => {
                setAddFormOpen(false);
                setPageName("");
                setSelectedEmployee(currentUser?.name || null);
              }}
              title="Đóng form"
              aria-label="Đóng form"
            >
              <CloseOutlined />
            </button>
          </div>

          <div className="pages-add-body">
            <div className="form-row">
              <Input
                style={{ flex: 1, minWidth: 200, borderRadius: 12 }}
                placeholder="Nhập tên page"
                value={pageName}
                onChange={(e) => setPageName(e.target.value)}
                prefix={<AppstoreOutlined style={{ color: "#9ca3af" }} />}
              />
              <Select
                showSearch
                placeholder={`👤 ${currentUser?.name || "Chọn nhân viên"}`}
                value={selectedEmployee}
                onChange={setSelectedEmployee}
                style={{ minWidth: 200 }}
                optionFilterProp="children"
              >
                {mktOptions.map((emp) => (
                  <Option key={emp} value={emp}>
                    {emp}
                  </Option>
                ))}
              </Select>
              <button onClick={handleAdd} className="pages-add-btn">
                <PlusOutlined /> Thêm Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Check Page Trùng - accordion, ẩn khi đóng (đã có nút trên header) */}
      {showCheckForm && (
        <div className="pages-add-form pages-check-row">
          <div className="pages-add-header">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <SearchOutlined style={{ color: "var(--blue)", fontSize: 16 }} />
              <span style={{ fontWeight: 700, fontSize: 15 }}>
                Check Page Trùng
              </span>
            </div>
            <button
              type="button"
              className="pages-add-btn-close"
              onClick={() => {
                setShowCheckForm(false);
                setCheckPageName("");
              }}
              title="Đóng check page"
              aria-label="Đóng"
            >
              <CloseOutlined />
            </button>
          </div>

          <div className="pages-add-body">
            <div className="form-row">
              <div style={{ flex: 1, minWidth: 280 }}>
                <Input
                  className="pages-check-input"
                  style={{ borderRadius: 12 }}
                  placeholder="Nhập tên page muốn kiểm tra..."
                  value={checkPageName}
                  onChange={(e) => setCheckPageName(e.target.value)}
                  onPressEnter={handleCheckDup}
                  prefix={<SearchOutlined style={{ color: "#9ca3af" }} />}
                />
                <div className="pages-check-tip-inline">
                  🔍 Hệ thống sẽ so sánh chính xác tên bạn nhập với các page đã
                  có.
                </div>
              </div>
              <button
                onClick={handleCheckDup}
                className="pages-check-btn"
                title="Kiểm tra page đã tồn tại"
              >
                <SearchOutlined /> Check
              </button>
              <button
                onClick={() => setCheckPageName("")}
                className="btn-prod-ghost"
                style={{ padding: "10px 18px", borderRadius: 12 }}
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="pages-filter-bar">
        <div className="pages-search-wrapper">
          <Input
            className="pages-search-input"
            placeholder="Tìm kiếm tên page / nhân viên..."
            value={searchText}
            allowClear
            onClear={() => {
              setSearchText("");
              setAppliedSearchText("");
            }}
            onChange={(e) => setSearchText(e.target.value)}
            onPressEnter={() => setAppliedSearchText(searchText)}
            suffix={<SearchOutlined style={{ color: "#92400e" }} />}
          />
          <button
            className="pages-search-btn"
            onClick={() => setAppliedSearchText(searchText)}
          >
            <SearchOutlined /> Tìm
          </button>
          <label
            className={`pages-active-filter ${activeOnly ? "is-active" : ""}`}
            title="Chỉ hiển thị các page đang hoạt động (status = true)"
          >
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => setActiveOnly(e.target.checked)}
            />
            <span className="pages-active-filter-dot" />
            <span className="pages-active-filter-label">
              Chỉ page đang hoạt động
            </span>
          </label>
        </div>
        <div className="pages-date-presets">
          {/* <button
            type="button"
            className={`pages-date-preset ${activePreset === "today" ? "is-active" : ""}`}
            onClick={() => applyDatePreset("today")}
          >
            <span className="pages-date-preset-label">Hôm nay</span>
          </button>
          <button
            type="button"
            className={`pages-date-preset ${activePreset === "yesterday" ? "is-active" : ""}`}
            onClick={() => applyDatePreset("yesterday")}
          >
            <span className="pages-date-preset-label">Hôm qua</span>
          </button>
          <button
            type="button"
            className={`pages-date-preset ${activePreset === "7days" ? "is-active" : ""}`}
            onClick={() => applyDatePreset("7days")}
          >
            <span className="pages-date-preset-label">7 ngày trước</span>
          </button>
          <button
            type="button"
            className={`pages-date-preset ${activePreset === "lastMonth" ? "is-active" : ""}`}
            onClick={() => applyDatePreset("lastMonth")}
          >
            <span className="pages-date-preset-label">Tháng trước</span>
          </button> */}

          <button
            type="button"
            className="pages-date-toggle"
            onClick={() => setShowCustomDate((v) => !v)}
            aria-expanded={showCustomDate}
            title={showCustomDate ? "Thu gọn bộ lọc" : "Chọn khoảng ngày tùy ý"}
          >
            {showCustomDate ? <UpOutlined /> : <CalendarOutlined />}
            {showCustomDate ? "Thu gọn" : "Chọn chi tiết"}
          </button>
          <button
            type="button"
            className="pages-refresh-btn"
            onClick={handleRefreshAll}
            disabled={refreshing}
            title="Tải lại dữ liệu mới nhất từ quản lý"
          >
            <ReloadOutlined spin={refreshing} />
            {refreshing ? "Đang tải..." : "Tải lại"}
          </button>
          <span
            className="pages-auto-refresh-hint"
            title="Bảng tự động cập nhật mỗi 30 giây"
          >
            Auto 30s
          </span>
        </div>

        {showCustomDate && (
          <div className="pages-date-range">
            <span className="pages-date-label">Từ ngày</span>
            <DatePicker
              className="pages-date-input"
              value={startDate}
              format="DD/MM/YYYY"
              placeholder="Chọn ngày"
              allowClear
              disabledDate={(current) => {
                if (!current) return false;
                if (current.isAfter(dayjs().endOf("day"))) return true;
                if (endDate && current.isAfter(endDate.endOf("day")))
                  return true;
                return false;
              }}
              onChange={(d) => {
                setStartDate(d);
                setActivePreset(null);
              }}
            />
            <span className="pages-date-sep">→</span>
            <span className="pages-date-label">Đến ngày</span>
            <DatePicker
              className="pages-date-input"
              value={endDate}
              format="DD/MM/YYYY"
              placeholder="Chọn ngày"
              allowClear
              disabledDate={(current) => {
                if (!current) return false;
                if (current.isAfter(dayjs().endOf("day"))) return true;
                if (startDate && current.isBefore(startDate.startOf("day")))
                  return true;
                return false;
              }}
              onChange={(d) => {
                setEndDate(d);
                setActivePreset(null);
              }}
            />
            {(startDate || endDate) && (
              <button
                type="button"
                className="pages-date-reset"
                onClick={() => {
                  setStartDate(null);
                  setEndDate(null);
                  setActivePreset(null);
                }}
                title="Đặt lại bộ lọc ngày"
              >
                <UndoOutlined /> Chọn lại
              </button>
            )}
          </div>
        )}

        <Select
          style={{ minWidth: 180 }}
          placeholder="Chọn team"
          value={selectedTeam}
          allowClear
          onClear={() => setSelectedTeam(null)}
          onChange={(value) => setSelectedTeam(value)}
        >
          <Option value="SON">TEAM SƠN</Option>
          <Option value="HIEP">TEAM HIỆP</Option>
          <Option value="MANH">TEAM MẠNH</Option>
          <Option value="LE">TEAM LE</Option>
          <Option value="TUANANH">TEAM TUẤN ANH</Option>
          <Option value="DIEN">TEAM DIỆN</Option>
          <Option value="DIENON">TEAM DIỆN ON</Option>
          
          <Option value="TUNG">TEAM TÙNG</Option>
          <Option value="ANH">TEAM ÁNH</Option>
        </Select>

        {/* Gán Team cho Sale Nhập Đơn (Chỉ admin/managerMKT thấy) */}
        {(currentUser.position === "admin" ||
          currentUser.position === "managerSALE" ||
          currentUser.position === "leadSALE" ||
          currentUser.position === "salenhapdon" ||
          currentUser.position === "salefull") && (
          <div
            className="pages-sale-team-section"
            style={{
              width: "100%",
              maxWidth: "100%",
              boxSizing: "border-box",
              margin: "20px 0",
              padding: "20px 24px",
              background: "#fff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
            }}
          >
            <div className="pages-sale-team-header">
              <TeamOutlined style={{ color: "#6366f1", fontSize: 18 }} />
              <span style={{ fontWeight: 600, color: "#4f46e5" }}>
                Phân công Sale theo ca (3 ngày gần nhất — giờ VN)
              </span>
              <span
                style={{
                  marginLeft: 8,
                  fontSize: 12,
                  color: "#64748b",
                  fontWeight: 400,
                }}
              >
                Hôm nay: {nowTick >= 0 && currentShift
                  ? `${currentShift.dateKey} • đang ca: ${currentShift.shiftKey}`
                  : "ngoài giờ làm"}
              </span>
              <Button
                size="large"
                type="text"
                icon={shiftGridCollapsed ? <PlusCircleOutlined /> : <MinusCircleOutlined />}
                onClick={() => setShiftGridCollapsed((v) => !v)}
                style={{ marginLeft: "auto", color: "#64748b", fontSize: 30, lineHeight: 1 }}
              />
              <Button
                size="small"
                icon={<HistoryOutlined />}
                onClick={handleOpenHistory}
                style={{ marginLeft: 8, color: "#4f46e5", borderColor: "#c7d2fe" }}
              >
                Xem lịch sử chia ca
              </Button>
            </div>

            {!shiftGridCollapsed && (
            <div className="pages-shift-grid">
              <div className="pages-shift-day pages-shift-day-header">
                <div className="pages-shift-cell-pageshift-label">Ca</div>
                {threeDays.map((day) => (
                  <div
                    key={day.dateKey}
                    className={`pages-shift-day-col ${currentShift?.dateKey === day.dateKey ? "pages-shift-day-col-today" : ""}`}
                  >
                    <div className="pages-shift-day-name">
                      {day.weekdayLabel}
                      {day.isSunday ? " (CN)" : ""}
                    </div>
                    <div className="pages-shift-day-date">{day.dateKey}</div>
                  </div>
                ))}
              </div>

              {/* Mỗi hàng = 1 loại ca (theo label cố định), mỗi cột = 1 ngày */}
              {SHIFTS_BY_LABEL.map((labelRow) => {
                const isSundayRow = labelRow.sundayKey !== null && labelRow.weekdayKey === null;
                const isWeekdayRow = labelRow.weekdayKey !== null && labelRow.sundayKey === null;
                return (
                  <div key={labelRow.label} className="pages-shift-day">
                    <div className="pages-shift-cell-pageshift-label">
                      {labelRow.label}
                      <div className="pages-shift-time">
                        {isSundayRow ? labelRow.timeSunday : labelRow.timeWeekday}
                      </div>
                    </div>
                    {threeDays.map((day) => {
                      const shift = getShiftForDay(labelRow, day);
                      if (!shift) {
                        return (
                          <div key={day.dateKey} className="pages-shift-day-col pages-shift-day-col-empty">
                            —
                          </div>
                        );
                      }
                      return (
                        <div
                          key={day.dateKey}
                          className={`pages-shift-day-col ${currentShift?.dateKey === day.dateKey && currentShift?.shiftKey === shift.key ? "pages-shift-shift-active" : ""} ${currentShift?.dateKey === day.dateKey ? "pages-shift-day-col-today" : ""}`}
                        >
                          <div className="pages-shift-time">{shift.time}</div>
                          {getShiftSlots(day.dateKey, shift.key, day.isSunday).map((slot, sIdx) => (
                            <div key={sIdx} className="pages-shift-slot">
                              <Select
                                size="small"
                                showSearch
                                optionFilterProp="children"
                                placeholder="Sale"
                                value={slot.sale || undefined}
                                disabled={!isAdminMKT || (currentUser.position === "salenhapdon" || currentUser.position === "salefull")}
                                style={{ width: "100%" }}
                                allowClear
                                onChange={(v) =>
                                  updateShiftSlot(day.dateKey, shift.key, day.isSunday, sIdx, { sale: v || "" })
                                }
                              >
                                {saleOptions.map((name) => (
                                  <Option key={name} value={name}>
                                    {name}
                                  </Option>
                                ))}
                              </Select>
                              <Select
                                size="small"
                                mode="multiple"
                                showSearch
                                optionFilterProp="label"
                                placeholder="Team MKT (có thể chọn nhiều)"
                                value={slot.teamsMKT || []}
                                disabled={!isAdminMKT || (currentUser.position === "salenhapdon" || currentUser.position === "salefull")}
                                style={{ width: "100%" }}
                                allowClear
                                maxTagCount={99}
                                onChange={(v) =>
                                  updateShiftSlot(day.dateKey, shift.key, day.isSunday, sIdx, { teamsMKT: v || [] })
                                }
                                options={teamMKTOptions}
                              />
                            </div>
                          ))}
                          {isAdminMKT && currentUser.position !== "salenhapdon" && currentUser.position !== "salefull" && (
                            <Button
                              size="small"
                              type="primary"
                              style={{ marginTop: 4 }}
                              onClick={() => handleAssignShift(day.dateKey, shift.key, getShiftSlots(day.dateKey, shift.key, day.isSunday))}
                            >
                              Lưu ca
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}

            </div>
            )}
          </div>
        )}
      </div>

      {/* Bulk Actions Section (Tung99 only) */}
      {currentUser.name === "Tung99" && (
        <div className="pages-bulk-section">
          <TeamOutlined style={{ fontSize: 20, color: "#d97706" }} />
          <Select
            mode="tags"
            placeholder="Nhập tên hoặc chọn nhân viên MKT"
            value={selectedEmployee ? [selectedEmployee] : []}
            onChange={(values) => setSelectedEmployee(values[0])}
            style={{ minWidth: 280 }}
            tokenSeparators={[","]}
          >
            {mktOptions.map((emp) => (
              <Option key={emp} value={emp}>
                {emp}
              </Option>
            ))}
          </Select>

          <Popconfirm
            title="Bạn có chắc muốn XOÁ TẤT CẢ page của nhân viên này?"
            okText="Xoá hết"
            cancelText="Hủy"
            onConfirm={async () => {
              try {
                const response = await axios.delete(
                  `/api/pageName/deleteByEmployee?employee=${selectedEmployee}`,
                );
                message.success(response.data.message);
                fetchNamePage();
              } catch (error) {
                console.error(error);
                message.error("Lỗi khi xoá toàn bộ page");
              }
            }}
          >
            <button
              className="btn-prod-danger"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <DeleteOutlined /> Xoá toàn bộ page
            </button>
          </Popconfirm>

          <Popconfirm
            title="Bạn có chắc muốn chuyển toàn bộ page sang Trần Ngọc Diện?"
            okText="Chuyển"
            cancelText="Hủy"
            onConfirm={async () => {
              try {
                const response = await axios.put("/api/pageName/transferPages");
                message.success(response.data.message);
                fetchNamePage();
              } catch (error) {
                console.error(error);
                message.error("Lỗi khi chuyển page");
              }
            }}
          >
            <button
              className="btn-prod-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              Chuyển page sang Diện
            </button>
          </Popconfirm>
        </div>
      )}

      {/* Search by list for Trần Mỹ Hạnh */}
      {currentUser.name === "Trần Mỹ Hạnh" && (
        <div className="pages-add-form">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 12,
            }}
          >
            <SearchOutlined style={{ color: "var(--gold)", fontSize: 18 }} />
            <span style={{ fontWeight: 700, fontSize: 15 }}>
              Tìm kiếm danh sách page
            </span>
          </div>
          <Space
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 12,
            }}
          >
            <Input.TextArea
              rows={3}
              placeholder="Dán danh sách tên page, mỗi dòng 1 tên"
              style={{ width: 500, borderRadius: 12 }}
              value={pageListInput}
              onChange={(e) => setPageListInput(e.target.value)}
            />
            <button
              className="btn-prod-primary"
              onClick={() => {
                const searchPages = pageListInput
                  .split(/\r?\n/)
                  .map((name) => normalizeText(name))
                  .filter((name) => name);

                const matchedPages = data.filter((record) =>
                  searchPages.includes(normalizeText(record.pageName)),
                );

                setFilteredPages(matchedPages);

                const notFound = searchPages.filter(
                  (p) => !data.find((d) => normalizeText(d.pageName) === p),
                );
                if (notFound.length > 0) {
                  console.log("Không tìm thấy các page sau:", notFound);
                }
              }}
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <SearchOutlined /> Tìm kiếm danh sách page
            </button>
          </Space>
        </div>
      )}

      {/* Filtered Results Table */}
      {filteredPages.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          <div className="pages-list-title">
            <span className="icon">📋</span>
            Kết quả tìm kiếm ({filteredPages.length} page)
          </div>
          <div className="pages-table-container">
            <Table
              dataSource={filteredPages.map((item, index) => ({
                key: index,
                pageName: item.pageName,
                employee: item.employee,
              }))}
              columns={[
                {
                  title: "Tên Page",
                  dataIndex: "pageName",
                  key: "pageName",
                  render: (text) => (
                    <span className="pages-name-text">{text}</span>
                  ),
                },
                {
                  title: "Nhân Viên",
                  dataIndex: "employee",
                  key: "employee",
                  render: (text) => (
                    <span className="pages-employee-badge">
                      <TeamOutlined style={{ fontSize: 12 }} />
                      {text}
                    </span>
                  ),
                },
              ]}
              pagination={false}
            />
          </div>
        </div>
      )}

      {/* Main List Title */}
      <div className="pages-list-header">
        <div className="pages-list-header-bg" aria-hidden="true">
          <span className="pages-list-header-blob pages-list-header-blob--1" />
          <span className="pages-list-header-blob pages-list-header-blob--2" />
          <span className="pages-list-header-blob pages-list-header-blob--3" />
        </div>

        <div className="pages-list-header-top">
          <div className="pages-list-header-titles">
            <h2 className="pages-list-header-title">
              <span className="pages-list-header-icon" aria-hidden="true">
                <AppstoreOutlined />
              </span>
              <span className="pages-list-header-title-text">
                Danh Sách Page
              </span>
            </h2>
            <p className="pages-list-header-subtitle">
              Quản lý các page của đội nhóm — đồng bộ theo thời gian thực
            </p>
          </div>

          <div className="pages-list-header-stats">
            <div className="pages-stat-chip pages-stat-chip--total">
              <span className="pages-stat-chip-icon">
                <FileTextOutlined />
              </span>
              <span className="pages-stat-chip-body">
                <span className="pages-stat-chip-value">
                  {totalPagesAnim.toLocaleString("vi-VN")}
                </span>
                <span className="pages-stat-chip-label">Tổng page</span>
              </span>
            </div>

            <div className="pages-stat-chip pages-stat-chip--employee">
              <span className="pages-stat-chip-icon">
                <TeamOutlined />
              </span>
              <span className="pages-stat-chip-body">
                <span className="pages-stat-chip-value">
                  {uniqueEmployeesAnim.toLocaleString("vi-VN")}
                </span>
                <span className="pages-stat-chip-label">Nhân viên</span>
              </span>
            </div>

            <div className="pages-stat-chip pages-stat-chip--active">
              <span className="pages-stat-chip-icon">
                <CheckCircleOutlined />
              </span>
              <span className="pages-stat-chip-body">
                <span className="pages-stat-chip-value">
                  {activePagesAnim.toLocaleString("vi-VN")}
                </span>
                <span className="pages-stat-chip-label">Đang hoạt động</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="pages-table-container">
        <Table
          columns={columns}
          dataSource={mktSortedData}
          pagination={{
            current: mktSafePage,
            pageSize: mktTableView.pageSize,
            showSizeChanger: true,
            pageSizeOptions: ["10", "20", "50"],
            onChange: (page, pageSize) =>
              setMktTableView({ current: page, pageSize }),
            onShowSizeChange: (current, size) =>
              setMktTableView({ current: 1, pageSize: size }),
            showTotal: (total, range) => (
              <span style={{ color: "var(--sub)", fontWeight: 600 }}>
                {range[0]}-{range[1]} / {total} page
              </span>
            ),
          }}
          rowKey="key"
        />
      </div>

      {/* Edit Page Modal — tách riêng khỏi form Thêm */}
      <Modal
        open={editModalOpen}
        onCancel={handleCloseEdit}
        footer={null}
        width={540}
        destroyOnHidden
        maskClosable={false}
        closable={false}
        className="edit-page-modal"
        centered
      >
        {/* Header gradient với icon box */}
        <div className="edit-page-modal-header">
          <div className="edit-page-modal-icon-box">
            <EditOutlined />
          </div>
          <div>
            <div className="edit-page-modal-title">Chỉnh sửa Page</div>
            <div className="edit-page-modal-subtitle">
              Cập nhật tên page hoặc chuyển nhân viên phụ trách
            </div>
          </div>
          <Tooltip title="Đóng" placement="bottom" mouseEnterDelay={0.15}>
            <button
              type="button"
              className="edit-page-modal-close"
              onClick={handleCloseEdit}
              aria-label="Đóng"
            >
              <CloseOutlined />
            </button>
          </Tooltip>
        </div>

        {/* Body */}
        <div className="edit-page-modal-body">
          {/* Field: Tên page */}
          <div className="edit-page-field">
            <label className="edit-page-label">
              <span className="edit-page-dot" />
              Tên page
            </label>
            <Input
              className="edit-page-input"
              placeholder="Nhập tên page"
              value={editPageName}
              onChange={(e) => setEditPageName(e.target.value)}
              prefix={<AppstoreOutlined className="edit-page-input-icon" />}
              autoFocus
            />
          </div>

          {/* Field: Nhân viên */}
          <div className="edit-page-field">
            <label className="edit-page-label">
              <span className="edit-page-dot" />
              Nhân viên phụ trách
            </label>
            <Select
              className="edit-page-select"
              showSearch
              placeholder="Chọn nhân viên"
              value={editEmployee}
              onChange={setEditEmployee}
              optionFilterProp="children"
              suffixIcon={<TeamOutlined />}
            >
              {mktOptions.map((emp) => (
                <Option key={emp} value={emp}>
                  {emp}
                </Option>
              ))}
            </Select>
          </div>
        </div>

        {/* Footer */}
        <div className="edit-page-modal-footer">
          <button
            type="button"
            className="edit-page-btn edit-page-btn-ghost"
            onClick={handleCloseEdit}
          >
            <CloseOutlined />
            Hủy
          </button>
          <button
            type="button"
            className="edit-page-btn edit-page-btn-primary"
            onClick={handleSaveEdit}
          >
            <CheckCircleOutlined />
            Lưu thay đổi
          </button>
        </div>
      </Modal>

      {/* 📣 Modal nhập Page ID khi Page chưa có Page ID + chưa có Page Token trong kho dùng chung */}
      <Modal
        open={mktPageIdModalOpen}
        onCancel={() => {
          if (mktPageIdSaving) return;
          setMktPageIdModalOpen(false);
          setMktPendingRecord(null);
          setMktPageIdInput("");
        }}
        title={
          <span>
            <RocketOutlined style={{ marginRight: 8, color: "#7c3aed" }} />
            🔑 Page này chưa có Page ID / Page Token
          </span>
        }
        footer={null}
        width={560}
        centered
        maskClosable={!mktPageIdSaving}
        closable={!mktPageIdSaving}
      >
        <div style={{ fontSize: 13, lineHeight: 1.6, color: "#334155" }}>
          <p style={{ marginTop: 0 }}>
            Page <b>{mktPendingRecord?.pageName}</b> chưa có Page ID trong hệ thống và kho
            Page Token dùng chung cũng <b>chưa có Page Token</b> cho Page này.
          </p>
          <p>
            Vui lòng cung cấp <b>Page ID</b> (dãy số của Page trên Facebook). Hệ thống sẽ lưu Page ID
            vào bản ghi này để dùng lâu dài, đồng thời đưa Page vào hàng đợi tiếp thị.
            Page Token sẽ do <b>máy vận hành</b> tự lấy bằng User Token của tài khoản quản lý Page
            khi tới lượt chạy (Page ID một mình chưa đổi được Page Token) rồi lưu vào kho dùng chung.
          </p>
          <label style={{ display: "block", fontWeight: 600, marginBottom: 6 }}>Page ID</label>
          <Input
            value={mktPageIdInput}
            onChange={(e) => setMktPageIdInput(e.target.value.replace(/[^\d]/g, ""))}
            onPressEnter={handleMarketingPageIdSave}
            placeholder="Ví dụ: 123456789012345"
            inputMode="numeric"
            autoFocus
            disabled={mktPageIdSaving}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
            <Button
              onClick={() => {
                setMktPageIdModalOpen(false);
                setMktPendingRecord(null);
                setMktPageIdInput("");
              }}
              disabled={mktPageIdSaving}
            >
              Hủy
            </Button>
            <Button
              type="primary"
              style={{ background: "#7c3aed", borderColor: "#7c3aed" }}
              onClick={handleMarketingPageIdSave}
              loading={mktPageIdSaving}
            >
              Lưu Page ID + vào hàng đợi
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal lịch sử chia ca — chỉ xem, load khi mở */}
      <Modal
        open={historyOpen}
        onCancel={() => setHistoryOpen(false)}
        footer={null}
        width={900}
        title={
          <span>
            <HistoryOutlined style={{ marginRight: 8, color: "#4f46e5" }} />
            Lịch sử chia ca (30 ngày gần nhất)
          </span>
        }
        destroyOnClose
      >
        <Table
          dataSource={historyRows}
          loading={historyLoading}
          rowKey={(r, idx) => `${r.date}-${r.shift}-${r.sale}-${idx}`}
          size="small"
          pagination={{ pageSize: 20, showSizeChanger: false }}
          scroll={{ x: 600 }}
          columns={[
            { title: "Ngày", dataIndex: "date", width: 110, sorter: (a, b) => a.date.localeCompare(b.date) },
            {
              title: "Ca",
              dataIndex: "shift",
              width: 130,
              render: (v) => {
                const all = [...SHIFTS_WEEKDAY, ...SHIFTS_SUNDAY];
                const found = all.find((s) => s.key === v);
                return found ? `${found.label} (${found.time})` : v;
              },
            },
            { title: "Sale", dataIndex: "sale", width: 180 },
            { title: "Team MKT", dataIndex: "teamsMKT" },
            { title: "Cập nhật", dataIndex: "updatedAt", width: 160 },
          ]}
        />
      </Modal>
    </div>
  );
};

export default EmployeePageTable;
