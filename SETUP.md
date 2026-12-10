# SpendWise: Hướng dẫn cài đặt và chạy dự án

Ghi chú nhanh để cài đặt database, cấu hình môi trường, tạo tài khoản admin và chạy dự án trên máy local.

## 1. Yêu cầu

- Node.js và npm (kiểm tra: `node -v`, `npm -v`)
- MySQL Server 8.x (khuyên dùng thêm MySQL Workbench)
- Git

## 2. Cài đặt database

Toàn bộ schema (bảng `users`, `categories`, `transactions`, `budgets`) và 14 danh mục mẫu nằm trong `database/SpendWise_MySQL_Setup.txt`. Script tự tạo database tên `spendwise`, nên không cần tạo trước.

**Cách 1: MySQL Workbench.** Mở file `database/SpendWise_MySQL_Setup.txt` (File → Open SQL Script), rồi bấm Execute (biểu tượng tia sét).

**Cách 2: dòng lệnh** (chạy ở thư mục gốc dự án):

```bash
mysql -u root -p < database/SpendWise_MySQL_Setup.txt
```

Kiểm tra lại:

```sql
USE spendwise;
SHOW TABLES;                                -- 4 bảng
SELECT COUNT(*) FROM categories;            -- 14
```

### Migration cho database cũ

Nếu database được tạo **trước** khi có tính năng quản lý danh mục (bảng `categories` chưa có cột `is_active`), chạy thêm **một lần**:

```bash
mysql -u root -p < database/SpendWise_Migration_002_Category_Status.sql
```

Nếu báo lỗi `Duplicate column name` thì database đã có cột này rồi, có thể bỏ qua. Database tạo mới từ file setup hiện tại không cần chạy migration.

## 3. Cấu hình môi trường (.env)

### server/.env

Copy từ `server/.env.example` rồi sửa:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=mat_khau_mysql_cua_ban
DB_NAME=spendwise

JWT_SECRET=mot_chuoi_ngau_nhien_dai
```

- `DB_NAME` phải là `spendwise` (tên mà script setup tạo ra).
- `JWT_SECRET` nên là chuỗi ngẫu nhiên dài. Có thể tạo bằng:

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

### client/.env

Copy từ `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

URL phải có `/api` ở cuối. Nếu đổi `PORT` của server thì sửa cổng ở đây cho khớp.

> Không commit file `.env` lên Git (đã có trong `.gitignore`).

## 4. Cài đặt thư viện

```bash
cd server
npm install

cd ../client
npm install
```

## 5. Tài khoản admin

Đăng ký trên web luôn tạo tài khoản `user`. Tài khoản admin chỉ tạo được bằng script trong thư mục `server/`:

```bash
cd server
npm run create-admin -- <username> <email>
```

Ví dụ:

```bash
npm run create-admin -- admin admin@example.com
```

- Script sẽ hỏi mật khẩu 2 lần (gõ ẩn). Mật khẩu cần ít nhất 8 ký tự.
- Nếu email đã có tài khoản, tài khoản đó được nâng lên admin và kích hoạt lại, mật khẩu giữ nguyên.
- Trên Windows, nếu ô nhập mật khẩu bị lỗi bộ gõ, có thể truyền mật khẩu qua pipe (dòng 1 là mật khẩu, dòng 2 là xác nhận):

  ```bash
  printf '%s\n%s\n' 'MatKhau123' 'MatKhau123' | npm run create-admin -- admin admin@example.com
  ```

  Lưu ý: cách này để lại mật khẩu trong lịch sử lệnh của terminal.

Tài khoản admin hiện dùng khi phát triển trên máy local:

| Username | Email | Mật khẩu |
|---|---|---|
| `admin` | `admin@example.com` | hỏi trưởng nhóm (không ghi vào repo) |

Mỗi thành viên có database riêng nên cần tự chạy lệnh trên để tạo admin trên máy mình.

### Phân quyền

- **user:** Dashboard, Transactions, Budgets, Reports, Profile.
- **admin:** chỉ thấy khu vực quản trị: Admin Dashboard, Users (khóa/mở, đổi vai trò), Categories (thêm, sửa, ẩn, xóa), Profile. Admin không vào được các trang tài chính cá nhân.
- Admin không thể tự khóa hay tự hạ quyền chính mình, và hệ thống luôn giữ lại ít nhất 1 admin đang hoạt động.

## 6. Chạy dự án

Mở **2 terminal** chạy song song:

```bash
# Terminal 1: backend (http://localhost:5000)
cd server
npm run dev        # tự khởi động lại khi sửa code (nodemon)
# hoặc: npm start

# Terminal 2: frontend (thường là http://localhost:5173)
cd client
npm run dev
```

Kiểm tra backend và kết nối database: mở http://localhost:5000/api/health. Nếu thành công, kết quả trả về có phiên bản MySQL.

## 7. Các lệnh khác

| Thư mục | Lệnh | Tác dụng |
|---|---|---|
| `client/` | `npm run lint` | Kiểm tra code bằng oxlint |
| `client/` | `npm run build` | Build bản production vào `client/dist` |
| `client/` | `npm run preview` | Chạy thử bản build |
| `server/` | `npm run create-admin -- <username> <email>` | Tạo hoặc nâng quyền admin |

Dự án chưa có bộ test tự động.

## 8. Lỗi thường gặp

| Lỗi | Cách xử lý |
|---|---|
| `/api/health` báo lỗi, hoặc `ER_ACCESS_DENIED_ERROR` | Kiểm tra `DB_USER` / `DB_PASSWORD` trong `server/.env`, và MySQL đã được bật chưa. |
| `ER_BAD_DB_ERROR: Unknown database` | Chưa chạy script setup, hoặc `DB_NAME` khác `spendwise`. |
| `Unknown column 'is_active'` / trang Categories báo lỗi | Database cũ: chạy migration ở mục 2. |
| Frontend báo "Network Error" | Backend chưa chạy, hoặc `VITE_API_URL` sai cổng. Sửa `.env` của client xong phải chạy lại `npm run dev`. |
| `EADDRINUSE: port 5000` | Có tiến trình khác đang dùng cổng 5000. Tắt nó đi, hoặc đổi `PORT` (và `VITE_API_URL` cho khớp). |
| Đăng nhập bị đá về trang Login | Token hết hạn, hoặc tài khoản đã bị admin khóa. Đăng nhập lại. |
| Admin vào `/dashboard` bị chuyển về `/admin` | Đúng thiết kế: admin chỉ dùng khu vực quản trị. |
