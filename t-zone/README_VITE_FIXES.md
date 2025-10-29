# Khắc phục lỗi Vite "Outdated Optimize Dep"

## Lỗi thường gặp

```
GET http://localhost:5175/node_modules/.vite/deps/react-dom.js?v=bcfe7a52 net::ERR_ABORTED 504 (Outdated Optimize Dep)
```

## Nguyên nhân

Lỗi này thường xảy ra khi:
1. **Dependency conflicts** giữa các phiên bản packages
2. **Vite cache bị lỗi** hoặc outdated
3. **Phiên bản React quá mới** không tương thích với một số dependencies
4. **Cấu hình Vite chưa tối ưu** cho các dependencies

## Các bước khắc phục

### 1. Cập nhật dependencies xuống phiên bản ổn định

```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-leaflet": "^4.2.1",
    "react-router-dom": "^6.26.1",
    "@mui/material": "^6.1.0",
    "@mui/icons-material": "^6.1.0",
    "framer-motion": "^11.5.4",
    "recharts": "^2.12.7"
  }
}
```

### 2. Tối ưu hóa Vite config

```typescript
export default defineConfig({
  plugins: [react()],
  define: {
    global: 'globalThis',
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-leaflet',
      'leaflet',
      '@mui/material',
      '@mui/icons-material',
      '@emotion/react',
      '@emotion/styled'
    ],
    exclude: ['@dataconnect/generated']
  },
  server: {
    port: 5175,
    host: true,
    hmr: {
      overlay: false
    }
  }
})
```

### 3. Xóa cache và restart server

```bash
# Xóa cache Vite
rm -rf node_modules/.vite

# Restart server với force rebuild
npm run dev:clean
```

### 4. Nếu vẫn lỗi, thử các lệnh sau

```bash
# Clear npm cache
npm cache clean --force

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Hoặc sử dụng yarn
yarn cache clean
yarn install
```

### 5. Kiểm tra phiên bản Node.js

Đảm bảo bạn đang sử dụng Node.js phiên bản 18+ và npm phiên bản mới nhất:

```bash
node --version  # >= 18.0.0
npm --version   # >= 9.0.0
```

### 6. Nếu vẫn gặp vấn đề

1. **Kiểm tra console** để xem lỗi chi tiết
2. **Tắt các extensions trình duyệt** có thể xung đột
3. **Thử trình duyệt khác** (Chrome thường ổn định nhất)
4. **Kiểm tra firewall/antivirus** có chặn localhost không

### 7. Cấu hình cuối cùng đã test thành công

```json
{
  "name": "t-zone",
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host 0.0.0.0 --port 5175",
    "dev:clean": "vite --force --host 0.0.0.0 --port 5175",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@dataconnect/generated": "file:src/dataconnect-generated",
    "@emotion/react": "^11.14.0",
    "@emotion/styled": "^11.14.1",
    "@mui/icons-material": "^6.1.0",
    "@mui/material": "^6.1.0",
    "firebase": "^12.4.0",
    "framer-motion": "^11.5.4",
    "leaflet": "^1.9.4",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-leaflet": "^4.2.1",
    "react-router-dom": "^6.26.1",
    "recharts": "^2.12.7"
  },
  "devDependencies": {
    "@types/leaflet": "^1.9.21",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.21",
    "postcss": "^8.5.6",
    "tailwindcss": "^3.4.17",
    "typescript": "~5.8.3",
    "vite": "^5.4.8"
  }
}
```

## Lưu ý quan trọng

- **Không sử dụng React 19** với các dependencies chưa hỗ trợ
- **Luôn test trên nhiều trình duyệt** trước khi deploy
- **Giữ package-lock.json** để đảm bảo reproducible builds
- **Sử dụng npm ci** thay vì npm install cho production builds

## Khắc phục lỗi React setState trong render

### Lỗi thường gặp:
```
Cannot update a component while rendering a different component
```

### Nguyên nhân:
- Callback functions được tạo mới mỗi lần render
- useEffect dependencies thay đổi liên tục
- setState được gọi trong quá trình render

### Cách khắc phục:

1. **Sử dụng useCallback để memoize callbacks:**
```typescript
const handleLocationUpdate = useCallback((location) => {
  // Logic xử lý location
}, [dependencies])

const watchPosition = useCallback(() => {
  // Logic theo dõi vị trí
}, [onLocationUpdate, onDistanceUpdate])
```

2. **Cập nhật useEffect dependencies:**
```typescript
useEffect(() => {
  if (isRunning) {
    watchPosition()
  } else {
    clearWatch()
  }
  return () => clearWatch()
}, [isRunning, watchPosition, clearWatch]) // Thêm tất cả dependencies cần thiết
```

3. **Sử dụng flushSync cho multiple setState:**
```typescript
const startRunningWithLocation = async (location) => {
  flushSync(() => {
    setIsRunning(true)
    setIsPaused(false)
    setStartTime(new Date())
  })
  // Các async operations khác
}
```

## Khắc phục lỗi Firebase Permissions

### Lỗi thường gặp:
```
FirebaseError: Missing or insufficient permissions
```

### Nguyên nhân:
- Firestore rules chưa được cấu hình cho collection mới
- User chưa được authenticate
- Collection không tồn tại trong rules

### Cách khắc phục:

1. **Thêm rules cho collection mới:**
```javascript
// Running sessions - users can read/write their own running data
match /running_sessions/{sessionId} {
  allow read: if isAuthenticated();
  allow create: if isAuthenticated();
  allow update, delete: if isAuthenticated() &&
                           (request.auth.uid == resource.data.userId || isAdmin());
}
```

2. **Đảm bảo user đã đăng nhập:**
```typescript
const user = auth.currentUser
if (!user) {
  throw new Error('User not authenticated')
}
```

3. **Deploy Firestore rules:**
```bash
firebase deploy --only firestore:rules
```

## Khắc phục lỗi Vite Reload

### Lỗi thường gặp:
```
Failed to reload /src/components/mobile/RunActivity.tsx. This could be due to syntax errors or importing non-existent modules.
```

### Nguyên nhân:
- **Syntax errors** trong file được reload
- **Import errors** - module không tồn tại hoặc import sai
- **Dependency conflicts** giữa các packages
- **Vite cache bị lỗi** hoặc outdated

### Cách khắc phục:

1. **Kiểm tra syntax errors:**
   - Mở Developer Tools (F12) → Console
   - Tìm lỗi TypeScript/JavaScript trong file bị reload
   - Kiểm tra dấu ngoặc, dấu chấm phẩy, imports

2. **Kiểm tra imports:**
   ```typescript
   // Đúng
   import { MapContainer, TileLayer } from 'react-leaflet'
   import { LatLngTuple } from 'leaflet'

   // Sai - không tồn tại
   import { MapContainer } from 'leaflet'
   ```

3. **Restart development server:**
   ```bash
   npm run dev:clean  # Force rebuild
   ```

4. **Clear Vite cache:**
   ```bash
   rm -rf node_modules/.vite
   npm run dev
   ```

5. **Kiểm tra dependencies:**
   ```bash
   npm ls react react-dom react-leaflet leaflet
   ```

## Khi nào cần báo lỗi

Nếu vẫn gặp lỗi sau khi thử tất cả cách trên:
1. Kiểm tra console để xem lỗi gốc
2. Tạo issue trên GitHub với:
   - Lỗi đầy đủ từ console
   - Phiên bản Node.js, npm
   - Trình duyệt và phiên bản
   - Các dependencies đã thử
   - Stack trace đầy đủ của lỗi React/Firebase
