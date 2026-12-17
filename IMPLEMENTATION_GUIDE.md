# Hướng dẫn triển khai – Các bước xây dựng SpendWise

Tài liệu này mô tả **trình tự các bước để xây dựng dự án SpendWise** từ ý tưởng đến khi chạy được trên môi trường thật. Mỗi giai đoạn nêu rõ mục tiêu, việc cần làm, các file liên quan trong mã nguồn và cách kiểm tra kết quả. Có thể dùng tài liệu này để:

- Hiểu vì sao mã nguồn được tổ chức như hiện tại.
- Tự dựng lại dự án từ đầu theo đúng thứ tự.
- Làm tài liệu tham khảo khi thuyết trình hoặc viết báo cáo đồ án.

> Cách chạy dự án có sẵn trên máy xem [`README.md`](README.md). Chức năng và quy tắc nghiệp vụ chi tiết xem [`FUNCTIONAL_SPECIFICATION.md`](FUNCTIONAL_SPECIFICATION.md).

## Mục lục

- [Tổng quan lộ trình](#tổng-quan-lộ-trình)
- [Giai đoạn 0. Phân tích yêu cầu và lập kế hoạch](#giai-đoạn-0-phân-tích-yêu-cầu-và-lập-kế-hoạch)
- [Giai đoạn 1. Chuẩn bị môi trường](#giai-đoạn-1-chuẩn-bị-môi-trường)
- [Giai đoạn 2. Thiết kế và tạo cơ sở dữ liệu](#giai-đoạn-2-thiết-kế-và-tạo-cơ-sở-dữ-liệu)
- [Giai đoạn 3. Khởi tạo backend](#giai-đoạn-3-khởi-tạo-backend)
- [Giai đoạn 4. Xác thực và phân quyền](#giai-đoạn-4-xác-thực-và-phân-quyền)
- [Giai đoạn 5. Danh mục và giao dịch](#giai-đoạn-5-danh-mục-và-giao-dịch)
- [Giai đoạn 6. Ngân sách](#giai-đoạn-6-ngân-sách)
- [Giai đoạn 7. Dashboard và báo cáo](#giai-đoạn-7-dashboard-và-báo-cáo)
- [Giai đoạn 8. Khởi tạo frontend](#giai-đoạn-8-khởi-tạo-frontend)
- [Giai đoạn 9. Các trang của người dùng](#giai-đoạn-9-các-trang-của-người-dùng)
- [Giai đoạn 10. Khu vực quản trị](#giai-đoạn-10-khu-vực-quản-trị)
- [Giai đoạn 11. Xác minh email khi đăng ký](#giai-đoạn-11-xác-minh-email-khi-đăng-ký)
- [Giai đoạn 12. Ngân sách gợi ý](#giai-đoạn-12-ngân-sách-gợi-ý)
- [Giai đoạn 13. Nhập giao dịch từ ảnh SMS bằng AI](#giai-đoạn-13-nhập-giao-dịch-từ-ảnh-sms-bằng-ai)
- [Giai đoạn 14. Kiểm thử](#giai-đoạn-14-kiểm-thử)
- [Giai đoạn 15. Triển khai](#giai-đoạn-15-triển-khai)
- [Quy ước và kinh nghiệm rút ra](#quy-ước-và-kinh-nghiệm-rút-ra)

---

## Tổng quan lộ trình

| # | Giai đoạn | Kết quả đạt được |
|---|---|---|
| 0 | Phân tích yêu cầu | Danh sách chức năng, vai trò, phạm vi |
| 1 | Chuẩn bị môi trường | Máy đã có Node.js, MySQL, Git, repo trên GitHub |
| 2 | Cơ sở dữ liệu | Database `spendwise` và các bảng |
| 3 | Khởi tạo backend | Server Express chạy được, kết nối MySQL |
| 4 | Xác thực và phân quyền | Đăng nhập, JWT, middleware kiểm tra vai trò |
| 5 | Danh mục và giao dịch | CRUD giao dịch có lọc, tìm kiếm, phân trang |
| 6 | Ngân sách | CRUD ngân sách kèm tiến độ chi tiêu |
| 7 | Dashboard và báo cáo | API tổng hợp số liệu |
| 8 | Khởi tạo frontend | Ứng dụng React có định tuyến và đăng nhập |
| 9 | Trang người dùng | Giao diện giao dịch, ngân sách, báo cáo, hồ sơ |
| 10 | Quản trị | Quản lý người dùng, danh mục |
| 11 | Xác minh email | Đăng ký hai bước bằng mã email |
| 12 | Ngân sách gợi ý | Gói ngân sách theo mức thu nhập |
| 13 | Nhập SMS bằng AI | Quét ảnh tin nhắn thành giao dịch |
| 14 | Kiểm thử | Kịch bản kiểm tra thủ công, lint |
| 15 | Triển khai | Frontend trên Vercel, database cloud |

Nguyên tắc xuyên suốt: **làm backend và giao diện theo từng chức năng dọc** (database → API → giao diện), kiểm tra từng bước trước khi sang bước tiếp theo. Các giai đoạn 11 đến 13 là phần mở rộng, thêm vào sau khi chức năng cốt lõi đã ổn định; vì vậy các phần này được tách thành các giai đoạn riêng.

---

## Giai đoạn 0. Phân tích yêu cầu và lập kế hoạch

**Mục tiêu:** xác định hệ thống phải làm gì trước khi viết mã.

1. **Xác định bài toán:** người dùng cá nhân cần ghi chép thu chi, đặt hạn mức chi theo tháng và xem báo cáo.
2. **Xác định vai trò:** khách, người dùng (`user`), quản trị viên (`admin`). Quyết định ngay từ đầu rằng admin **không** dùng các trang tài chính cá nhân.
3. **Liệt kê chức năng theo mức ưu tiên:**
   - Cốt lõi: đăng ký, đăng nhập, giao dịch, danh mục, ngân sách, dashboard, báo cáo, hồ sơ, quản trị.
   - Mở rộng: xác minh email, ngân sách gợi ý, nhập giao dịch từ SMS.
4. **Chọn công nghệ** (và lý do):
   - React + Vite: giao diện đơn trang, phát triển nhanh; Recharts cho biểu đồ.
   - Express: API REST đơn giản, dễ chia lớp.
   - MySQL: dữ liệu có quan hệ rõ ràng (người dùng, giao dịch, danh mục), cần ràng buộc và truy vấn tổng hợp.
   - JWT + bcrypt: xác thực không trạng thái, mật khẩu được băm an toàn.
5. **Chia việc cho nhóm:** mỗi người phụ trách một nhóm chức năng dọc (ví dụ giao dịch, ngân sách, quản trị) để ít xung đột mã.
6. **Quy ước làm việc:** nhánh `main` luôn chạy được, commit nhỏ, thông điệp commit rõ ràng, không commit `.env`.

**Sản phẩm của giai đoạn:** tài liệu yêu cầu (có thể phát triển thành [`FUNCTIONAL_SPECIFICATION.md`](FUNCTIONAL_SPECIFICATION.md)).

---

## Giai đoạn 1. Chuẩn bị môi trường

1. Cài **Node.js** (bản LTS), **MySQL Server 8**, **MySQL Workbench**, **Git** và **VS Code**.
2. Tạo repository trên GitHub, clone về máy, thêm `.gitignore` bỏ qua `node_modules/`, `.env`, `dist/`, file log và file hệ thống:

   ```gitignore
   node_modules/
   **/.env
   **/.env.*
   !**/.env.example
   dist/
   *.log
   ```

3. Tạo cấu trúc thư mục gốc:

   ```text
   Group_13_SpendWise/
   ├── client/      # frontend
   ├── server/      # backend
   └── database/    # script SQL
   ```

4. Mỗi thành viên dùng **database local riêng** để không làm hỏng dữ liệu của nhau.

**Kiểm tra:** `node -v`, `npm -v`, `git --version` và đăng nhập được MySQL Workbench.

---

## Giai đoạn 2. Thiết kế và tạo cơ sở dữ liệu

**Mục tiêu:** có database `spendwise` đầy đủ bảng và dữ liệu mẫu.

### 2.1. Thiết kế

1. Từ danh sách chức năng, rút ra các thực thể: người dùng, danh mục, giao dịch, ngân sách (giai đoạn đầu), rồi thêm bảng xác minh email, lượt quét SMS và các bảng ngân sách gợi ý khi làm các phần mở rộng.
2. Vẽ sơ đồ quan hệ (ERD). Quan hệ chính: một người dùng có nhiều giao dịch và nhiều ngân sách; mỗi giao dịch và ngân sách thuộc một danh mục.
3. Đặt ràng buộc ngay ở database, không chỉ ở code:
   - `UNIQUE` cho `users.username`, `users.email`; cho (`name`, `type`) của danh mục; cho (`user_id`, `category_id`, `budget_month`, `budget_year`) của ngân sách.
   - `CHECK (amount > 0)` cho giao dịch và ngân sách; `CHECK (budget_month BETWEEN 1 AND 12)`.
   - Khóa ngoại với `ON DELETE CASCADE` cho dữ liệu thuộc về người dùng.
   - Dùng `DECIMAL` cho tiền, không dùng `FLOAT`.
   - Dùng `is_active` để **ẩn** danh mục thay vì xóa khi đã có dữ liệu liên quan.

### 2.2. Tổ chức file SQL

Script chia làm hai file, chạy theo thứ tự:

| File | Nội dung |
|---|---|
| `database/SpendWise_01_Schema.sql` | `CREATE DATABASE` và toàn bộ `CREATE TABLE ... IF NOT EXISTS` |
| `database/SpendWise_02_Data.sql` | Danh mục mẫu (`INSERT IGNORE`) và gói ngân sách gợi ý (chỉ thêm khi bảng còn trống) |

Hai file được viết để **chạy lại được nhiều lần** mà không tạo dữ liệu trùng.

> **Bài học:** trong quá trình phát triển, các thay đổi cấu trúc ban đầu được viết thành những file migration riêng. Khi dự án ổn định, các migration được gộp vào file schema để người mới chỉ cần chạy 2 file.

### 2.3. Chạy và kiểm tra

```bash
mysql -u root -p < database/SpendWise_01_Schema.sql
mysql -u root -p < database/SpendWise_02_Data.sql
```

```sql
USE spendwise;
SHOW TABLES;                           -- 9 bảng
SELECT COUNT(*) FROM categories;       -- 14
```

---

## Giai đoạn 3. Khởi tạo backend

**Mục tiêu:** server Express chạy được, kết nối MySQL và trả về `/api/health`.

1. Khởi tạo dự án và cài thư viện:

   ```bash
   cd server
   npm init -y
   npm install express cors dotenv mysql2 bcryptjs jsonwebtoken nodemailer
   npm install -D nodemon
   ```

2. Thêm script vào `package.json`:

   ```json
   "scripts": {
     "start": "node src/app.js",
     "dev": "nodemon src/app.js",
     "create-admin": "node scripts/createAdmin.js"
   }
   ```

3. Tạo `.env.example` (mẫu, được commit) và `.env` (thật, không commit) với các biến `PORT`, `DB_*`, `JWT_SECRET`.
4. Tạo **connection pool** trong `src/config/db.js` bằng `mysql2/promise`. Bật TLS khi `DB_SSL=true` để dùng được database cloud.
5. Tạo `src/app.js`: nạp `.env`, bật `cors()` và `express.json()`, khai báo route kiểm tra sức khỏe và gọi `app.listen`.

   ```js
   app.get('/api/health', async (req, res) => {
       try {
           await pool.query('SELECT 1');
           res.status(200).json({ message: 'Backend and database are working.' });
       } catch (error) {
           res.status(500).json({ message: 'Database connection failed.' });
       }
   });
   ```

6. **Chia lớp ngay từ đầu.** Với mỗi chức năng, tạo đủ bốn file theo mô hình route → controller → service → model:

   | Lớp | Trách nhiệm | Ví dụ |
   |---|---|---|
   | `routes/` | Khai báo endpoint, gắn middleware xác thực và phân quyền | `budgetRoutes.js` |
   | `controllers/` | Đọc request, gọi service, trả JSON | `budgetController.js` |
   | `services/` | Kiểm tra dữ liệu, quy tắc nghiệp vụ | `budgetService.js` |
   | `models/` | Câu lệnh SQL tham số hóa | `budgetModel.js` |

7. Tạo `utils/httpError.js` để **xử lý lỗi thống nhất**: service ném `HttpError` (kèm mã 404, 409, ...) hoặc `Error` thường (mặc định `400`); hàm `sendError` trong controller chuyển chúng thành phản hồi. Lỗi hệ thống (mã lỗi của MySQL) luôn trả `500` và không lộ chi tiết.

**Kiểm tra:** `npm run dev`, mở `http://localhost:5000/api/health` thấy thông báo thành công.

---

## Giai đoạn 4. Xác thực và phân quyền

**Mục tiêu:** đăng ký, đăng nhập, JWT và kiểm tra vai trò.

1. **Quy tắc kiểm tra tài khoản** trong `utils/accountValidators.js` (dùng chung cho đăng ký và cập nhật hồ sơ): tên đăng nhập 3-50 ký tự, email hợp lệ tối đa 100 ký tự và chuyển về chữ thường, mật khẩu tối thiểu 8 ký tự và tối đa 72 byte.
2. **Đăng ký** (phiên bản đầu): băm mật khẩu bằng `bcrypt.hash(password, 10)` và `INSERT` vào `users` với `role = 'user'`.
3. **Đăng nhập:** tìm theo email, so sánh `bcrypt.compare`, ký token bằng `jwt.sign({ id, role }, JWT_SECRET, { expiresIn })`. Trả cùng một thông báo cho cả sai email và sai mật khẩu.
4. **`authMiddleware`:** đọc header `Authorization: Bearer <token>`, xác thực token, rồi **đọc lại người dùng từ database** ở mỗi yêu cầu. Nhờ vậy khóa tài khoản hay đổi vai trò có hiệu lực ngay lập tức.
5. **`requireRole('user')`, `requireRole('admin')`:** gắn ở đầu mỗi file route để chặn sai vai trò bằng `403`.

   ```js
   // routes/budgetRoutes.js
   router.use(authMiddleware, requireRole('user'));
   router.get('/', budgetController.getAllBudgets);
   ```

6. **Script tạo admin** `scripts/createAdmin.js`: nhận `username` và `email` từ tham số, hỏi mật khẩu, tạo mới hoặc nâng quyền tài khoản có sẵn. Đây là cách duy nhất tạo admin đầu tiên, vì đăng ký trên web luôn là `user`.

**Kiểm tra** (Postman hoặc Thunder Client):

- `POST /api/auth/login` với đúng thông tin trả về `token`.
- Gọi `GET /api/auth/me` có và không có token (`200` và `401`).
- Dùng token của `user` gọi `/api/admin/stats` được `403`.

---

## Giai đoạn 5. Danh mục và giao dịch

**Mục tiêu:** ghi và truy vấn giao dịch an toàn.

1. **Danh mục:** `GET /api/categories` trả các danh mục đang hoạt động cho form giao dịch.
2. **Kiểm tra dữ liệu giao dịch** trong `transactionService.js`:
   - `type` thuộc `income` hoặc `expense`; `amount` lớn hơn 0 và tối đa 2 chữ số thập phân.
   - Ngày đúng định dạng `YYYY-MM-DD` và là ngày có thật (hàm `isValidDate` trong `utils/dates.js`).
   - Danh mục phải tồn tại, **cùng loại** với giao dịch và đang hoạt động (khi sửa, được giữ danh mục cũ dù đã bị ẩn).
3. **CRUD:** `POST`, `GET`, `PUT`, `DELETE /api/transactions`. Mọi truy vấn kèm `user_id` của người đang đăng nhập để dữ liệu người dùng này không lộ cho người khác.
4. **Danh sách có điều kiện:** lọc theo loại, danh mục, khoảng ngày; tìm theo mô tả hoặc tên danh mục; sắp xếp theo ngày hoặc số tiền; phân trang với `limit` (mặc định 20, tối đa 100) và `offset`. Với `ORDER BY`, chỉ nhận giá trị trong danh sách cho phép, không ghép chuỗi người dùng nhập vào SQL.

**Kiểm tra:** thêm vài giao dịch thu và chi, thử dữ liệu sai (số tiền âm, ngày `2026-02-31`, danh mục sai loại) và xác nhận nhận được `400`.

---

## Giai đoạn 6. Ngân sách

**Mục tiêu:** đặt hạn mức theo danh mục và tháng, kèm tiến độ chi tiêu.

1. Kiểm tra dữ liệu: danh mục phải là danh mục **chi tiêu** đang hoạt động, số tiền lớn hơn 0, tháng 1-12, năm 2000-2100.
2. Bắt lỗi `ER_DUP_ENTRY` của MySQL và đổi thành `409` ("đã có ngân sách cho danh mục và tháng này"). Khóa duy nhất ở database chính là chốt chặn cuối cùng.
3. **Tính tiến độ:** truy vấn ngân sách `LEFT JOIN` các giao dịch chi cùng danh mục, cùng tháng và năm để lấy `spent_amount`. Sau đó `budgetService.calculateBudgetProgress` tính phần còn lại, phần trăm sử dụng và trạng thái:

   ```js
   if (spentAmount > amount) return 'exceeded';
   if (usagePercentage >= 80) return 'warning';
   return 'within_limit';
   ```

4. Cho phép lọc ngân sách theo `month` và `year`.

**Kiểm tra:** tạo ngân sách 1.000.000 cho "Food", thêm giao dịch chi "Food" 850.000 và xác nhận trạng thái `warning`, sau đó thêm tiếp cho vượt hạn mức và xác nhận `exceeded`.

---

## Giai đoạn 7. Dashboard và báo cáo

**Mục tiêu:** API tổng hợp số liệu để vẽ biểu đồ.

### 7.1. Dashboard (`GET /api/dashboard`)

Ba truy vấn chạy song song bằng `Promise.all`:

1. Tổng thu, tổng chi của tháng hiện tại và số dư hiện tại (không tính giao dịch ghi cho ngày tương lai).
2. 5 giao dịch gần nhất.
3. Thu chi 6 tháng gần nhất, **bổ sung giá trị 0** cho tháng không có giao dịch để biểu đồ không bị đứt.

### 7.2. Báo cáo (`GET /api/reports?startDate=&endDate=`)

1. Mặc định là tháng hiện tại; yêu cầu có đủ cả hai ngày, ngày bắt đầu không sau ngày kết thúc, tối đa **24 tháng**.
2. Bốn truy vấn tổng hợp: tổng, theo danh mục, theo tháng, theo ngày.
3. Xử lý thêm ở tầng service:
   - Tạo đủ **mọi tháng** và **mọi ngày** trong kỳ, điền 0 ở nơi thiếu dữ liệu.
   - Tính số **lũy kế** theo ngày; dừng ở hôm nay hoặc giao dịch cuối cùng.
   - Tính chi tiêu **trung bình theo thứ** trong tuần.
   - Tính **tỷ trọng %** của từng danh mục và **tỷ lệ tiết kiệm** (để trống nếu không có thu nhập).

**Kiểm tra:** so khớp thủ công tổng trên báo cáo với tổng các giao dịch trong trang Transactions.

---

## Giai đoạn 8. Khởi tạo frontend

**Mục tiêu:** ứng dụng React có định tuyến, đăng nhập và gọi được API.

1. Tạo dự án và cài thư viện:

   ```bash
   cd client
   npm create vite@latest . -- --template react
   npm install axios react-router-dom recharts
   ```

2. Tạo `.env.example` với `VITE_API_URL=http://localhost:5000/api`.
3. **Axios dùng chung** (`services/api.js`): đặt `baseURL` từ `VITE_API_URL`; interceptor yêu cầu tự gắn `Authorization: Bearer <token>`; interceptor phản hồi bắt `401` (khi đã gửi token) để xóa token và chuyển về `/login`.
4. **`AuthContext`:** lưu người dùng đang đăng nhập; khi tải trang, nếu có token trong `localStorage` thì gọi `GET /auth/me` để khôi phục phiên; cung cấp `login` và `logout`.
5. **`ProtectedRoute`:** chưa đăng nhập thì chuyển về `/login`; sai vai trò thì chuyển về trang chủ của vai trò đó (hàm `getHomePath`: admin → `/admin`, user → `/dashboard`).
6. **`MainLayout`:** thanh điều hướng thay đổi theo vai trò (user thấy Dashboard, Transactions, Budgets, Suggested Budgets, Reports, Profile; admin thấy các mục quản trị).
7. **`App.jsx`:** khai báo `Routes`, bọc các nhóm route bằng `ProtectedRoute`. Trang báo cáo dùng `React.lazy` và `Suspense` vì tải thư viện biểu đồ khá nặng.
8. Viết tiện ích dùng chung: `formatMoney` (`Intl.NumberFormat('vi-VN')`), định dạng ngày, hàm tạo kỳ báo cáo.
9. Thêm `vercel.json` với rewrite về `index.html` để các đường dẫn con (`/dashboard`, ...) không bị `404` khi tải lại trang.

**Kiểm tra:** đăng nhập thành công vào đúng trang chủ theo vai trò; truy cập `/admin` bằng tài khoản user bị chuyển hướng.

---

## Giai đoạn 9. Các trang của người dùng

Mỗi trang gồm một file trong `pages/`, một file trong `services/` để gọi API, và các component dùng chung.

| Trang | Việc cần làm |
|---|---|
| `Login`, `Register` | Form, hiển thị lỗi từ server, chuyển trang sau khi thành công. |
| `Dashboard` | Thẻ tổng thu, tổng chi, chênh lệch, số dư; bảng 5 giao dịch gần nhất; biểu đồ xu hướng 6 tháng. |
| `Transactions` | Bảng giao dịch; thanh tìm kiếm, bộ lọc loại, danh mục, ngày; sắp xếp; phân trang (10 giao dịch mỗi trang; giao diện xin thêm 1 bản ghi để biết còn trang sau hay không); form thêm và sửa (`TransactionForm`); xóa có hộp thoại xác nhận; nút mở cửa sổ nhập từ SMS. |
| `Budget` | Danh sách ngân sách theo tháng; thanh tiến độ và màu theo trạng thái; form thêm và sửa (`BudgetForm`). |
| `Reports` | Chọn kỳ báo cáo (có sẵn các lựa chọn nhanh và khoảng tùy chọn), thẻ tóm tắt và 5 biểu đồ trong `components/reports/`, có chế độ xem dạng bảng. |
| `Profile` | Sửa tên đăng nhập, email; đổi mật khẩu. |

Gợi ý khi làm giao diện:

- Gọi API trong `useEffect`, luôn có ba trạng thái: đang tải, lỗi và rỗng.
- Hiển thị thông báo lỗi lấy từ `error.response.data.message`.
- Khi đổi bộ lọc, đặt lại `offset` về 0.

---

## Giai đoạn 10. Khu vực quản trị

**Backend** (`routes/adminRoutes.js`, gắn `authMiddleware` và `requireRole('admin')` cho toàn bộ file):

1. **Thống kê** (`GET /admin/stats`): tổng người dùng (đang hoạt động, bị khóa), số admin, tổng giao dịch, danh mục và người dùng mới nhất.
2. **Quản lý người dùng:** danh sách có tìm kiếm, lọc theo trạng thái và vai trò, phân trang; khóa hoặc mở khóa; đổi vai trò. Hai ràng buộc an toàn:
   - Admin **không sửa được tài khoản của chính mình**.
   - Luôn còn **ít nhất một admin đang hoạt động**.
3. **Quản lý danh mục:** thêm, sửa tên, đổi loại (chỉ khi chưa được dùng), ẩn hoặc hiện, xóa (chỉ khi chưa được dùng). Danh sách trả kèm số giao dịch và ngân sách đang dùng danh mục để giao diện biết nên cho "Xóa" hay chỉ "Ẩn".

**Frontend** (`pages/admin/`): `AdminDashboard`, `UserManagement`, `CategoryManagement`, cùng `adminUi.jsx` chứa các thành phần giao diện dùng chung (huy hiệu trạng thái, ...).

**Kiểm tra:** thử khóa chính mình, hạ quyền admin duy nhất, xóa danh mục đã dùng và xác nhận cả ba bị từ chối.

---

## Giai đoạn 11. Xác minh email khi đăng ký

**Mục tiêu:** chỉ tạo tài khoản sau khi người dùng chứng minh sở hữu email.

1. **Thêm bảng** `email_verifications` (khóa chính là `email`) để giữ đăng ký đang chờ: tên đăng nhập, mật khẩu đã băm, mã đã băm, số lần thử, thời điểm hết hạn, lần gửi cuối.
2. **Đổi luồng đăng ký** thành hai bước:
   - `POST /auth/register`: kiểm tra dữ liệu và trùng lặp, sinh mã 6 chữ số bằng `crypto.randomInt`, lưu bản ghi chờ và gửi email. **Chưa tạo tài khoản.**
   - `POST /auth/verify-email`: kiểm tra mã; đúng thì `INSERT` vào `users` rồi xóa bản ghi chờ.
3. **Quy tắc bảo vệ:** mã hết hạn sau 10 phút, tối đa 5 lần nhập sai, gửi lại cách nhau ít nhất 60 giây (`POST /auth/resend-code`). Mã lưu dạng `HMAC-SHA256` với khóa là `JWT_SECRET`, so sánh bằng `crypto.timingSafeEqual`.
4. **Gửi email** trong `utils/mailer.js` bằng Nodemailer. Khi chưa cấu hình `SMTP_HOST` ở môi trường phát triển, nội dung email được in ra console để dev không cần tài khoản email.
5. **Frontend:** trang đăng ký có hai trạng thái (`details` nhập thông tin, `verify` nhập mã), nút gửi lại có đếm ngược 60 giây.

**Kiểm tra:** đăng ký, lấy mã từ console, thử mã sai 5 lần (bị chặn), mã hết hạn và mã đúng (tạo được tài khoản).

---

## Giai đoạn 12. Ngân sách gợi ý

**Mục tiêu:** giúp người mới có sẵn gói ngân sách phù hợp mức thu nhập.

1. **Thêm bảng:** `suggested_income_ranges` → `suggested_plans` → `suggested_plan_items`, xóa theo dây chuyền (`ON DELETE CASCADE`). Dữ liệu mẫu nằm trong `SpendWise_02_Data.sql`.
2. **Admin** (`adminSuggestedBudgetService.js`): CRUD khoảng thu nhập và gói. Quy tắc quan trọng:
   - Khoảng hiểu là `[min, max)` và **không được chồng lấn** nhau (hàm `assertNoOverlap`).
   - Gói có 1-30 mục; mỗi danh mục một lần; chỉ dùng danh mục chi tiêu đang hoạt động.
3. **User** (`suggestedBudgetService.js`):
   - `GET /suggested-budgets` dựng cây khoảng → gói → mục, **lọc bỏ** phần đang ẩn và gói trống.
   - `POST /suggested-budgets/plans/:id/import` sao chép số tiền vào bảng `budgets` cho tháng được chọn. Chế độ `skip` giữ ngân sách có sẵn, `overwrite` ghi đè.
4. **Frontend:** trang `SuggestedBudgets` (chọn khoảng thu nhập, xem gói, nhập vào tháng) và `SuggestedBudgetManagement` cho admin.

**Kiểm tra:** thêm hai khoảng chồng lấn (bị từ chối), nhập một gói hai lần với `skip` và `overwrite` để thấy khác biệt.

---

## Giai đoạn 13. Nhập giao dịch từ ảnh SMS bằng AI

**Mục tiêu:** người dùng chụp tin nhắn ngân hàng, hệ thống đề xuất giao dịch để duyệt.

1. **Lấy khóa API** miễn phí tại Google AI Studio, điền `GEMINI_API_KEY` và `GEMINI_MODEL` trong `.env`. Hạn mức miễn phí dùng chung cho toàn hệ thống nên cần giới hạn theo người dùng.
2. **Thêm** bảng `sms_scan_usage` (số ảnh quét mỗi người mỗi ngày) và hai cột cho `transactions`: `sms_datetime` và `source_fingerprint` (kèm khóa duy nhất cùng `user_id`).
3. **Dịch vụ gọi AI** (`smsScanService.js`):
   - Gửi ảnh (base64) cùng prompt mô tả nhiệm vụ và danh sách danh mục; yêu cầu trả **JSON theo schema** cố định, `temperature = 0`.
   - Ghi rõ trong prompt rằng chữ trong ảnh là dữ liệu, không phải lệnh (chống chèn lệnh qua ảnh).
   - Đặt timeout (40 giây). Phân biệt lỗi: chưa cấu hình (`503`), AI bận hoặc lỗi (`502`/`503`).
   - **Kiểm tra lại mọi trường** do AI trả về (`cleanDraft`): loại, số tiền, ngày không ở tương lai và không quá 5 năm, giờ `HH:mm`, danh mục cùng loại. Giá trị không hợp lệ được bỏ trống.
4. **Luồng hai bước** (`smsImportService.js`):
   - **Quét:** kiểm tra ảnh (tối đa 5, JPG/PNG/WebP, giới hạn dung lượng), **trừ lượt trước** khi gọi AI rồi hoàn lại nếu lỗi, gọi AI, gắn trạng thái `new`, `duplicate` hay `possible_duplicate`.
   - **Xác nhận:** áp dụng lại đúng quy tắc của giao dịch thủ công, **tính lại fingerprint ở server**, rồi lưu hàng loạt; giao dịch đã tồn tại bị bỏ qua nhờ khóa duy nhất.
5. **Cấu hình Express:** đường dẫn quét ảnh cần giới hạn body lớn hơn (`15mb`) và khai báo **trước** `express.json()` mặc định:

   ```js
   app.use('/api/transactions/import/scan', express.json({ limit: '15mb' }));
   app.use(express.json());
   ```

6. **Frontend:** `SmsImportModal.jsx` cho phép chọn ảnh, bắt buộc tích ô đồng ý gửi ảnh tới dịch vụ AI của Google (kèm lời nhắc che số tài khoản, số dư), xem các dòng AI đề xuất, sửa loại, số tiền, ngày, danh mục, mô tả, nhận biết dòng trùng, chọn dòng cần thêm rồi xác nhận. Trình duyệt gửi kèm ngày hiện tại (`today`) để từ như "Hôm qua" được suy ra đúng.

**Kiểm tra:** quét một ảnh thật, quét lại cùng ảnh (phải báo `duplicate`), quét đến hết 10 lượt trong ngày (nhận `429`).

---

## Giai đoạn 14. Kiểm thử

Dự án hiện **chưa có bộ test tự động**, vì vậy kiểm thử chủ yếu là thủ công theo kịch bản.

### 14.1. Kịch bản nên chạy trước mỗi lần nộp hay demo

| Nhóm | Kịch bản |
|---|---|
| Xác thực | Đăng ký đúng; trùng email hoặc tên đăng nhập; mật khẩu ngắn; mã xác minh sai, hết hạn; đăng nhập sai; tài khoản bị khóa. |
| Phân quyền | User truy cập `/api/admin/*` bị `403`; admin truy cập `/api/transactions` bị `403`; không token bị `401`. |
| Giao dịch | Thêm, sửa, xóa; số tiền không hợp lệ; ngày không có thật; danh mục sai loại; lọc, tìm kiếm, sắp xếp, phân trang. |
| Ngân sách | Tạo trùng (409); trạng thái `within_limit`, `warning`, `exceeded`; lọc theo tháng. |
| Báo cáo | Các kỳ có sẵn và kỳ tùy chọn; kỳ quá 24 tháng; kỳ không có dữ liệu. |
| Quản trị | Khóa chính mình, hạ quyền admin cuối cùng; ẩn, xóa danh mục đã dùng; khoảng thu nhập chồng lấn. |
| Dữ liệu người khác | Dùng hai tài khoản, xác nhận không xem hoặc sửa được dữ liệu của nhau. |
| SMS | Ảnh hợp lệ, ảnh sai định dạng, ảnh quá lớn, quét trùng, vượt giới hạn ngày, thiếu API key. |

### 14.2. Công cụ

- **Postman hoặc Thunder Client** để thử API độc lập với giao diện.
- **MySQL Workbench** để đối chiếu dữ liệu thật trong bảng.
- `npm run lint` (oxlint) trong thư mục `client` để bắt lỗi mã giao diện.
- `npm run build` trong `client` để chắc chắn bản build chạy được trước khi triển khai.

---

## Giai đoạn 15. Triển khai

### 15.1. Chuẩn bị

1. Đảm bảo `.env` không nằm trong Git và đã có `.env.example` đầy đủ biến.
2. Dùng `JWT_SECRET` dài, ngẫu nhiên và khác môi trường phát triển.
3. Cấu hình SMTP thật (ở `NODE_ENV=production`, thiếu SMTP sẽ gây lỗi khi gửi mã).
4. Cân nhắc thay `cors()` mở hoàn toàn bằng danh sách origin được phép (domain của frontend).

### 15.2. Database cloud

1. Tạo database MySQL trên dịch vụ cloud (ví dụ TiDB Cloud).
2. Chạy `SpendWise_01_Schema.sql` rồi `SpendWise_02_Data.sql` trên database đó.
3. Trong biến môi trường của backend, điền `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` và đặt `DB_SSL=true`.

### 15.3. Backend

1. Triển khai thư mục `server` lên dịch vụ chạy Node.js (lệnh khởi động `npm start`).
2. Khai báo toàn bộ biến môi trường trong trang cấu hình của dịch vụ, không tải file `.env` lên.
3. Kiểm tra `https://<domain-backend>/api/health`.
4. Tạo admin trên môi trường thật bằng `npm run create-admin -- <username> <email>`.

### 15.4. Frontend (Vercel)

1. Import repository vào Vercel, chọn thư mục gốc là `client`.
2. Lệnh build: `npm run build`; thư mục xuất: `dist`.
3. Khai báo biến `VITE_API_URL=https://<domain-backend>/api`. Biến này được nhúng vào lúc build, nên đổi giá trị phải build lại.
4. `vercel.json` đã có sẵn rewrite cho định tuyến phía client.

### 15.5. Kiểm tra sau triển khai

Đăng ký, nhận email mã xác minh, đăng nhập, thêm giao dịch, xem dashboard và báo cáo; đăng nhập admin kiểm tra các trang quản trị.

---

## Quy ước và kinh nghiệm rút ra

### Quy ước mã nguồn

- **Phân lớp rõ ràng:** SQL chỉ nằm ở `models/`, quy tắc nghiệp vụ ở `services/`, controller chỉ điều phối.
- **Một cách xử lý lỗi:** service ném lỗi, controller gọi `sendError`. Định dạng phản hồi nhất quán: `{ message, data }` khi thành công, `{ message }` khi lỗi.
- **Dùng chung quy tắc:** nhập SMS tái sử dụng `validateTransaction` và `validateCategory` của giao dịch thủ công thay vì viết lại.
- **SQL tham số hóa** (`pool.execute(sql, [params])`) ở mọi nơi; chỉ ghép chuỗi với giá trị nằm trong danh sách cho phép (ví dụ cột sắp xếp).
- **Đặt tên:** biến và hàm bằng tiếng Anh, `camelCase` trong JavaScript, `snake_case` trong database.

### Bài học thiết kế

1. **Ràng buộc ở cả hai tầng.** Kiểm tra trong service cho thông báo thân thiện, còn khóa duy nhất và `CHECK` trong database làm chốt chặn khi có yêu cầu song song.
2. **Ẩn thay vì xóa** dữ liệu tham chiếu (danh mục) để không làm hỏng lịch sử giao dịch.
3. **Không tin dữ liệu từ AI hoặc từ client.** Mọi giá trị đều được kiểm tra lại ở server; thông tin quyết định chống trùng được tính lại ở server.
4. **Đọc lại trạng thái tài khoản mỗi yêu cầu** để khóa tài khoản có hiệu lực tức thì, đổi lại là thêm một truy vấn nhỏ cho mỗi yêu cầu.
5. **Giữ script database đơn giản** cho người mới: chỉ hai file, chạy lại được nhiều lần.
6. **Tách phần mở rộng thành các bước nhỏ**, mỗi bước đều chạy và kiểm tra được trước khi sang bước sau.

### Hướng phát triển tiếp theo

Xem danh sách các điểm chưa hỗ trợ ở mục 7 của [`FUNCTIONAL_SPECIFICATION.md`](FUNCTIONAL_SPECIFICATION.md): quên mật khẩu, xuất báo cáo, giao dịch định kỳ, đa tiền tệ, kiểm thử tự động và giao diện đa ngôn ngữ.
