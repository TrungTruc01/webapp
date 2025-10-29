# Tính năng Chạy bộ với Bản đồ GPS

## Tổng quan
Ứng dụng đã được tích hợp tính năng chạy bộ với bản đồ GPS miễn phí sử dụng Leaflet và OpenStreetMap. Tính năng này cho phép:

- **Hiển thị bản đồ trực tiếp** với vị trí người dùng
- **Theo dõi vị trí GPS** trong thời gian thực với khả năng kết nối thủ công
- **Vẽ đường chạy** và hiển thị lộ trình chi tiết
- **Tính khoảng cách** chính xác với công thức Haversine
- **Lưu dữ liệu** vào Firebase với xử lý lỗi toàn diện
- **Tính toán pace và calories** tự động dựa trên dữ liệu GPS thực tế
- **Thông báo lỗi chi tiết** với hướng dẫn khắc phục cụ thể

## Các thành phần chính

### 1. MapView Component (`src/components/mobile/MapView.tsx`)
- Hiển thị bản đồ Leaflet với OpenStreetMap
- Theo dõi vị trí GPS với độ chính xác cao
- Vẽ đường chạy với Polyline
- Hiển thị marker cho điểm bắt đầu, hiện tại và kết thúc
- Overlay thông tin GPS và khoảng cách

### 2. RunningService (`src/services/runningService.ts`)
- Quản lý dữ liệu chạy bộ trong Firebase
- Các phương thức:
  - `startSession()`: Bắt đầu phiên chạy mới
  - `updateSession()`: Cập nhật vị trí và khoảng cách
  - `completeSession()`: Hoàn thành phiên chạy
  - `getUserSessions()`: Lấy lịch sử chạy bộ
  - `getUserStats()`: Tính toán thống kê

### 3. RunActivity Component (Cập nhật)
- Tích hợp MapView vào giao diện chạy bộ
- Xử lý vòng đời phiên chạy bộ
- Hiển thị thống kê thời gian thực
- Lưu dữ liệu vào Firebase khi hoàn thành

## Cách sử dụng

### Bắt đầu chạy bộ:
1. Mở ứng dụng chạy bộ
2. Đợi GPS kết nối (hiển thị trạng thái ở góc dưới)
3. Nhấn nút "BẮT ĐẦU" khi đã có vị trí
4. Ứng dụng sẽ tự động:
   - Theo dõi vị trí mỗi 5 giây
   - Tính toán khoảng cách
   - Cập nhật pace dựa trên tốc độ
   - Ước tính calories

### Trong khi chạy:
- Bản đồ hiển thị vị trí hiện tại và đường chạy
- Thống kê thời gian thực ở phía trên
- Pace được tính dựa trên tốc độ di chuyển
- Khoảng cách được cập nhật liên tục

### Kết thúc chạy:
1. Nhấn nút "TẠM DỪNG" để dừng
2. Nhấn nút "KẾT THÚC" để hoàn thành
3. Xem tóm tắt buổi chạy với:
   - Thời gian tổng cộng
   - Khoảng cách chạy được
   - Pace trung bình
   - Calories đốt cháy
   - Bản đồ tuyến đường

## Tính năng kỹ thuật

### Geolocation API
- Sử dụng `navigator.geolocation.watchPosition()` để theo dõi liên tục
- Sử dụng `navigator.geolocation.getCurrentPosition()` để kết nối thủ công
- Độ chính xác cao với `enableHighAccuracy: true`
- Timeout 15 giây cho lần kết nối đầu tiên, 10 giây cho kết nối thủ công
- Xử lý lỗi chi tiết với các mã lỗi cụ thể (PERMISSION_DENIED, POSITION_UNAVAILABLE, TIMEOUT)
- Hiển thị trạng thái kết nối rõ ràng với animation và màu sắc trực quan

### Tính toán khoảng cách
- Sử dụng công thức Haversine để tính khoảng cách giữa các điểm
- Đơn vị: Kilometers
- Độ chính xác cao với tọa độ GPS thực tế

### Lưu trữ dữ liệu
- Tự động lưu vào Firebase Firestore
- Collection: `running_sessions`
- Bao gồm: vị trí, khoảng cách, thời gian, route, calories

### Giao diện người dùng
- Responsive design cho mobile và desktop
- Animation mượt mà với CSS keyframes
- Thông báo trạng thái với Snackbar
- Dark theme phù hợp với ứng dụng

## Cấu trúc dữ liệu Firebase

```typescript
interface RunningSession {
  id?: string
  userId: string
  startTime: Timestamp
  endTime?: Timestamp
  duration?: number // seconds
  distance: number // km
  pace?: number // min/km
  route: LatLngTuple[]
  startLocation: LatLngTuple
  endLocation?: LatLngTuple
  calories?: number
  isCompleted: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

## Lưu ý quan trọng

1. **GPS Permission**: Ứng dụng yêu cầu quyền truy cập vị trí
2. **Kết nối Internet**: Cần internet để tải bản đồ và lưu dữ liệu
3. **Pin và Performance**: Theo dõi GPS liên tục tiêu tốn pin
4. **Độ chính xác**: Độ chính xác GPS phụ thuộc vào thiết bị và môi trường

## Khắc phục sự cố

### Không thể kết nối GPS:
1. **Cấp quyền truy cập vị trí**:
   - Trong trình duyệt: Nhấn vào biểu tượng ổ khóa (🔒) → Vị trí → Cho phép
   - Trên điện thoại: Cài đặt → Quyền riêng tư → Vị trí → Cho phép khi sử dụng app

2. **Kiểm tra GPS trên thiết bị**:
   - Đảm bảo GPS được bật trong cài đặt thiết bị
   - Thử lại ở khu vực ngoài trời thoáng đãng (ít nhất 10-15 giây)

3. **Sử dụng nút kết nối thủ công**:
   - Nhấn vào nút GPS ở góc trên bên phải bản đồ
   - Ứng dụng sẽ thử kết nối GPS ngay lập tức

4. **Các lỗi thường gặp**:
   - **PERMISSION_DENIED**: Cấp quyền truy cập vị trí
   - **POSITION_UNAVAILABLE**: Thử ở ngoài trời hoặc kiểm tra GPS thiết bị
   - **TIMEOUT**: Đợi thêm thời gian hoặc thử lại

### Bản đồ không hiển thị:
- Kiểm tra kết nối internet
- Đảm bảo không chặn domain openstreetmap.org
- Thử refresh trang hoặc khởi động lại ứng dụng

### Dữ liệu không lưu được:
- Kiểm tra kết nối Firebase
- Đảm bảo người dùng đã đăng nhập
- Kiểm tra console để xem lỗi chi tiết

### Thông báo lỗi chi tiết:
Ứng dụng giờ hiển thị thông báo lỗi chi tiết với hướng dẫn khắc phục cụ thể cho từng loại lỗi GPS.

## Tối ưu hóa giao diện

### Layout bản đồ được tối ưu hóa:
- **Bản đồ chiếm toàn bộ không gian** với ít overlay hơn
- **Controls nhỏ gọn**: Chỉ hiển thị indicator cơ bản thay vì thanh trạng thái lớn
- **Thông tin cần thiết**: Chỉ hiển thị khoảng cách và trạng thái GPS cơ bản
- **Trải nghiệm tốt hơn**: Ít bị che khuất bởi các elements giao diện

### Các tối ưu hóa đã thực hiện:
- ✅ Loại bỏ overlay tọa độ lớn trong bản đồ
- ✅ Thay thế thanh trạng thái GPS lớn bằng indicator nhỏ gọn
- ✅ Gộp 2 nút control thành 1 nút đa chức năng
- ✅ Tăng chiều cao bản đồ để hiển thị tốt hơn
- ✅ Sử dụng background trong suốt để không che bản đồ

## Phát triển tiếp theo

- Thêm tính năng chia sẻ lộ trình chạy bộ
- Tích hợp với các thiết bị đeo thông minh
- Thêm chế độ chạy khác nhau (chạy nhanh, chạy bền)
- Dự báo thời tiết cho buổi chạy
- So sánh thành tích với bạn bè
- Thêm controls nâng cao (zoom, layers, fullscreen)
