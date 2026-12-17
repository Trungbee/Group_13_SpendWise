# SpendWise: Hướng dẫn cài đặt và chạy dự án

Ghi chú nhanh để cài đặt database, cấu hình môi trường, tạo tài khoản admin và chạy dự án trên máy local. Mã nguồn: <https://github.com/hieultgch200617/Group_13_SpendWise>

Địa chỉ website: https://group-13-spend-wise.vercel.app/

## 1. Yêu cầu

- Node.js và npm (kiểm tra: `node -v`, `npm -v`)
- MySQL Server 8.x (khuyên dùng thêm MySQL Workbench)
- Git

Lấy mã nguồn:

```bash
git clone https://github.com/hieultgch200617/Group_13_SpendWise.git
cd Group_13_SpendWise
```

## 2. Cài đặt database

Database gồm 2 file trong thư mục `database/`, chạy **theo thứ tự**:

1. `SpendWise_01_Schema.sql`: tạo database `spendwise` và toàn bộ bảng (không có dữ liệu).
2. `SpendWise_02_Data.sql`: thêm dữ liệu mẫu (14 danh mục, tài khoản admin mặc định và các gói ngân sách gợi ý).

Script tự tạo database tên `spendwise`, nên không cần tạo trước.

**Cách 1: MySQL Workbench.** Mở lần lượt từng file (File → Open SQL Script), rồi bấm Execute (biểu tượng tia sét). Chạy file 01 trước, file 02 sau.

**Cách 2: dòng lệnh** (chạy ở thư mục gốc dự án):

```bash
mysql -u root -p < database/SpendWise_01_Schema.sql
mysql -u root -p < database/SpendWise_02_Data.sql
```

Kiểm tra lại:

```sql
USE spendwise;
SHOW TABLES;                                -- 11 bảng
SELECT COUNT(*) FROM categories;            -- 14
SELECT email, role FROM users;              -- admin@gmail.com, admin
SELECT COUNT(*) FROM suggested_plans;       -- 5
```

Cả hai file có thể chạy lại nhiều lần mà không tạo dữ liệu trùng.

> Nếu bạn có database cũ (tạo từ phiên bản trước), hãy xóa đi (`DROP DATABASE spendwise;`) rồi chạy lại 2 file trên.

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

- `DB_NAME` phải là `spendwise` (tên mà script database tạo ra).
- `JWT_SECRET` nên là chuỗi ngẫu nhiên dài (dùng để ký JWT và băm mã xác minh email). Có thể tạo bằng:

  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

Các biến không bắt buộc:

| Biến | Ý nghĩa |
|---|---|
| `DB_SSL` | `true` khi dùng database cloud yêu cầu TLS (ví dụ TiDB Cloud). |
| `JWT_EXPIRES_IN` | Thời hạn token (mặc định `1d`). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Gửi email mã xác minh khi đăng ký và mã đặt lại mật khẩu. Nếu `SMTP_HOST` trống, mã được in ra console của server (chỉ dùng khi phát triển). Ở `production` bắt buộc phải có SMTP. |
| `GEMINI_API_KEY` | Khóa Gemini cho tính năng nhập giao dịch từ ảnh SMS và trợ lý chat. Thiếu khóa thì hai tính năng này báo chưa cấu hình. |
| `GEMINI_MODEL` | Model Gemini có hỗ trợ ảnh và function calling. Nên kiểm tra tên model theo danh sách hiện hành của Google. |
| `SMS_SCAN_DAILY_LIMIT` | Số ảnh tối đa mỗi người được quét mỗi ngày (mặc định `10`). |
| `CHAT_DAILY_LIMIT` | Số tin nhắn tối đa mỗi người được gửi cho trợ lý chat mỗi ngày (mặc định `30`). |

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

Đăng ký trên web luôn tạo tài khoản `user`. File `SpendWise_02_Data.sql` đã tạo sẵn một tài khoản admin để dùng khi phát triển (xem bảng bên dưới). Muốn tạo thêm admin, hoặc nâng quyền một tài khoản có sẵn, dùng script trong thư mục `server/`:

```bash
cd server
npm run create-admin -- <username> <email>
```

Ví dụ:

```bash
npm run create-admin -- admin2 admin2@example.com
```

- Script sẽ hỏi mật khẩu 2 lần (gõ ẩn). Mật khẩu cần ít nhất 8 ký tự.
- Nếu email đã có tài khoản, tài khoản đó được nâng lên admin và kích hoạt lại, mật khẩu giữ nguyên.
- Trên Windows, nếu ô nhập mật khẩu bị lỗi bộ gõ, có thể truyền mật khẩu qua pipe (dòng 1 là mật khẩu, dòng 2 là xác nhận):

  ```bash
  printf '%s\n%s\n' 'MatKhau123' 'MatKhau123' | npm run create-admin -- admin2 admin2@example.com
  ```

  Lưu ý: cách này để lại mật khẩu trong lịch sử lệnh của terminal.

Tài khoản admin mặc định dùng khi phát triển trên máy local:

| Username | Email | Mật khẩu |
|---|---|---|
| `admin` | `admin@gmail.com` | `Admin12345` |

Tài khoản này được tạo khi chạy `SpendWise_02_Data.sql` (chỉ tạo nếu chưa có, chạy lại không bị trùng). Đăng nhập bằng **email**, không phải username.

> Mật khẩu này nằm công khai trong repo, chỉ dùng trên máy local. Trước khi dùng database ở bất kỳ nơi nào thật (deploy, demo công khai), hãy đổi mật khẩu ở trang Profile hoặc xóa tài khoản này.

### Phân quyền

- **user:** Dashboard, Transactions, Budgets, Suggested Budgets, Reports, Profile và trợ lý chat (nút ở góc phải dưới).
- **admin:** chỉ thấy khu vực quản trị: Admin Dashboard, Users (khóa/mở, đổi vai trò), Categories (thêm, sửa, ẩn, xóa), Suggested Budgets (quản lý gói gợi ý), Profile. Admin không vào được các trang tài chính cá nhân.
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
| `ER_BAD_DB_ERROR: Unknown database` | Chưa chạy `SpendWise_01_Schema.sql`, hoặc `DB_NAME` khác `spendwise`. |
| `Unknown column 'is_active'` / trang Categories báo lỗi | Database cũ: xóa và tạo lại bằng 2 file ở mục 2. |
| Frontend báo "Network Error" | Backend chưa chạy, hoặc `VITE_API_URL` sai cổng. Sửa `.env` của client xong phải chạy lại `npm run dev`. |
| `EADDRINUSE: port 5000` | Có tiến trình khác đang dùng cổng 5000. Tắt nó đi, hoặc đổi `PORT` (và `VITE_API_URL` cho khớp). |
| Không nhận được email mã xác minh hoặc mã đặt lại mật khẩu | Khi `SMTP_HOST` trống, mã nằm trong console của server (cửa sổ chạy backend). |
| Nhập giao dịch từ SMS hoặc trợ lý chat báo chưa được cấu hình | Thiếu `GEMINI_API_KEY` trong `server/.env`. |
| Quên mật khẩu báo "An internal server error occurred." và console có `ER_NO_SUCH_TABLE` | Database chưa có bảng `password_resets`. Chạy lại `SpendWise_01_Schema.sql` (không mất dữ liệu). |
| Trợ lý chat báo "An internal server error occurred." và console có `ER_NO_SUCH_TABLE` | Database chưa có bảng `chat_usage`. Chạy lại `SpendWise_01_Schema.sql`. |
| Đăng nhập bị đá về trang Login | Token hết hạn, hoặc tài khoản đã bị admin khóa. Đăng nhập lại. |
| Admin vào `/dashboard` bị chuyển về `/admin` | Đúng thiết kế: admin chỉ dùng khu vực quản trị. |

## 9. API tóm tắt

Mọi endpoint nằm dưới `/api`. Trừ nhóm đăng ký, đăng nhập và `/health`, các endpoint cần header `Authorization: Bearer <token>`.

| Nhóm | Endpoint chính | Vai trò |
|---|---|---|
| Xác thực | `POST /auth/register`, `/auth/verify-email`, `/auth/resend-code`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`; `GET /auth/me` | Công khai (trừ `/auth/me`) |
| Giao dịch | `/transactions` (CRUD), `POST /transactions/import/scan`, `/transactions/import/confirm` | user |
| Danh mục | `GET /categories` | user |
| Ngân sách | `/budgets` (CRUD) | user |
| Ngân sách gợi ý | `GET /suggested-budgets`, `POST /suggested-budgets/plans/:id/import` | user |
| Dashboard, báo cáo | `GET /dashboard`, `GET /reports?startDate=&endDate=` | user |
| Trợ lý chat | `POST /chat` | user |
| Hồ sơ | `GET, PUT /users/me`, `PUT /users/me/password` | user, admin |
| Quản trị | `/admin/stats`, `/admin/users`, `/admin/categories`, `/admin/suggested-budgets` | admin |
| Kiểm tra | `GET /health` | Công khai |

Danh sách đầy đủ và quy tắc kiểm tra dữ liệu xem trong [`FUNCTIONAL_SPECIFICATION.md`](FUNCTIONAL_SPECIFICATION.md).

## 10. Tài liệu liên quan

| File | Nội dung |
|---|---|
| [`FUNCTIONAL_SPECIFICATION.md`](FUNCTIONAL_SPECIFICATION.md) | Hệ thống làm được gì: chức năng, quy tắc nghiệp vụ, phân quyền, API |
| [`IMPLEMENTATION_GUIDE.md`](IMPLEMENTATION_GUIDE.md) | Các bước xây dựng dự án từ đầu đến khi triển khai |

## 11. Lưu ý cho nhóm

- Không commit `.env` hay thông tin bí mật (mật khẩu database, `JWT_SECRET`, `GEMINI_API_KEY`, mật khẩu SMTP).
- Mỗi thành viên dùng database local riêng; tài khoản admin mặc định được tạo khi chạy file 02.
- Trước khi làm việc: `git pull origin main`. Khi `package.json` đổi, chạy lại `npm install` ở thư mục tương ứng.
- Khi đổi cấu trúc database, sửa trực tiếp `SpendWise_01_Schema.sql` (và `SpendWise_02_Data.sql` nếu có dữ liệu mẫu mới), rồi báo mọi người tạo lại database local.
