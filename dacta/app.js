// Mock data (in-memory)
let usecasesData = [
  {
    id: "UC001",
    name: "Đăng nhập",
    actor: "Người dùng",
    precondition: "Người dùng đã có tài khoản.",
    description:
      "Cho phép người dùng đăng nhập vào ứng dụng T-Zone để truy cập dữ liệu cá nhân.",
    flow: [
      "Hệ thống hiển thị giao diện đăng nhập.",
      "Người dùng nhập email và mật khẩu.",
      "Hệ thống kiểm tra thông tin xác thực.",
      "Nếu đúng, chuyển đến Dashboard cá nhân.",
      "Nếu sai, kích hoạt ngoại lệ A1.",
    ],
    exception:
      "A1: Hiển thị thông báo 'Sai thông tin đăng nhập', yêu cầu nhập lại.",
    postcondition: "Người dùng đăng nhập thành công.",
  },
  {
    id: "UC002",
    name: "Theo dõi chế độ ăn",
    actor: "Người dùng",
    precondition:
      "Người dùng đã đăng nhập và có quyền truy cập mục 'Chế độ ăn'.",
    description:
      "Cho phép người dùng ghi nhận và theo dõi lượng calo, protein, carb và fat tiêu thụ mỗi ngày.",
    flow: [
      "Người dùng truy cập mục 'Chế độ ăn'.",
      "Hệ thống hiển thị tổng kết ngày hiện tại.",
      "Người dùng thêm món ăn hoặc điều chỉnh khẩu phần.",
      "Hệ thống cập nhật dữ liệu dinh dưỡng trong biểu đồ tổng hợp.",
    ],
    exception:
      "A1: Không thể tải dữ liệu hoặc thêm món ăn → Hiển thị thông báo lỗi mạng.",
    postcondition: "Dữ liệu chế độ ăn được cập nhật trong hồ sơ người dùng.",
  },
  {
    id: "UC003",
    name: "Quản lý người dùng",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị.",
    description:
      "Cho phép admin xem, tìm kiếm, và khóa tài khoản người dùng vi phạm.",
    flow: [
      "Admin truy cập trang 'Quản lý người dùng'.",
      "Hệ thống hiển thị danh sách người dùng.",
      "Admin chọn tài khoản cụ thể để xem chi tiết.",
      "Admin có thể khóa hoặc xóa người dùng khỏi hệ thống.",
    ],
    exception:
      "A1: Không thể tải danh sách người dùng → Hiển thị thông báo 'Lỗi hệ thống'.",
    postcondition: "Tài khoản người dùng bị cập nhật trạng thái thành công.",
  },
  {
    id: "UC004",
    name: "Báo cáo hoạt động",
    actor: "Người dùng",
    precondition: "Người dùng đã có lịch sử luyện tập.",
    description:
      "Cho phép người dùng xem báo cáo tổng hợp về mức độ hoạt động trong tuần hoặc tháng.",
    flow: [
      "Người dùng truy cập mục 'Báo cáo'.",
      "Hệ thống hiển thị biểu đồ hoạt động (theo thời gian).",
      "Người dùng có thể chuyển đổi giữa các chế độ xem: ngày / tuần / tháng.",
    ],
    exception:
      "A1: Dữ liệu trống hoặc lỗi truy cập biểu đồ → Hiển thị 'Chưa có dữ liệu hoạt động'.",
    postcondition: "Người dùng nắm được thống kê hoạt động cá nhân.",
  },
  {
    id: "UC005",
    name: "Quản lý thử thách",
    actor: "Admin",
    precondition: "Admin có quyền tạo hoặc chỉnh sửa thử thách.",
    description:
      "Cho phép admin tạo, chỉnh sửa hoặc xóa các thử thách cho người dùng tham gia.",
    flow: [
      "Admin truy cập mục 'Thử thách'.",
      "Hệ thống hiển thị danh sách thử thách hiện tại.",
      "Admin chọn 'Tạo thử thách mới' hoặc 'Chỉnh sửa' thử thách cũ.",
      "Hệ thống lưu mock data vào bộ nhớ tạm để hiển thị lại khi tải trang.",
    ],
    exception:
      "A1: Lỗi khi tải mock data → Hiển thị thông báo 'Không thể tải dữ liệu thử thách'.",
    postcondition: "Thử thách được cập nhật thành công trong danh sách mock.",
  },
];

// Auto-generate additional mock Use Cases from detected features (admin, mobile, auth)
function augmentWithDetectedFeatures() {
  const adminPages = [
    "Dashboard",
    "Users",
    "Activities",
    "Challenges",
    "Exercises",
    "Explore",
    "Guide",
    "MediaLibrary",
    "Meditation",
    "Notifications",
    "Nutrition",
    "Ranking",
    "Reports",
    "Settings",
    "Support",
    "Achievements",
  ];
  const mobilePages = [
    "Home",
    "Dash",
    "Explore",
    "AIChat",
    "Meditation",
    "Nutrition",
    "Workout",
    "RunActivity",
    "RunHistory",
    "Reports",
    "ReportsCalendar",
    "Ranking",
    "Challenges",
    "Notifications",
    "Settings",
    "Profile",
    "EditProfile",
    "PersonalInfo",
    "MapView",
    "Smartwatch",
    "Achievements",
  ];
  const authPages = ["Login", "Register", "ForgotPassword"]; // from components/auth

  const viName = {
    Dashboard: "Trang tổng quan",
    Users: "Quản lý người dùng",
    Activities: "Hoạt động",
    Challenges: "Quản lý thử thách",
    Exercises: "Bài tập",
    Explore: "Khám phá",
    Guide: "Hướng dẫn",
    MediaLibrary: "Thư viện media",
    Meditation: "Thiền",
    Notifications: "Thông báo",
    Nutrition: "Dinh dưỡng",
    Ranking: "Bảng xếp hạng",
    Reports: "Báo cáo",
    Settings: "Cấu hình",
    Support: "Hỗ trợ",
    Achievements: "Thành tựu",
    Home: "Trang chủ",
    Dash: "Bảng điều khiển",
    AIChat: "Trợ lý AI",
    Workout: "Bài tập luyện",
    RunActivity: "Chạy bộ",
    RunHistory: "Lịch sử chạy",
    ReportsCalendar: "Lịch báo cáo",
    Profile: "Hồ sơ",
    EditProfile: "Chỉnh sửa hồ sơ",
    PersonalInfo: "Thông tin cá nhân",
    MapView: "Bản đồ",
    Smartwatch: "Đồng hồ thông minh",
    Login: "Đăng nhập",
    Register: "Đăng ký",
    ForgotPassword: "Quên mật khẩu",
  };

  function upsert(uc) {
    if (usecasesData.some((x) => x.id === uc.id)) return;
    usecasesData.push(uc);
  }

  adminPages.forEach((p, idx) => {
    const id = `ADM_${p.toUpperCase()}`;
    upsert({
      id,
      name: `${viName[p] || p} (Admin)`,
      actor: "Admin",
      precondition: "Admin đã đăng nhập vào hệ thống quản trị.",
      description: `Quản trị viên thao tác chức năng ${viName[p] || p} trong bảng điều khiển Admin.`,
      flow: [
        "Admin mở Dashboard quản trị.",
        `Chọn mục ${viName[p] || p} từ thanh điều hướng.`,
        "Hệ thống tải và hiển thị dữ liệu liên quan.",
      ],
      exception: "Không tải được dữ liệu → Hiển thị 'Lỗi hệ thống'.",
      postcondition: "Thao tác của Admin được ghi nhận trong mock data.",
    });
  });

  mobilePages.forEach((p) => {
    const id = `MOB_${p.toUpperCase()}`;
    upsert({
      id,
      name: `${viName[p] || p} (Mobile)`,
      actor: "Người dùng",
      precondition: "Người dùng đã đăng nhập ứng dụng trên thiết bị di động.",
      description: `Người dùng sử dụng màn hình ${viName[p] || p} trong ứng dụng T‑Zone.`,
      flow: [
        "Người dùng mở ứng dụng.",
        `Đi tới màn hình ${viName[p] || p}.`,
        "Hệ thống hiển thị dữ liệu/tuỳ chọn tương ứng.",
      ],
      exception: "Mạng lỗi → Hiển thị thông báo không thể tải nội dung.",
      postcondition: "Trạng thái người dùng/hiển thị được cập nhật trong phiên làm việc.",
    });
  });

  authPages.forEach((p) => {
    const id = `AUTH_${p.toUpperCase()}`;
    const isLogin = p === "Login";
    const isRegister = p === "Register";
    upsert({
      id,
      name: viName[p] || p,
      actor: "Người dùng",
      precondition: isRegister ? "Người dùng chưa có tài khoản." : "Người dùng đã có/hoặc nhớ thông tin tài khoản.",
      description: isRegister
        ? "Cho phép người dùng tạo tài khoản T‑Zone mới."
        : isLogin
        ? "Cho phép người dùng đăng nhập để truy cập các chức năng."
        : "Hỗ trợ đặt lại mật khẩu khi quên.",
      flow: isRegister
        ? [
            "Mở trang Đăng ký.",
            "Nhập thông tin bắt buộc (email, mật khẩu, xác nhận).",
            "Xác nhận điều khoản và gửi biểu mẫu.",
          ]
        : isLogin
        ? [
            "Mở trang Đăng nhập.",
            "Nhập email và mật khẩu.",
            "Hệ thống xác thực và chuyển đến trang chính.",
          ]
        : [
            "Mở trang Quên mật khẩu.",
            "Nhập email khôi phục.",
            "Hệ thống gửi liên kết đặt lại mật khẩu.",
          ],
      exception: isRegister
        ? "Email đã tồn tại → Yêu cầu dùng email khác."
        : isLogin
        ? "Sai thông tin đăng nhập → Thông báo lỗi."
        : "Email không tồn tại → Thông báo không tìm thấy tài khoản.",
      postcondition: isRegister
        ? "Tài khoản mới được khởi tạo."
        : isLogin
        ? "Phiên đăng nhập được thiết lập."
        : "Liên kết đặt lại mật khẩu được gửi.",
    });
  });
}

// Utilities
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function createEl(tag, className, content) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (content !== undefined) el.textContent = content;
  return el;
}

// State
let currentId = null;

// Elements
const listWrap = document.getElementById("usecaseList");
const listCount = document.getElementById("listCount");
const actorFilter = document.getElementById("actorFilter");
const searchInput = document.getElementById("searchInput");

const detailsPanel = document.getElementById("detailsPanel");
const emptyState = document.getElementById("emptyState");
const detailsBody = document.getElementById("detailsBody");
const dtId = document.getElementById("dtId");
const dtName = document.getElementById("dtName");
const dtActor = document.getElementById("dtActor");
const dtPre = document.getElementById("dtPre");
const dtDesc = document.getElementById("dtDesc");
const dtFlow = document.getElementById("dtFlow");
const dtEx = document.getElementById("dtEx");
const dtPost = document.getElementById("dtPost");

const btnAdd = document.getElementById("btnAdd");
const btnEdit = document.getElementById("btnEdit");
const btnDelete = document.getElementById("btnDelete");
const diagramEl = document.getElementById("diagram");
const plantumlEl = document.getElementById("plantuml");

// Dialog & Form
const dialog = document.getElementById("usecaseDialog");
const form = document.getElementById("usecaseForm");
const dialogTitle = document.getElementById("dialogTitle");
const btnCloseDialog = document.getElementById("btnCloseDialog");
const btnCancel = document.getElementById("btnCancel");

const fId = document.getElementById("fId");
const fName = document.getElementById("fName");
const fActor = document.getElementById("fActor");
const fPre = document.getElementById("fPre");
const fDesc = document.getElementById("fDesc");
const fFlow = document.getElementById("fFlow");
const fEx = document.getElementById("fEx");
const fPost = document.getElementById("fPost");
const fMermaid = document.getElementById("fMermaid");
const fPlantuml = document.getElementById("fPlantuml");

// Render functions
function renderList() {
  const query = searchInput.value.trim().toLowerCase();
  const actor = actorFilter.value;
  const filtered = usecasesData.filter((uc) => {
    const text = [uc.id, uc.name, uc.description, uc.actor].join(" ").toLowerCase();
    const actorOk = actor === "all" ? true : uc.actor === actor;
    return actorOk && text.includes(query);
  });

  listWrap.innerHTML = "";
  filtered.forEach((uc) => {
    const item = createEl("div", "usecase-item");
    const top = createEl("div", "meta");
    top.append(createEl("span", "badge", uc.id));
    top.append(createEl("span", null, uc.actor));
    item.append(top);
    item.append(createEl("div", "name", uc.name));
    item.append(createEl("div", "muted", truncate(uc.description, 140)));
    item.addEventListener("click", () => selectUsecase(uc.id));
    listWrap.append(item);
  });

  listCount.textContent = `${filtered.length} mục`;
}

function truncate(str, len) {
  if (!str) return "";
  return str.length > len ? str.slice(0, len - 1) + "…" : str;
}

function selectUsecase(id) {
  currentId = id;
  const uc = usecasesData.find((x) => x.id === id);
  if (!uc) return;
  emptyState.style.display = "none";
  detailsBody.classList.remove("hidden");
  dtId.textContent = uc.id;
  dtName.textContent = uc.name;
  dtActor.textContent = uc.actor;
  dtPre.textContent = uc.precondition || "";
  dtDesc.textContent = uc.description || "";
  dtEx.textContent = uc.exception || "";
  dtPost.textContent = uc.postcondition || "";
  dtFlow.innerHTML = "";
  (uc.flow || []).forEach((step) => dtFlow.append(createEl("li", null, step)));

  renderDiagram(uc);
  // Build PlantUML source for copy
  plantumlEl.textContent = uc.plantuml || buildPlantUML(uc);
}

// CRUD Handlers
btnAdd.addEventListener("click", () => openForm());
btnEdit.addEventListener("click", () => {
  if (!currentId) return;
  const uc = usecasesData.find((u) => u.id === currentId);
  openForm(uc);
});

btnDelete.addEventListener("click", () => {
  if (!currentId) return;
  const uc = usecasesData.find((u) => u.id === currentId);
  const ok = confirm(`Xóa ${uc.id} – ${uc.name}?`);
  if (!ok) return;
  usecasesData = usecasesData.filter((u) => u.id !== currentId);
  currentId = null;
  detailsBody.classList.add("hidden");
  emptyState.style.display = "block";
  renderList();
});

function openForm(uc) {
  dialogTitle.textContent = uc ? "Chỉnh sửa Use Case" : "Thêm Use Case";
  fId.value = uc?.id || "";
  fId.disabled = !!uc; // ID không đổi khi chỉnh sửa
  fName.value = uc?.name || "";
  fActor.value = uc?.actor || "Người dùng";
  fPre.value = uc?.precondition || "";
  fDesc.value = uc?.description || "";
  fFlow.value = (uc?.flow || []).join("\n");
  fEx.value = uc?.exception || "";
  fPost.value = uc?.postcondition || "";
  fMermaid.value = uc?.mermaid || "";
  fPlantuml.value = uc?.plantuml || "";
  dialog.showModal();
}

btnCloseDialog.addEventListener("click", () => dialog.close());
btnCancel.addEventListener("click", () => dialog.close());

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {
    id: fId.value.trim(),
    name: fName.value.trim(),
    actor: fActor.value,
    precondition: fPre.value.trim(),
    description: fDesc.value.trim(),
    flow: fFlow.value
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    exception: fEx.value.trim(),
    postcondition: fPost.value.trim(),
    mermaid: fMermaid.value.trim() || undefined,
    plantuml: fPlantuml.value.trim() || undefined,
  };

  if (!data.id || !data.name) return;

  const existsIndex = usecasesData.findIndex((u) => u.id === data.id);
  if (existsIndex >= 0) {
    usecasesData[existsIndex] = data;
  } else {
    usecasesData.push(data);
  }

  dialog.close();
  renderList();
  selectUsecase(data.id);
});

// Filters
actorFilter.addEventListener("change", renderList);
searchInput.addEventListener("input", renderList);

// Keyboard: quick find focus
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchInput.focus();
  }
});

// Initial render
augmentWithDetectedFeatures();
enrichCustomSpecs();
renderList();

// Mermaid setup and diagram rendering
if (window.mermaid) {
  window.mermaid.initialize({
    startOnLoad: false,
    theme: "dark",
    securityLevel: "loose",
    fontFamily: "Inter, ui-sans-serif, system-ui",
  });
}

async function renderDiagram(uc) {
  // Theo yêu cầu: xóa sơ đồ hoạt động (Mermaid). Chỉ hiển thị PlantUML code.
  if (!diagramEl) return;
  diagramEl.innerHTML = "";
  diagramEl.style.display = "none";
}

function escapeMermaid(text) {
  return String(text).replaceAll("[", "(").replaceAll("]", ")");
}

// Build PlantUML activity diagram code (new syntax)
function buildPlantUML(uc) {
  const isLogin = uc.id === "UC001" || uc.id === "AUTH_LOGIN" || /đăng nhập/i.test(uc.name);
  if (isLogin) {
    return [
      "@startuml",
      "title Sơ đồ Hoạt động Đăng nhập",
      "",
      "start",
      ":Người dùng nhập email và mật khẩu;",
      ":Xác thực thông tin đăng nhập với cơ sở dữ liệu;",
      "",
      "if (Thông tin đăng nhập hợp lệ?) then (có)",
      "  :Cấp quyền truy cập;",
      "  :Chuyển hướng đến trang chính;",
      "else (không)",
      "  :Hiển thị thông báo lỗi;",
      "  :Yêu cầu người dùng thử lại;",
      "endif",
      "",
      "end",
      "@enduml",
    ].join("\n");
  }

  const flow = Array.isArray(uc.flow) ? uc.flow.slice() : [];
  const step1 = flow[0] || `Người dùng thực hiện '${uc.name}'`;
  const step2 = flow[1] || "Hệ thống xử lý yêu cầu";
  const success1 = flow[2] || (uc.postcondition ? uc.postcondition : "Hoàn tất tác vụ");
  const success2 = flow[3] || "Chuyển hướng/kết thúc";
  const fail1 = uc.exception || "Hiển thị thông báo lỗi";
  const fail2 = "Yêu cầu người dùng thử lại";

  return [
    "@startuml",
    `title ${uc.name} — Sơ đồ hoạt động`,
    "",
    "start",
    `:${step1};`,
    `:${step2};`,
    "",
    "if (Thông tin/Thao tác hợp lệ?) then (có)",
    `  :${success1};`,
    `  :${success2};`,
    "else (không)",
    `  :${fail1};`,
    `  :${fail2};`,
    "endif",
    "",
    "end",
    "@enduml",
  ].join("\n");
}

// Add richer flows + custom diagrams for key Admin/User features
function enrichCustomSpecs() {
  const byId = (id) => usecasesData.find((u) => u.id === id);

  // Admin - Users management
  const admUsers = byId("ADM_USERS");
  if (admUsers) {
    admUsers.flow = [
      "Admin mở 'Quản lý người dùng'",
      "Hệ thống nạp danh sách người dùng + phân trang",
      "Admin tìm kiếm/chọn người dùng mục tiêu",
      "Admin thay đổi trạng thái: Khóa/Mở khóa/Tạo mới",
    ];
    admUsers.exception = "Không tải được dữ liệu hoặc thao tác thất bại → Thông báo lỗi";
    admUsers.postcondition = "Danh sách người dùng phản ánh thay đổi trạng thái";
    admUsers.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A([Mở trang Quản lý người dùng]);",
      "A --> B([Nạp danh sách + phân trang]);",
      "B --> C([Chọn người dùng/Thao tác]);",
      "C --> D{Hành động hợp lệ?};",
      "D -- có --> E([Cập nhật trạng thái]); --> F([Làm mới danh sách]); --> end(( )):::term;",
      "D -- không --> X([Hiển thị lỗi]); --> C;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admUsers.plantuml = [
      "@startuml",
      "title Quản lý người dùng — Sơ đồ hoạt động",
      "start",
      ":Mở trang Quản lý người dùng;",
      ":Nạp danh sách + phân trang;",
      "if (Hành động hợp lệ?) then (có)",
      "  :Cập nhật trạng thái;",
      "  :Làm mới danh sách;",
      "else (không)",
      "  :Hiển thị lỗi;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Challenges
  const admChallenges = byId("ADM_CHALLENGES");
  if (admChallenges) {
    admChallenges.flow = [
      "Admin mở 'Thử thách'",
      "Hệ thống hiển thị danh sách thử thách",
      "Admin tạo mới/chỉnh sửa nội dung",
      "Hệ thống lưu thay đổi (mock) và cập nhật danh sách",
    ];
    admChallenges.exception = "Dữ liệu không hợp lệ hoặc lưu thất bại → Thông báo lỗi";
    admChallenges.postcondition = "Thử thách hiển thị theo phiên bản mới";
  }

  // Admin - Activities (quản trị hoạt động chạy bộ của người dùng)
  const admActivities = byId("ADM_ACTIVITIES");
  if (admActivities) {
    admActivities.flow = [
      "Admin mở trang Hoạt động",
      "Hệ thống ưu tiên gọi API backend (có kèm token) để lấy danh sách",
      "Nếu API lỗi → dùng mock (fallback) để hiển thị",
      "Admin lọc theo thời gian, tìm kiếm theo tên/ghi chú",
      "Xem thống kê tổng, xem chi tiết bản đồ của 1 hoạt động",
      "Xóa hoạt động (Firestore hoặc mock) khi cần",
    ];
    admActivities.exception = "Lỗi API/không có quyền → chuyển sang mock; xóa thất bại → thông báo";
    admActivities.postcondition = "Danh sách hiển thị đúng bộ lọc; thao tác xóa được phản ánh trên UI";
    admActivities.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A([Mở trang Hoạt động Admin]);",
      "A --> B{Gọi API backend thành công?};",
      "B -- có --> C([Đổ danh sách hoạt động từ API]);",
      "B -- không --> D([Sinh danh sách mock]);",
      "C --> E([Áp dụng bộ lọc tìm kiếm/khoảng thời gian]);",
      "D --> E;",
      "E --> F{Admin thao tác?};",
      "F -- Xem chi tiết --> G([Hiển thị thông tin + bản đồ]); --> E;",
      "F -- Xóa --> H([Xóa trên Firestore hoặc danh sách mock]); --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admActivities.plantuml = [
      "@startuml",
      "title Admin — Hoạt động",
      "start",
      ":Mở trang Hoạt động;",
      "if (API backend OK?) then (có)",
      "  :Tải danh sách từ API;",
      "else (không)",
      "  :Sinh danh sách mock;",
      "endif",
      ":Áp bộ lọc tìm kiếm/khoảng thời gian;",
      "if (Thao tác?) then (Xem chi tiết)",
      "  :Hiển thị bản đồ + thông tin;",
      "elseif (Xóa) then (Xóa)",
      "  :Xóa Firestore/Mock;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Users (đã khai báo ở đầu hàm enrichCustomSpecs)

  // Admin - Reports
  const admReports = byId("ADM_REPORTS");
  if (admReports) {
    admReports.flow = [
      "Admin mở trang Báo cáo",
      "Gọi API thống kê; nếu lỗi → lấy Firestore",
      "Tổng hợp chỉ số + dựng biểu đồ",
      "Cho phép xuất CSV/Excel/PDF",
    ];
    admReports.postcondition = "Số liệu và biểu đồ hiển thị; file báo cáo được tải về khi xuất";
    admReports.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở trang Báo cáo];",
      "A --> B{API ok?};",
      "B -- có --> C[Nhận stats, weekly, calories];",
      "B -- không --> D[Đếm từ Firestore users/run_activities/...];",
      "C --> E[Dựng biểu đồ + bảng];",
      "D --> E;",
      "E --> F{Xuất file?};",
      "F -- CSV/Excel/PDF --> G[Tạo & tải file]; --> E;",
      "F -- Không --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admReports.plantuml = [
      "@startuml",
      "title Admin — Báo cáo",
      "start",
      ":Mở trang Báo cáo;",
      "if (API ok?) then (có)",
      "  :Nhận thống kê;",
      "else (không)",
      "  :Đọc Firestore tổng hợp;",
      "endif",
      ":Hiển thị biểu đồ/bảng;",
      "if (Xuất file?) then (có)",
      "  :Tạo và tải CSV/Excel/PDF;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Dashboard
  const admDashboard = byId("ADM_DASHBOARD");
  if (admDashboard) {
    admDashboard.flow = [
      "Admin mở Dashboard",
      "Gọi API tổng quan; nếu thiếu số liệu → phủ Firestore",
      "Tính active users, today activities, top users",
      "Hiển thị StatCards, biểu đồ, thông báo hệ thống",
    ];
    admDashboard.postcondition = "Dashboard hiển thị số liệu mới nhất; có thể điều hướng nhanh";
    admDashboard.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Dashboard];",
      "A --> B[Gọi API /dashboard];",
      "B --> C{Số liệu thiếu?};",
      "C -- có --> D[Overlay từ Firestore collections];",
      "C -- không --> E[Render số liệu];",
      "D --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admDashboard.plantuml = [
      "@startuml",
      "title Admin — Dashboard",
      "start",
      ":Mở Dashboard;",
      ":Gọi API /dashboard;",
      "if (Thiếu số liệu?) then (có)",
      "  :Overlay từ Firestore;",
      "endif",
      ":Render số liệu & biểu đồ;",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Notifications
  const admNoti = byId("ADM_NOTIFICATIONS");
  if (admNoti) {
    admNoti.flow = [
      "Admin mở trang Thông báo",
      "Gọi API lấy danh sách; lỗi → dùng mock",
      "Admin tạo thông báo mới (POST) hoặc xóa (DELETE)",
    ];
    admNoti.postcondition = "Thông báo được lưu/gửi; danh sách cập nhật theo thời gian gửi";
    admNoti.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Notifications];",
      "A --> B{API ok?};",
      "B -- có --> C[Tải danh sách];",
      "B -- không --> D[Dùng mock];",
      "C --> E[Hiển thị + thống kê theo loại];",
      "D --> E;",
      "E --> F{Gửi/Xóa?};",
      "F -- Gửi --> G[POST /notifications]; --> E;",
      "F -- Xóa --> H[DELETE /notifications/:id]; --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admNoti.plantuml = [
      "@startuml",
      "title Admin — Thông báo",
      "start",
      ":Mở Notifications;",
      "if (API ok?) then (có)",
      "  :Tải danh sách;",
      "else (không)",
      "  :Dùng mock;",
      "endif",
      "if (Gửi/Xóa?) then (Gửi)",
      "  :POST /notifications;",
      "elseif (Xóa) then (Xóa)",
      "  :DELETE /notifications/:id;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Exercises
  const admExercises = byId("ADM_EXERCISES");
  if (admExercises) {
    admExercises.flow = [
      "Admin mở trang Bài tập",
      "Đọc Firestore 'exercises'",
      "Lọc theo danh mục/độ khó/tìm kiếm",
      "Thêm mới (tạo id ex-xxx), Sửa, Xóa",
    ];
    admExercises.postcondition = "Bộ sưu tập bài tập được cập nhật đúng; UI phản ánh ngay";
    admExercises.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Exercises];",
      "A --> B[Đọc Firestore];",
      "B --> C[Áp bộ lọc & tìm kiếm];",
      "C --> D{Thao tác?};",
      "D -- Thêm --> E[Tạo ex-xxx setDoc]; --> B;",
      "D -- Sửa --> F[updateDoc]; --> B;",
      "D -- Xóa --> G[deleteDoc]; --> B;",
      "C --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admExercises.plantuml = [
      "@startuml",
      "title Admin — Bài tập",
      "start",
      ":Mở Exercises;",
      ":Đọc Firestore;",
      ":Áp bộ lọc/tìm kiếm;",
      "if (Thao tác?) then (Thêm)",
      "  :Tạo ex-xxx (setDoc);",
      "elseif (Sửa) then (Sửa)",
      "  :updateDoc;",
      "elseif (Xóa) then (Xóa)",
      "  :deleteDoc;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Support
  const admSupport = byId("ADM_SUPPORT");
  if (admSupport) {
    admSupport.flow = [
      "Admin mở Hỗ trợ",
      "Gọi API lấy ticket; nếu lỗi → mock",
      "Lọc theo trạng thái/độ ưu tiên/tìm kiếm",
      "Phản hồi (POST respond), cập nhật trạng thái (PUT), xóa (DELETE)",
    ];
    admSupport.postcondition = "Ticket được cập nhật trạng thái/ phản hồi; danh sách làm mới";
    admSupport.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Support];",
      "A --> B{API ok?};",
      "B -- có --> C[Tải tickets];",
      "B -- không --> D[Dùng mock];",
      "C --> E[Áp lọc + tìm kiếm];",
      "D --> E;",
      "E --> F{Hành động?};",
      "F -- Phản hồi --> G[POST /respond]; --> E;",
      "F -- Cập nhật trạng thái --> H[PUT /status]; --> E;",
      "F -- Xóa --> I[DELETE ticket]; --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admSupport.plantuml = [
      "@startuml",
      "title Admin — Hỗ trợ",
      "start",
      ":Mở Support;",
      "if (API ok?) then (có)",
      "  :Tải tickets;",
      "else (không)",
      "  :Dùng mock;",
      "endif",
      "if (Hành động?) then (Phản hồi)",
      "  :POST /respond;",
      "elseif (Trạng thái) then (Cập nhật)",
      "  :PUT /status;",
      "elseif (Xóa) then (Xóa)",
      "  :DELETE ticket;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Settings
  const admSettings = byId("ADM_SETTINGS");
  if (admSettings) {
    admSettings.flow = [
      "Admin mở Cài đặt",
      "Gọi API tải settings; lỗi → dùng mặc định",
      "Chỉnh các mục (thông báo, backup, hệ thống, nâng cao)",
      "Lưu (PUT /settings)",
    ];
    admSettings.postcondition = "Thiết lập hệ thống được cập nhật trên backend";
    admSettings.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Settings];",
      "A --> B{API ok?};",
      "B -- có --> C[Nhận cấu hình];",
      "B -- không --> D[Dùng mặc định];",
      "C --> E[Hiển thị & chỉnh sửa];",
      "D --> E;",
      "E --> F{Lưu?};",
      "F -- Có --> G[PUT /settings]; --> E;",
      "F -- Không --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admSettings.plantuml = [
      "@startuml",
      "title Admin — Cài đặt",
      "start",
      ":Mở Settings;",
      "if (API ok?) then (có)",
      "  :Nhận cấu hình;",
      "else (không)",
      "  :Dùng mặc định;",
      "endif",
      ":Chỉnh sửa cài đặt;",
      "if (Lưu?) then (Có)",
      "  :PUT /settings;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Achievements
  const admAchievements = byId("ADM_ACHIEVEMENTS");
  if (admAchievements) {
    admAchievements.flow = [
      "Admin mở Thành tích",
      "Gọi API; nếu lỗi → đọc Firestore 'achievements'",
      "Lọc theo cấp độ; thêm/sửa/xóa huy hiệu",
    ];
    admAchievements.postcondition = "Thành tích được cập nhật; người dùng có thể nhận theo điều kiện";
    admAchievements.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Achievements];",
      "A --> B{API ok?};",
      "B -- có --> C[Tải danh sách];",
      "B -- không --> D[Đọc Firestore achievements];",
      "C --> E[Áp lọc cấp độ/tìm kiếm];",
      "D --> E;",
      "E --> F{Thao tác?};",
      "F -- Thêm/Sửa --> G[setDoc/updateDoc]; --> E;",
      "F -- Xóa --> H[deleteDoc]; --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admAchievements.plantuml = [
      "@startuml",
      "title Admin — Thành tích",
      "start",
      ":Mở Achievements;",
      "if (API ok?) then (có)",
      "  :Tải danh sách;",
      "else (không)",
      "  :Đọc Firestore;",
      "endif",
      "if (Thao tác?) then (Thêm/Sửa)",
      "  :setDoc/updateDoc;",
      "elseif (Xóa) then (Xóa)",
      "  :deleteDoc;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Explore
  const admExplore = byId("ADM_EXPLORE");
  if (admExplore) {
    admExplore.flow = [
      "Admin mở Khám phá",
      "Đọc Firestore: exercises/meditations/run_activities/explore_content",
      "Lọc theo loại & cấp độ, xem top phổ biến/yêu thích",
      "Thêm/Sửa/Ẩn/Hiện/Xóa nội dung explore_content",
    ];
    admExplore.postcondition = "Nội dung khám phá hiển thị đúng lựa chọn public/hidden";
    admExplore.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Explore];",
      "A --> B[Đọc nhiều collections Firestore];",
      "B --> C[Hiển thị top phổ biến/yêu thích];",
      "C --> D{Quản lý nội dung?};",
      "D -- Thêm/Sửa --> E[setDoc/updateDoc explore_content]; --> B;",
      "D -- Ẩn/Hiện --> F[updateDoc visible]; --> B;",
      "D -- Xóa --> G[deleteDoc explore_content]; --> B;",
      "C --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admExplore.plantuml = [
      "@startuml",
      "title Admin — Khám phá",
      "start",
      ":Mở Explore;",
      ":Đọc nhiều collections;",
      ":Hiển thị top;",
      "if (Quản lý nội dung?) then (Thêm/Sửa)",
      "  :setDoc/updateDoc explore_content;",
      "elseif (Ẩn/Hiện) then (Ẩn/Hiện)",
      "  :update visible;",
      "elseif (Xóa) then (Xóa)",
      "  :deleteDoc;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Guide
  const admGuide = byId("ADM_GUIDE");
  if (admGuide) {
    admGuide.flow = [
      "Admin mở Hướng dẫn",
      "Gọi API lấy guides; lỗi → mock",
      "Lọc theo danh mục, tìm kiếm; thêm/sửa/xóa qua API",
    ];
    admGuide.postcondition = "Bài hướng dẫn được tạo/cập nhật/xóa trên backend";
    admGuide.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Guides];",
      "A --> B{API ok?};",
      "B -- có --> C[Tải guides];",
      "B -- không --> D[Dùng mock];",
      "C --> E[Áp bộ lọc/tìm kiếm];",
      "D --> E;",
      "E --> F{Thao tác?};",
      "F -- Thêm/Sửa --> G[POST/PUT /guides]; --> E;",
      "F -- Xóa --> H[DELETE /guides/:id]; --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admGuide.plantuml = [
      "@startuml",
      "title Admin — Hướng dẫn",
      "start",
      ":Mở Guides;",
      "if (API ok?) then (có)",
      "  :Tải guides;",
      "else (không)",
      "  :Dùng mock;",
      "endif",
      "if (Thao tác?) then (Thêm/Sửa)",
      "  :POST/PUT /guides;",
      "elseif (Xóa) then (Xóa)",
      "  :DELETE /guides/:id;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Media Library
  const admMedia = byId("ADM_MEDIALIB");
  if (admMedia) {
    admMedia.flow = [
      "Admin mở Thư viện Media",
      "Gọi API; lỗi → mock",
      "Tìm kiếm, lọc theo loại; thêm/sửa/xóa media",
    ];
    admMedia.postcondition = "Media được lưu/xóa qua API; danh sách hiển thị đúng";
    admMedia.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Media];",
      "A --> B{API ok?};",
      "B -- có --> C[Tải media];",
      "B -- không --> D[Dùng mock];",
      "C --> E[Tìm kiếm/Lọc loại];",
      "D --> E;",
      "E --> F{Thao tác?};",
      "F -- Thêm/Sửa --> G[POST/PUT /media]; --> E;",
      "F -- Xóa --> H[DELETE /media/:id]; --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admMedia.plantuml = [
      "@startuml",
      "title Admin — Media",
      "start",
      ":Mở Media;",
      "if (API ok?) then (có)",
      "  :Tải media;",
      "else (không)",
      "  :Dùng mock;",
      "endif",
      "if (Thao tác?) then (Thêm/Sửa)",
      "  :POST/PUT /media;",
      "elseif (Xóa) then (Xóa)",
      "  :DELETE /media/:id;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Meditation Management
  const admMeditation = byId("ADM_MEDITATION");
  if (admMeditation) {
    admMeditation.flow = [
      "Admin mở Thiền",
      "Gọi service lấy danh sách (MySQL/Firebase có thể chuyển) + thống kê",
      "Lọc theo loại/cấp độ/sort; thêm/sửa; toggle trạng thái; xóa",
    ];
    admMeditation.postcondition = "Danh sách thiền và thống kê được cập nhật; nguồn dữ liệu theo lựa chọn";
    admMeditation.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Thiền Admin];",
      "A --> B[Lấy danh sách qua service];",
      "B --> C[Hiển thị thống kê tuần/streak/overview];",
      "C --> D{Thao tác?};",
      "D -- Thêm/Sửa --> E[create/update meditation]; --> B;",
      "D -- Đổi trạng thái --> F[toggle status]; --> B;",
      "D -- Xóa --> G[delete meditation]; --> B;",
      "C --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admMeditation.plantuml = [
      "@startuml",
      "title Admin — Thiền",
      "start",
      ":Mở Thiền Admin;",
      ":Lấy danh sách qua service;",
      ":Hiển thị thống kê;",
      "if (Thao tác?) then (Thêm/Sửa)",
      "  :create/update;",
      "elseif (Đổi trạng thái) then (Toggle)",
      "  :toggle status;",
      "elseif (Xóa) then (Xóa)",
      "  :delete;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Nutrition Management
  const admNutrition = byId("ADM_NUTRITION");
  if (admNutrition) {
    admNutrition.flow = [
      "Admin mở Dinh dưỡng",
      "Gọi API; lỗi → mock",
      "Xem tổng calo/protein/carb/fat; thêm/sửa/xóa thực phẩm",
    ];
    admNutrition.postcondition = "Danh mục thực phẩm được cập nhật; thống kê tổng thay đổi";
    admNutrition.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Nutrition Admin];",
      "A --> B{API ok?};",
      "B -- có --> C[Tải foods];",
      "B -- không --> D[Dùng mock];",
      "C --> E[Tính tổng macro & hiển thị chart];",
      "D --> E;",
      "E --> F{Thao tác?};",
      "F -- Thêm/Sửa --> G[POST/PUT /nutrition]; --> E;",
      "F -- Xóa --> H[DELETE /nutrition/:id]; --> E;",
      "E --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admNutrition.plantuml = [
      "@startuml",
      "title Admin — Dinh dưỡng",
      "start",
      ":Mở Nutrition;",
      "if (API ok?) then (có)",
      "  :Tải foods;",
      "else (không)",
      "  :Dùng mock;",
      "endif",
      ":Tính tổng macro & chart;",
      "if (Thao tác?) then (Thêm/Sửa)",
      "  :POST/PUT /nutrition;",
      "elseif (Xóa) then (Xóa)",
      "  :DELETE /nutrition/:id;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Ranking
  const admRanking = byId("ADM_RANKING");
  if (admRanking) {
    admRanking.flow = [
      "Admin mở Bảng xếp hạng",
      "Đọc Firestore 'users' để tính điểm, quãng đường, streak...",
      "Chọn tiêu chí (points/distance/...) và thời gian để sắp xếp",
    ];
    admRanking.postcondition = "Danh sách xếp hạng được hiển thị theo bộ lọc hiện tại";
    admRanking.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở Ranking];",
      "A --> B[Đọc users từ Firestore];",
      "B --> C[Sắp xếp theo tiêu chí chọn];",
      "C --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admRanking.plantuml = [
      "@startuml",
      "title Admin — Xếp hạng",
      "start",
      ":Mở Ranking;",
      ":Đọc users Firestore;",
      ":Sắp xếp theo tiêu chí & thời gian;",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Admin - Login
  const admLogin = byId("ADM_LOGIN");
  if (admLogin) {
    admLogin.flow = [
      "Admin mở trang đăng nhập",
      "Nhập email/mật khẩu → gọi API tạo Firebase custom token",
      "Đăng nhập Firebase bằng custom token và chuyển vào /admin",
    ];
    admLogin.postcondition = "Phiên đăng nhập admin được thiết lập với Firebase";
    admLogin.mermaid = [
      "flowchart TB",
      "start(( )):::term --> A[Mở trang Admin Login];",
      "A --> B[Nhập email/mật khẩu];",
      "B --> C[POST /api/auth/admin-password-login];",
      "C --> D{OK?};",
      "D -- có --> E[signInWithCustomToken]; --> F[Đi tới /admin]; --> end(( )):::term;",
      "D -- không --> G[Hiển thị lỗi]; --> B;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
    admLogin.plantuml = [
      "@startuml",
      "title Admin — Đăng nhập",
      "start",
      ":Mở trang đăng nhập;",
      ":Nhập email/mật khẩu;",
      ":POST /api/auth/admin-password-login;",
      "if (OK?) then (có)",
      "  :signInWithCustomToken;",
      "  :Đi tới /admin;",
      "else (không)",
      "  :Hiển thị lỗi;",
      "endif",
      "end",
      "@enduml",
    ].join("\n");
  }

  // Mobile - RunActivity
  const mobRun = byId("MOB_RUNACTIVITY");
  if (mobRun) {
    mobRun.flow = [
      "Người dùng vào màn hình Chạy bộ",
      "Hệ thống xin quyền GPS và khởi tạo cảm biến",
      "Người dùng bấm Bắt đầu",
      "Ghi nhận quãng đường, thời gian, nhịp; vẽ tuyến đường",
      "Người dùng bấm Kết thúc → Lưu phiên chạy",
    ];
    mobRun.exception = "Từ chối quyền GPS hoặc mất tín hiệu → Tạm dừng/Thông báo";
    mobRun.postcondition = "Phiên chạy được lưu vào lịch sử (mock)";
  }

  // Mobile - Nutrition
  const mobNutri = byId("MOB_NUTRITION");
  if (mobNutri) {
    mobNutri.flow = [
      "Mở màn hình Dinh dưỡng",
      "Hiển thị tổng quan macro ngày",
      "Thêm món ăn hoặc chỉnh khẩu phần",
      "Cập nhật tính toán macro và biểu đồ",
    ];
    mobNutri.exception = "Không có mạng hoặc dữ liệu cục bộ lỗi → Hiển thị thông báo";
    mobNutri.postcondition = "Tổng quan macro thay đổi theo mục vừa thêm";
    mobNutri.mermaid = [
      "flowchart TB",
      "start(( )):::term --> N1([Mở màn hình Dinh dưỡng]);",
      "N1 --> N2([Hiển thị tổng quan macro ngày]);",
      "N2 --> D{Thêm/Chỉnh sửa món?};",
      "D -- có --> N3([Cập nhật mục đã chọn]); --> N4([Tính lại macro + biểu đồ]); --> end(( )):::term;",
      "D -- không --> end(( )):::term;",
      "classDef term fill:#111,stroke:#111,stroke-width:2;",
    ].join("\n");
  }

  // Mobile - Meditation
  const mobMeditation = byId("MOB_MEDITATION");
  if (mobMeditation) {
    mobMeditation.flow = [
      "Mở màn hình Thiền và tìm kiếm bài phù hợp",
      "Chọn bài thiền và xem chi tiết",
      "Bắt đầu phiên thiền, ghi nhận thời lượng",
      "Hoàn thành và cập nhật thử thách/nhật ký",
    ];
    mobMeditation.exception = "Chưa đăng nhập hoặc lỗi khi tạo phiên → Thông báo và dừng";
    mobMeditation.postcondition = "Phiên thiền được ghi vào activity logs (mock/Firebase)";
  }

  // Mobile - Workout
  const mobWorkout = byId("MOB_WORKOUT");
  if (mobWorkout) {
    mobWorkout.flow = [
      "Mở màn hình Tập luyện, lọc theo loại/cấp độ/thời lượng",
      "Chọn bài tập → xem chi tiết động tác",
      "Bắt đầu phiên tập: đếm thời gian, chuyển bài, nghỉ giữa hiệp",
      "Kết thúc → lưu phiên, cập nhật thử thách và activity logs",
    ];
    mobWorkout.exception = "Chưa đăng nhập hoặc không có bài tập hợp lệ → Thông báo";
    mobWorkout.postcondition = "Phiên tập được lưu và tiến độ thử thách được cập nhật";
  }

  // Mobile - Smartwatch
  const mobSmart = byId("MOB_SMARTWATCH");
  if (mobSmart) {
    mobSmart.flow = [
      "Mở trang Smartwatch và tải thiết bị + quyền",
      "Kết nối/đồng bộ thiết bị, cấu hình tự đồng bộ",
      "Xem trạng thái pin, lần đồng bộ cuối, xử lý sự cố",
    ];
    mobSmart.exception = "Thiết bị ngắt kết nối hoặc thiếu quyền → Hiển thị cảnh báo/hướng dẫn";
    mobSmart.postcondition = "Thiết bị được kết nối/đồng bộ theo cài đặt người dùng";
  }

  // Mobile - RunHistory
  const mobRunHistory = byId("MOB_RUNHISTORY");
  if (mobRunHistory) {
    mobRunHistory.flow = [
      "Tải lịch sử các phiên chạy từ dịch vụ runningService",
      "Tính thống kê tổng: quãng đường, thời gian, calories",
      "Hiển thị danh sách buổi chạy và bản đồ lộ trình",
    ];
    mobRunHistory.exception = "Không tải được lịch sử → Hiển thị thông báo và danh sách trống";
    mobRunHistory.postcondition = "Người dùng xem được thống kê và chi tiết phiên chạy cũ";
  }

  // Mobile - ReportsCalendar
  const mobReportsCal = byId("MOB_REPORTSCALENDAR");
  if (mobReportsCal) {
    mobReportsCal.flow = [
      "Mở lịch báo cáo tháng",
      "Tổng hợp nhật ký hoạt động theo ngày từ Firebase",
      "Chọn ngày để xem danh sách hoạt động và chỉ số",
    ];
    mobReportsCal.exception = "Không có dữ liệu → Hiển thị trống và gợi ý";
    mobReportsCal.postcondition = "Người dùng theo dõi hoạt động theo từng ngày";
  }
  // Mobile - Reports
  const mobReports = byId("MOB_REPORTS");
  if (mobReports) {
    mobReports.flow = [
      "Mở màn hình Báo cáo",
      "Tải nhật ký hoạt động từ Firebase",
      "Chọn phạm vi (tuần/tháng) & loại biểu đồ",
      "Xem biểu đồ và tổng hợp, có thể xuất PDF",
    ];
    mobReports.exception = "Không có dữ liệu hoặc lỗi mạng → Hiển thị 0 và gợi ý";
    mobReports.postcondition = "Người dùng nắm được tiến độ luyện tập";
  }

  // Mobile - Profile
  const mobProfile = byId("MOB_PROFILE");
  if (mobProfile) {
    mobProfile.flow = [
      "Mở màn hình Cá nhân",
      "Nạp hồ sơ, thành tích, kế hoạch và nhật ký",
      "Người dùng xem và điều hướng tới mục chi tiết (Settings/PersonalInfo/Goals)",
    ];
    mobProfile.exception = "Không tải được hồ sơ → Hiển thị mặc định và cảnh báo";
    mobProfile.postcondition = "Thông tin cá nhân và tiến độ được cập nhật trên UI";
  }
}


