// Mock data (in-memory) - Đặc tả Use Case phần Người dùng
let usecasesData = [
  {
    id: "UC001",
    name: "Đăng ký tài khoản",
    actor: "Người dùng",
    precondition: "Người dùng chưa có tài khoản trong hệ thống",
    description: "Cho phép người dùng tạo tài khoản mới để sử dụng ứng dụng T-Zone",
    flow: [
      "Hệ thống hiển thị giao diện đăng ký",
      "Người dùng nhập họ tên, tên người dùng, email, số điện thoại",
      "Người dùng nhập mật khẩu và xác nhận mật khẩu",
      "Người dùng đánh dấu đồng ý với điều khoản sử dụng",
      "Hệ thống kiểm tra tính hợp lệ của dữ liệu (client-side validation)",
      "Nếu dữ liệu hợp lệ, hệ thống gửi yêu cầu đăng ký đến máy chủ",
      "Máy chủ xử lý và tạo tài khoản, nếu thành công thì A1, nếu thất bại thì A2",
      "Hệ thống đồng bộ tài khoản với hệ thống xác thực",
      "Hệ thống lưu thông tin người dùng vào cơ sở dữ liệu",
      "Hệ thống hiển thị thông báo đăng ký thành công",
      "Hệ thống chuyển đến màn hình thiết lập mục tiêu"
    ],
    exception: "A1: Dữ liệu không hợp lệ → Hiển thị lỗi kiểm tra dữ liệu, quay lại bước 2\nA2: Máy chủ trả về lỗi (email đã tồn tại, username không hợp lệ...) → Hiển thị thông báo lỗi từ máy chủ, quay lại màn hình đăng ký",
    postcondition: "Người dùng đã có tài khoản và được chuyển đến màn hình thiết lập mục tiêu"
  },
  {
    id: "UC002",
    name: "Đăng nhập",
    actor: "Người dùng",
    precondition: "Người dùng đã có tài khoản trong hệ thống",
    description: "Cho phép người dùng đăng nhập vào ứng dụng bằng email/số điện thoại/username và mật khẩu",
    flow: [
      "Hệ thống hiển thị giao diện đăng nhập",
      "Người dùng nhập email/số điện thoại/username và mật khẩu",
      "Hệ thống kiểm tra tính hợp lệ của thông tin",
      "Hệ thống xác định email thực tế từ thông tin nhập (nếu nhập phone/username thì tra cứu trong cơ sở dữ liệu)",
      "Hệ thống thử đăng nhập qua máy chủ để lấy mã xác thực, nếu thành công thì A1, nếu thất bại thì A2",
      "Hệ thống xác thực người dùng",
      "Hệ thống chuyển đến trang chủ hoặc dashboard"
    ],
    exception: "A1: Đăng nhập máy chủ thành công → Xác thực bằng mã từ máy chủ\nA2: Đăng nhập máy chủ thất bại → Thử đăng nhập trực tiếp bằng email và mật khẩu, nếu thất bại thì A3\nA3: Thông tin đăng nhập không đúng → Hiển thị lỗi đăng nhập (sai mật khẩu, tài khoản không tồn tại...), quay lại màn hình đăng nhập",
    postcondition: "Người dùng đã đăng nhập thành công và được chuyển đến trang chủ"
  },
  {
    id: "UC003",
    name: "Tìm kiếm nội dung",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập hoặc đang sử dụng ứng dụng",
    description: "Cho phép người dùng tìm kiếm và lọc các nội dung trong ứng dụng (bài tập, thiền, dinh dưỡng...)",
    flow: [
      "Người dùng mở chức năng tìm kiếm",
      "Người dùng nhập từ khóa vào ô tìm kiếm",
      "Hệ thống tìm kiếm nội dung khớp với từ khóa theo thời gian thực",
      "Hệ thống hiển thị danh sách kết quả tìm kiếm",
      "Nếu người dùng muốn áp dụng bộ lọc, hệ thống hiển thị các tùy chọn lọc (loại nội dung, cấp độ, thời lượng...)",
      "Người dùng chọn các tiêu chí lọc",
      "Hệ thống cập nhật kết quả theo bộ lọc",
      "Người dùng chọn một kết quả từ danh sách",
      "Hệ thống chuyển đến trang chi tiết nội dung đã chọn"
    ],
    exception: "A1: Không tìm thấy kết quả → Hiển thị thông báo 'Không tìm thấy kết quả'",
    postcondition: "Người dùng đã tìm thấy và xem được nội dung mong muốn"
  },
  {
    id: "UC004",
    name: "Bắt đầu buổi chạy GPS",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập và thiết bị có hỗ trợ GPS",
    description: "Cho phép người dùng bắt đầu một buổi chạy bộ với theo dõi GPS, tính toán quãng đường, thời gian và calo",
    flow: [
      "Người dùng truy cập màn hình chạy bộ",
      "Người dùng chọn loại hoạt động (chạy bộ hoặc đi bộ)",
      "Người dùng đặt mục tiêu khoảng cách hoặc thời gian",
      "Người dùng tùy chọn chọn nhạc nền",
      "Người dùng nhấn nút 'Bắt đầu'",
      "Hệ thống yêu cầu quyền truy cập vị trí, nếu được cấp thì A1, nếu không thì A2",
      "Hệ thống bắt đầu theo dõi vị trí GPS",
      "Hệ thống tạo phiên chạy bộ mới và bắt đầu đếm thời gian",
      "Hệ thống cập nhật vị trí, quãng đường, thời gian theo thời gian thực",
      "Hệ thống hiển thị thông tin trên bản đồ và bảng điều khiển",
      "Nếu người dùng nhấn tạm dừng, hệ thống tạm dừng đếm thời gian, nếu nhấn tiếp tục thì quay lại bước 9, nếu nhấn kết thúc thì A3",
      "Người dùng nhấn kết thúc buổi chạy",
      "Hệ thống lưu thông tin phiên chạy bộ vào cơ sở dữ liệu",
      "Hệ thống tính toán và cộng điểm kinh nghiệm",
      "Hệ thống cập nhật tiến độ các kế hoạch liên quan",
      "Hệ thống hiển thị tóm tắt kết quả chạy bộ"
    ],
    exception: "A1: Có quyền truy cập vị trí → Tiếp tục luồng chính\nA2: Không có quyền truy cập vị trí → Hiển thị thông báo yêu cầu cấp quyền, quay lại bước 1\nA3: Người dùng kết thúc buổi chạy → Chuyển đến bước 12",
    postcondition: "Phiên chạy bộ đã được lưu, điểm kinh nghiệm đã được cộng, tiến độ kế hoạch đã được cập nhật"
  },
  {
    id: "UC005",
    name: "Xem bảng điều khiển chạy bộ",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng xem tổng quan thống kê về hoạt động chạy bộ của mình",
    flow: [
      "Người dùng truy cập bảng điều khiển chạy bộ",
      "Hệ thống tải dữ liệu thống kê chạy bộ từ cơ sở dữ liệu",
      "Hệ thống hiển thị tổng quãng đường đã chạy",
      "Hệ thống hiển thị tổng số phiên chạy",
      "Hệ thống hiển thị tổng thời gian chạy",
      "Hệ thống hiển thị tổng calo đã đốt cháy",
      "Hệ thống hiển thị tốc độ trung bình",
      "Nếu người dùng muốn xem lịch sử, hệ thống chuyển đến màn hình lịch sử chạy bộ",
      "Nếu người dùng muốn xem báo cáo, hệ thống chuyển đến màn hình báo cáo vận động"
    ],
    exception: "Không có",
    postcondition: "Người dùng đã xem được thống kê tổng quan về hoạt động chạy bộ"
  },
  {
    id: "UC006",
    name: "Thực hiện bài thiền",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng thực hiện các bài thiền định và theo dõi tiến độ",
    flow: [
      "Người dùng truy cập màn hình thiền định",
      "Hệ thống tải danh sách các bài thiền từ cơ sở dữ liệu",
      "Hệ thống hiển thị danh sách bài thiền với thông tin cơ bản",
      "Người dùng tìm kiếm hoặc chọn một bài thiền",
      "Hệ thống hiển thị chi tiết bài thiền (mô tả, thời lượng, cấp độ, đánh giá)",
      "Người dùng nhấn nút 'Bắt đầu thiền'",
      "Hệ thống tạo phiên thiền mới",
      "Hệ thống bắt đầu phát âm thanh hướng dẫn",
      "Hệ thống hiển thị bộ đếm thời gian",
      "Hệ thống ghi nhận hoạt động thiền",
      "Hệ thống cập nhật tiến độ các thử thách thiền",
      "Hệ thống tính toán và cộng điểm kinh nghiệm",
      "Hệ thống cập nhật tiến độ các kế hoạch liên quan",
      "Hệ thống hiển thị thông báo hoàn thành"
    ],
    exception: "A1: Người dùng chưa đăng nhập → Yêu cầu người dùng đăng nhập trước khi bắt đầu thiền",
    postcondition: "Phiên thiền đã được ghi nhận, điểm kinh nghiệm đã được cộng, tiến độ thử thách và kế hoạch đã được cập nhật"
  },
  {
    id: "UC007",
    name: "Quản lý bài tập",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng xem, tìm kiếm và bắt đầu các bài tập luyện",
    flow: [
      "Người dùng truy cập màn hình luyện tập",
      "Hệ thống tải danh sách bài tập từ cơ sở dữ liệu",
      "Hệ thống hiển thị danh sách bài tập với thông tin cơ bản",
      "Người dùng tìm kiếm hoặc lọc bài tập theo tiêu chí",
      "Người dùng chọn một bài tập",
      "Hệ thống hiển thị chi tiết bài tập (mô tả, video hướng dẫn, số set/rep)",
      "Nếu người dùng nhấn 'Bắt đầu bài tập', hệ thống bắt đầu hướng dẫn thực hiện và ghi nhận hoạt động",
      "Nếu người dùng nhấn 'Thêm vào yêu thích', hệ thống thêm bài tập vào danh sách yêu thích"
    ],
    exception: "Không có",
    postcondition: "Người dùng đã xem được bài tập hoặc đã thêm vào yêu thích"
  },
  {
    id: "UC008",
    name: "Theo dõi dinh dưỡng",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng xem và quản lý thông tin dinh dưỡng của mình",
    flow: [
      "Người dùng truy cập màn hình dinh dưỡng",
      "Hệ thống tải dữ liệu dinh dưỡng từ cơ sở dữ liệu",
      "Hệ thống hiển thị bảng tổng hợp dinh dưỡng (calo, protein, carbs, fat)",
      "Hệ thống hiển thị danh sách thực phẩm",
      "Nếu người dùng muốn thêm thực phẩm, hệ thống hiển thị form nhập thông tin thực phẩm",
      "Người dùng nhập thông tin thực phẩm",
      "Hệ thống tính toán giá trị dinh dưỡng",
      "Hệ thống cập nhật tổng dinh dưỡng",
      "Nếu người dùng muốn tìm kiếm thực phẩm, hệ thống hiển thị kết quả tìm kiếm"
    ],
    exception: "Không có",
    postcondition: "Thông tin dinh dưỡng đã được cập nhật"
  },
  {
    id: "UC009",
    name: "Quản lý thử thách",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng xem, tham gia và theo dõi tiến độ các thử thách",
    flow: [
      "Người dùng truy cập màn hình thử thách",
      "Hệ thống tải danh sách thử thách từ cơ sở dữ liệu",
      "Hệ thống hiển thị danh sách thử thách với thông tin cơ bản",
      "Người dùng chọn một thử thách",
      "Hệ thống hiển thị chi tiết thử thách (mục tiêu, thời gian, phần thưởng)",
      "Nếu người dùng chưa tham gia và nhấn 'Tham gia', hệ thống ghi nhận người dùng tham gia và bắt đầu theo dõi tiến độ",
      "Nếu người dùng đã tham gia, hệ thống hiển thị tiến độ hiện tại và các nhiệm vụ cần hoàn thành",
      "Hệ thống tự động cập nhật tiến độ dựa trên hoạt động của người dùng",
      "Nếu người dùng hoàn thành mục tiêu, hệ thống cập nhật trạng thái hoàn thành, tính toán và trao phần thưởng, hiển thị thông báo hoàn thành"
    ],
    exception: "Không có",
    postcondition: "Người dùng đã tham gia thử thách hoặc đã hoàn thành thử thách và nhận phần thưởng"
  },
  {
    id: "UC010",
    name: "Theo dõi bảng xếp hạng",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng xem bảng xếp hạng người dùng theo các tiêu chí khác nhau",
    flow: [
      "Người dùng truy cập màn hình xếp hạng",
      "Hệ thống tải dữ liệu bảng xếp hạng từ cơ sở dữ liệu",
      "Hệ thống hiển thị top 3 người dùng hàng đầu",
      "Hệ thống hiển thị bảng xếp hạng chi tiết",
      "Nếu người dùng muốn tìm kiếm người dùng, hệ thống hiển thị kết quả tìm kiếm",
      "Nếu người dùng muốn lọc theo tiêu chí, hệ thống cập nhật bảng xếp hạng theo tiêu chí",
      "Nếu người dùng muốn lọc theo thời gian, hệ thống cập nhật dữ liệu theo khoảng thời gian"
    ],
    exception: "Không có",
    postcondition: "Người dùng đã xem được bảng xếp hạng theo tiêu chí mong muốn"
  },
  {
    id: "UC011",
    name: "Xem báo cáo cá nhân",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng xem các báo cáo và thống kê về hoạt động luyện tập của mình",
    flow: [
      "Người dùng truy cập màn hình báo cáo",
      "Hệ thống tải dữ liệu thống kê từ cơ sở dữ liệu",
      "Hệ thống hiển thị các chỉ số tổng quan (người dùng, hoạt động, calo, thiền)",
      "Hệ thống hiển thị biểu đồ xu hướng luyện tập 12 tháng",
      "Hệ thống hiển thị biểu đồ phút tập mỗi tuần",
      "Hệ thống hiển thị biểu đồ calo tiêu thụ 30 ngày",
      "Nếu người dùng muốn lọc theo thời gian, hệ thống cập nhật dữ liệu theo khoảng thời gian (tuần, tháng, năm)",
      "Nếu người dùng muốn xem chi tiết, hệ thống hiển thị báo cáo chi tiết"
    ],
    exception: "Không có",
    postcondition: "Người dùng đã xem được báo cáo và thống kê theo nhu cầu"
  },
  {
    id: "UC012",
    name: "Quản lý hồ sơ",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng xem và chỉnh sửa thông tin hồ sơ cá nhân",
    flow: [
      "Người dùng truy cập màn hình hồ sơ",
      "Hệ thống tải thông tin người dùng từ cơ sở dữ liệu",
      "Hệ thống hiển thị thông tin cá nhân (tên, email, số điện thoại)",
      "Hệ thống hiển thị ảnh đại diện",
      "Hệ thống hiển thị các chỉ số sức khỏe",
      "Nếu người dùng muốn chỉnh sửa thông tin, hệ thống chuyển đến màn hình chỉnh sửa hồ sơ",
      "Người dùng cập nhật thông tin",
      "Hệ thống lưu thông tin đã chỉnh sửa",
      "Nếu người dùng muốn xem thành tích, hệ thống chuyển đến màn hình thành tích",
      "Nếu người dùng muốn cài đặt, hệ thống chuyển đến màn hình cài đặt"
    ],
    exception: "Không có",
    postcondition: "Thông tin hồ sơ đã được cập nhật (nếu có chỉnh sửa)"
  },
  {
    id: "UC013",
    name: "Hoàn thành khảo sát cá nhân",
    actor: "Người dùng",
    precondition: "Người dùng đã đăng nhập",
    description: "Cho phép người dùng hoàn thành khảo sát để hệ thống cá nhân hóa trải nghiệm",
    flow: [
      "Hệ thống hiển thị lời nhắc khảo sát cho người dùng",
      "Người dùng bắt đầu khảo sát",
      "Hệ thống hiển thị câu hỏi hiện tại",
      "Người dùng trả lời câu hỏi",
      "Hệ thống lưu câu trả lời",
      "Nếu còn câu hỏi tiếp theo, hệ thống chuyển sang câu hỏi tiếp theo và quay lại bước 3",
      "Nếu đã hoàn thành tất cả câu hỏi, hệ thống lưu kết quả khảo sát vào cơ sở dữ liệu",
      "Hệ thống hiển thị thông báo hoàn thành khảo sát"
    ],
    exception: "Không có",
    postcondition: "Kết quả khảo sát đã được lưu và hệ thống có thể sử dụng để cá nhân hóa trải nghiệm"
  },
  {
    id: "UC014",
    name: "Chat với trợ lý AI",
    actor: "Người dùng",
    precondition: "Người dùng đang sử dụng ứng dụng (có thể đăng nhập ẩn danh)",
    description: "Cho phép người dùng trò chuyện với trợ lý AI để nhận tư vấn và gợi ý về luyện tập",
    flow: [
      "Người dùng truy cập trợ lý AI",
      "Hệ thống kiểm tra trạng thái đăng nhập",
      "Nếu người dùng chưa đăng nhập, hệ thống tự động đăng nhập ẩn danh",
      "Hệ thống thiết lập mã định danh người dùng",
      "Hệ thống tải lịch sử trò chuyện từ cơ sở dữ liệu",
      "Nếu không có lịch sử trò chuyện, hệ thống tạo lịch sử mới và thêm tin nhắn chào mừng",
      "Hệ thống hiển thị lịch sử trò chuyện",
      "Người dùng nhập tin nhắn",
      "Hệ thống thêm tin nhắn vào giao diện",
      "Hệ thống lưu tin nhắn vào cơ sở dữ liệu",
      "Hệ thống gửi tin nhắn đến dịch vụ AI",
      "Hệ thống nhận phản hồi từ AI",
      "Hệ thống hiển thị phản hồi trong giao diện",
      "Hệ thống lưu phản hồi vào cơ sở dữ liệu",
      "Quay lại bước 8 nếu người dùng tiếp tục trò chuyện"
    ],
    exception: "A1: Lỗi kết nối dịch vụ AI → Hiển thị thông báo lỗi, yêu cầu thử lại",
    postcondition: "Cuộc trò chuyện đã được lưu và người dùng đã nhận được phản hồi từ AI"
  },
  {
    id: "UC_OverviewMain",
    name: "Tổng quan hệ thống",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin xem tổng quan các chỉ số và thống kê quan trọng của hệ thống",
    flow: [
      "Admin truy cập trang tổng quan",
      "Hệ thống tải các chỉ số tổng quan (số người dùng, hoạt động, user mới, yêu cầu hỗ trợ)",
      "Hệ thống hiển thị các thẻ KPI",
      "Hệ thống hiển thị thẻ nội dung (bài tập, thử thách, thành tích)",
      "Hệ thống vẽ biểu đồ xu hướng luyện tập 12 tháng",
      "Hệ thống vẽ biểu đồ phút tập mỗi tuần",
      "Nếu Admin chọn 'Xem chi tiết', hệ thống chuyển đến trang báo cáo chi tiết"
    ],
    exception: "A1: Không tải được dữ liệu → Hiển thị thông báo lỗi và sử dụng dữ liệu mặc định",
    postcondition: "Dashboard hiển thị số liệu mới nhất; Admin có thể điều hướng nhanh đến các mục khác"
  },
  {
    id: "UC_ReportsMain",
    name: "Báo cáo & Thống kê",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin xem và quản lý các báo cáo thống kê chi tiết của hệ thống",
    flow: [
      "Admin mở trang báo cáo",
      "Hệ thống tải dữ liệu thống kê theo chu kỳ mặc định (tháng)",
      "Hệ thống hiển thị các KPI (người dùng, hoạt động, calo, phiên thiền)",
      "Hệ thống vẽ biểu đồ tăng trưởng người dùng 12 tháng",
      "Hệ thống hiển thị biểu đồ hoạt động theo tuần",
      "Hệ thống hiển thị biểu đồ calo tiêu thụ 30 ngày",
      "Nếu Admin chọn bộ lọc thời gian (Tuần/Tháng/Năm), hệ thống tải lại dữ liệu theo lựa chọn",
      "Nếu Admin muốn xuất báo cáo, hệ thống tạo và tải file CSV/Excel/PDF"
    ],
    exception: "A1: Lỗi API hoặc không tải được dữ liệu → Hiển thị thông báo lỗi, sử dụng dữ liệu từ Firestore làm dự phòng",
    postcondition: "Số liệu và biểu đồ hiển thị đúng; file báo cáo được tải về khi xuất"
  },
  {
    id: "UC_UserMain",
    name: "Quản lý người dùng",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin xem, tìm kiếm, quản lý và thay đổi trạng thái tài khoản người dùng",
    flow: [
      "Admin mở trang quản lý người dùng",
      "Hệ thống tải danh sách người dùng, tổng số và bộ lọc",
      "Hệ thống hiển thị bảng người dùng với thông tin chi tiết",
      "Nếu Admin tìm kiếm/lọc, hệ thống áp dụng từ khóa hoặc bộ lọc và cập nhật danh sách",
      "Nếu Admin nhấn 'Thêm người dùng', hệ thống hiển thị form tạo mới, Admin nhập thông tin và gửi yêu cầu tạo tài khoản, hệ thống cập nhật bảng",
      "Nếu Admin chỉnh sửa người dùng, hệ thống mở form chỉnh sửa, Admin cập nhật thông tin và vai trò, hệ thống lưu thay đổi",
      "Nếu Admin khóa hoặc xóa, hệ thống xác nhận thao tác, thực hiện khóa/xóa tài khoản và cập nhật danh sách"
    ],
    exception: "A1: Không tải được danh sách người dùng → Hiển thị thông báo lỗi hệ thống\nA2: Thao tác thất bại (khóa/xóa/tạo) → Hiển thị thông báo lỗi cụ thể",
    postcondition: "Danh sách người dùng phản ánh thay đổi trạng thái; tài khoản được cập nhật thành công"
  },
  {
    id: "UC_ExerciseMain",
    name: "Quản lý bài tập",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin quản lý danh sách bài tập trong hệ thống (thêm, sửa, xóa, lọc)",
    flow: [
      "Admin mở trang bài tập",
      "Hệ thống tải danh sách bài tập và thống kê tổng từ Firestore",
      "Hệ thống hiển thị thẻ bộ lọc (danh mục, độ khó) và danh sách thẻ bài tập",
      "Nếu Admin tìm kiếm/lọc, hệ thống áp dụng bộ lọc và cập nhật danh sách",
      "Nếu Admin nhấn 'Thêm bài tập', hệ thống hiển thị form tạo mới (tiêu đề, mô tả, hình ảnh, thông số), Admin nhập thông tin, hệ thống lưu vào cơ sở dữ liệu và cập nhật danh sách",
      "Nếu Admin chỉnh sửa bài tập, hệ thống mở form chỉnh sửa, Admin cập nhật thông tin, hệ thống lưu thay đổi",
      "Nếu Admin xóa bài tập, hệ thống xác nhận xóa, gỡ bài tập khỏi danh sách"
    ],
    exception: "A1: Không tải được dữ liệu từ Firestore → Hiển thị thông báo lỗi\nA2: Dữ liệu không hợp lệ hoặc lưu thất bại → Hiển thị thông báo lỗi cụ thể",
    postcondition: "Bộ sưu tập bài tập được cập nhật đúng; UI phản ánh ngay các thay đổi"
  },
  {
    id: "UC_RunMain",
    name: "Hoạt động chạy bộ",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin xem và quản lý thống kê về hoạt động chạy bộ của người dùng",
    flow: [
      "Admin mở trang hoạt động chạy bộ",
      "Hệ thống tải thống kê tổng (quãng đường, thời gian, calo, tốc độ, số người tham gia)",
      "Hệ thống hiển thị các thẻ KPI",
      "Hệ thống hiển thị bảng tổng hợp theo người dùng",
      "Nếu Admin tìm kiếm theo người dùng, hệ thống nhập từ khóa và lọc bảng theo người dùng",
      "Nếu Admin lọc theo thời gian, hệ thống chọn khoảng thời gian và cập nhật dữ liệu thống kê",
      "Nếu Admin xem chi tiết người dùng, hệ thống mở bảng thống kê chi tiết cho người dùng đó"
    ],
    exception: "A1: Không tải được dữ liệu → Hiển thị thông báo lỗi",
    postcondition: "Danh sách hiển thị đúng bộ lọc; thống kê được cập nhật theo yêu cầu"
  },
  {
    id: "UC_NutriMain",
    name: "Quản lý dinh dưỡng",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin quản lý danh mục thực phẩm và xem thống kê dinh dưỡng tổng hợp",
    flow: [
      "Admin mở trang dinh dưỡng",
      "Hệ thống tải danh sách thực phẩm và thống kê tổng dinh dưỡng",
      "Hệ thống hiển thị các thẻ tổng (calo, protein, carbs, fat)",
      "Hệ thống hiển thị danh sách thực phẩm và biểu đồ phân bố",
      "Nếu Admin thêm thực phẩm, hệ thống mở form thêm mới (tên, ảnh, nhóm, chỉ số dinh dưỡng), Admin nhập thông tin, hệ thống lưu vào cơ sở dữ liệu và cập nhật danh sách",
      "Nếu Admin chỉnh sửa, hệ thống mở form chỉnh sửa, Admin cập nhật thông tin và dinh dưỡng, hệ thống lưu thay đổi",
      "Nếu Admin xóa thực phẩm, hệ thống xác nhận xóa và gỡ khỏi danh sách"
    ],
    exception: "A1: Lỗi API hoặc không tải được dữ liệu → Hiển thị thông báo lỗi, sử dụng mock data làm dự phòng\nA2: Dữ liệu không hợp lệ hoặc lưu thất bại → Hiển thị thông báo lỗi cụ thể",
    postcondition: "Danh mục thực phẩm được cập nhật; thống kê tổng thay đổi theo dữ liệu mới"
  },
  {
    id: "UC_MediaMain",
    name: "Thư viện Media",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin quản lý thư viện media (hình ảnh, video, âm thanh) của hệ thống",
    flow: [
      "Admin mở trang thư viện media",
      "Hệ thống tải danh sách media hiện có",
      "Hệ thống hiển thị bộ lọc loại media",
      "Nếu Admin tìm kiếm/lọc, hệ thống áp dụng bộ lọc hoặc từ khóa và cập nhật danh sách",
      "Nếu Admin thêm media mới, hệ thống mở form tải lên (tiêu đề, mô tả, loại, file), Admin chọn file và nhập thông tin, hệ thống tải file lên và lưu metadata, cập nhật danh sách",
      "Nếu Admin chỉnh sửa media, hệ thống mở form chỉnh sửa thông tin, Admin cập nhật và hệ thống lưu",
      "Nếu Admin xóa media, hệ thống xác nhận xóa và gỡ media khỏi thư viện"
    ],
    exception: "A1: Lỗi API hoặc không tải được danh sách → Hiển thị thông báo lỗi, sử dụng mock data\nA2: Lỗi tải file lên → Hiển thị thông báo lỗi cụ thể",
    postcondition: "Media được lưu/xóa qua API; danh sách hiển thị đúng"
  },
  {
    id: "UC_ChallengeMain",
    name: "Quản lý thử thách",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin tạo, chỉnh sửa, xóa và theo dõi tiến độ các thử thách trong hệ thống",
    flow: [
      "Admin mở trang thử thách",
      "Hệ thống tải danh sách thử thách và tiến độ từ cơ sở dữ liệu",
      "Hệ thống hiển thị thẻ tổng quan tiến độ",
      "Nếu Admin lọc/tìm kiếm, hệ thống áp dụng bộ lọc danh mục và cập nhật danh sách",
      "Nếu Admin thêm thử thách, hệ thống mở form tạo thử thách (tiêu đề, mô tả, loại, mục tiêu, thưởng), Admin nhập thông tin, hệ thống lưu thử thách mới và cập nhật danh sách",
      "Nếu Admin chỉnh sửa, hệ thống mở form chỉnh sửa, Admin cập nhật thông tin hoặc nhiệm vụ, hệ thống lưu thay đổi",
      "Nếu Admin xóa thử thách, hệ thống xác nhận xóa và gỡ khỏi danh sách"
    ],
    exception: "A1: Dữ liệu không hợp lệ hoặc lưu thất bại → Hiển thị thông báo lỗi",
    postcondition: "Thử thách hiển thị theo phiên bản mới; danh sách được cập nhật thành công"
  },
  {
    id: "UC_AchievementMain",
    name: "Quản lý thành tích",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin quản lý các thành tích và huy hiệu trong hệ thống",
    flow: [
      "Admin mở trang thành tích",
      "Hệ thống tải danh sách huy hiệu và trạng thái từ cơ sở dữ liệu",
      "Hệ thống hiển thị thống kê số thành tích hoạt động",
      "Nếu Admin lọc theo cấp độ, hệ thống áp dụng bộ lọc cấp độ và cập nhật danh sách",
      "Nếu Admin thêm huy hiệu, hệ thống mở form tạo thành tích (tiêu chí, điểm thưởng, biểu tượng), Admin nhập thông tin, hệ thống lưu vào cơ sở dữ liệu và cập nhật danh sách",
      "Nếu Admin chỉnh sửa thành tích, hệ thống mở form chỉnh sửa, Admin cập nhật mục tiêu và trạng thái, hệ thống lưu thay đổi",
      "Nếu Admin xóa thành tích, hệ thống xác nhận xóa và gỡ khỏi hệ thống"
    ],
    exception: "A1: Lỗi API hoặc không tải được dữ liệu → Hiển thị thông báo lỗi, đọc từ Firestore làm dự phòng\nA2: Dữ liệu không hợp lệ → Hiển thị thông báo lỗi cụ thể",
    postcondition: "Thành tích được cập nhật; người dùng có thể nhận theo điều kiện đã thiết lập"
  },
  {
    id: "UC_RankingMain",
    name: "Quản lý bảng xếp hạng",
    actor: "Admin",
    precondition: "Admin đã đăng nhập vào hệ thống quản trị",
    description: "Cho phép Admin xem và quản lý bảng xếp hạng người dùng theo các tiêu chí khác nhau",
    flow: [
      "Admin mở trang bảng xếp hạng",
      "Hệ thống tải dữ liệu xếp hạng người dùng từ Firestore",
      "Hệ thống hiển thị top 3 người dùng hàng đầu",
      "Hệ thống hiển thị bảng chi tiết",
      "Nếu Admin tìm kiếm người dùng, hệ thống nhập tên người dùng và lọc bảng xếp hạng",
      "Nếu Admin chọn tiêu chí xếp hạng, hệ thống chọn tiêu chí (điểm tích lũy, thử thách, thành tích...) và cập nhật bảng theo tiêu chí",
      "Nếu Admin chọn khoảng thời gian, hệ thống chọn thời gian (tuần/tháng/toàn thời gian) và cập nhật dữ liệu theo thời gian"
    ],
    exception: "A1: Không tải được dữ liệu từ Firestore → Hiển thị thông báo lỗi",
    postcondition: "Danh sách xếp hạng được hiển thị theo bộ lọc hiện tại; dữ liệu được cập nhật đúng"
  }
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
// augmentWithDetectedFeatures(); // Đã thay thế bằng dữ liệu use case phần người dùng
// enrichCustomSpecs(); // Đã thay thế bằng dữ liệu use case phần người dùng
renderList();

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


