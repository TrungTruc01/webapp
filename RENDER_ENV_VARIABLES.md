# Environment Variables cho Render Deployment

## 📋 Danh sách Environment Variables cần set trên Render Dashboard

Copy các biến sau và paste vào **Environment Variables** trong Render Dashboard:

---

## 🔧 **Database Variables**

```
DB_HOST=your-database-host
DB_PORT=3306
DB_USER=your-database-user
DB_PASSWORD=your-database-password
DB_NAME=tzone_app
```

**Hoặc sử dụng DATABASE_URL (nếu có):**
```
DATABASE_URL=mysql://user:password@host:port/database
```

---

## 🔥 **Supabase Variables**

```
SUPABASE_URL=https://tfeeshbcosiriqskclzh.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmZWVzYmhjb3Npcmlxc2tjbHpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMyOTYzMTgsImV4cCI6MjA3ODg3MjMxOH0.pUaJfA48kCiNgfK8vr_Tlo9jFwQH60QtfcFqoP2ns3Q
```

**Optional (nếu có Service Role Key):**
```
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

---

## ☁️ **Cloudinary Variables (Optional)**

```
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
```

**Hoặc từng biến riêng:**
```
CLOUDINARY_CLOUD_NAME=dkzirn7jd
CLOUDINARY_API_KEY=213866779385455
CLOUDINARY_API_SECRET=LDKstzFmC-S7C-wnPaEt7b8ApFo
```

---

## 🤖 **AI/Gemini Variables (Optional)**

```
GEMINI_API_KEY=your-gemini-api-key
AI_MODEL=gemini-2.5-flash
```

---

## 👤 **Admin Seed Variables (Optional - để tạo admin user mặc định)**

```
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your-secure-password
ADMIN_FULL_NAME=Administrator
ADMIN_USERNAME=admin
```

---

## 🌐 **Server Configuration**

```
PORT=5175
NODE_ENV=production
ALLOWED_ORIGINS=https://your-frontend-domain.com,https://www.your-frontend-domain.com
```

---

## 📝 **Hướng dẫn set trên Render:**

1. Vào **Render Dashboard** → Chọn service của bạn
2. Vào **Environment** tab
3. Click **Add Environment Variable**
4. Thêm từng biến một theo danh sách trên
5. Click **Save Changes**
6. Service sẽ tự động redeploy

---

## ⚠️ **Lưu ý:**

- **KHÔNG** commit các giá trị thực (passwords, API keys) vào Git
- Sử dụng **Render Secrets** nếu có
- `SUPABASE_ANON_KEY` đã được hardcode trong code (có thể dùng trực tiếp)
- `NODE_ENV=production` để bật production mode
- `ALLOWED_ORIGINS` để set CORS cho frontend domain

---

## 🔐 **Security Best Practices:**

1. ✅ Sử dụng strong passwords cho database
2. ✅ Rotate API keys định kỳ
3. ✅ Không expose Service Role Keys
4. ✅ Sử dụng environment variables thay vì hardcode
5. ✅ Enable SSL/TLS cho database connection

---

## 📋 **Quick Copy Template (cho Render Dashboard):**

```
DB_HOST=
DB_PORT=3306
DB_USER=
DB_PASSWORD=
DB_NAME=tzone_app
SUPABASE_URL=https://tfeeshbcosiriqskclzh.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmZWVzYmhjb3Npcmlxc2tjbHpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMyOTYzMTgsImV4cCI6MjA3ODg3MjMxOH0.pUaJfA48kCiNgfK8vr_Tlo9jFwQH60QtfcFqoP2ns3Q
PORT=5175
NODE_ENV=production
```

---

## 🚀 **Sau khi set xong:**

1. Service sẽ tự động redeploy
2. Kiểm tra logs để đảm bảo không có lỗi
3. Test API endpoints
4. Verify database connection

