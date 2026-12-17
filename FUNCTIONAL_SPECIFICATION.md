# Đặc tả chức năng – SpendWise

Tài liệu này mô tả **hệ thống SpendWise làm được những gì**: các nhóm người dùng, từng chức năng, quy tắc nghiệp vụ, quy tắc kiểm tra dữ liệu, phân quyền và giao diện API. Tài liệu phản ánh đúng mã nguồn hiện tại của dự án.

## Mục lục

1. [Giới thiệu](#1-giới-thiệu)
2. [Đối tượng sử dụng và phân quyền](#2-đối-tượng-sử-dụng-và-phân-quyền)
3. [Đặc tả chức năng](#3-đặc-tả-chức-năng)
4. [Mô hình dữ liệu](#4-mô-hình-dữ-liệu)
5. [Danh sách API](#5-danh-sách-api)
6. [Yêu cầu phi chức năng](#6-yêu-cầu-phi-chức-năng)
7. [Giới hạn và phạm vi chưa hỗ trợ](#7-giới-hạn-và-phạm-vi-chưa-hỗ-trợ)

---

## 1. Giới thiệu

### 1.1. Mục đích

SpendWise giúp cá nhân kiểm soát tài chính hằng ngày: ghi nhận thu nhập và chi tiêu, đặt hạn mức chi theo danh mục mỗi tháng, theo dõi mức độ sử dụng hạn mức và xem báo cáo trực quan. Hệ thống cũng cung cấp khu vực quản trị để quản lý người dùng, danh mục và các gói ngân sách gợi ý.

### 1.2. Phạm vi

Hệ thống là ứng dụng web gồm giao diện React, API Express và cơ sở dữ liệu MySQL. Toàn bộ số tiền hiển thị theo định dạng Việt Nam (ví dụ `2.500.000 ₫`) và ngày theo định dạng `vi-VN`. Hệ thống dùng **một loại tiền duy nhất** và không quy đổi ngoại tệ.

### 1.3. Thuật ngữ

| Thuật ngữ | Ý nghĩa |
|---|---|
| Giao dịch | Một khoản thu (`income`) hoặc chi (`expense`) có số tiền, danh mục, ngày và mô tả. |
| Danh mục | Nhóm phân loại giao dịch. Mỗi danh mục thuộc đúng một loại: thu hoặc chi. |
| Ngân sách | Hạn mức chi của một người dùng cho một danh mục chi trong một tháng cụ thể. |
| Khoảng thu nhập | Một khoảng thu nhập hằng tháng do admin định nghĩa, ví dụ "10 - 20 triệu". |
| Gói ngân sách gợi ý | Bộ số tiền gợi ý cho từng danh mục chi, thuộc một khoảng thu nhập. |
| Fingerprint | Chuỗi băm SHA-256 nhận diện một tin nhắn SMS, dùng để chặn nhập trùng. |

---

## 2. Đối tượng sử dụng và phân quyền

### 2.1. Các vai trò

| Vai trò | Mô tả |
|---|---|
| Khách (chưa đăng nhập) | Chỉ đăng ký, xác minh email và đăng nhập. |
| Người dùng (`user`) | Quản lý tài chính cá nhân: giao dịch, ngân sách, báo cáo, hồ sơ. |
| Quản trị viên (`admin`) | Quản lý hệ thống: người dùng, danh mục, ngân sách gợi ý. Không dùng các trang tài chính cá nhân. |

Đăng ký trên web luôn tạo tài khoản `user`. Tài khoản `admin` chỉ được tạo bằng script `npm run create-admin` hoặc do một admin khác đổi vai trò.

### 2.2. Ma trận phân quyền

| Chức năng | Khách | User | Admin |
|---|:---:|:---:|:---:|
| Đăng ký, xác minh email, đăng nhập, quên mật khẩu | ✓ | | |
| Xem và sửa hồ sơ, đổi mật khẩu | | ✓ | ✓ |
| Giao dịch, nhập SMS | | ✓ | |
| Ngân sách và ngân sách gợi ý (xem, nhập) | | ✓ | |
| Dashboard, báo cáo | | ✓ | |
| Trợ lý chat | | ✓ | |
| Thống kê hệ thống | | | ✓ |
| Quản lý người dùng | | | ✓ |
| Quản lý danh mục | | | ✓ |
| Quản lý ngân sách gợi ý | | | ✓ |

Khi một vai trò truy cập nhóm chức năng không thuộc quyền của mình, API trả về lỗi `403`. Trên giao diện, `ProtectedRoute` chuyển hướng: admin về `/admin`, user về `/dashboard`.

### 2.3. Cách xác thực mỗi yêu cầu

- Sau khi đăng nhập, server cấp một **JWT** chứa `id` và `role`, thời hạn mặc định 1 ngày (`JWT_EXPIRES_IN`).
- Với **mỗi** yêu cầu, server kiểm tra token rồi **đọc lại tài khoản trong database**. Vì vậy khi admin khóa tài khoản hoặc đổi vai trò, thay đổi có hiệu lực ngay, không phải đợi token hết hạn.
- Nếu server trả `401` (token sai, hết hạn hoặc tài khoản bị khóa), giao diện xóa token và đưa người dùng về trang đăng nhập.

---

## 3. Đặc tả chức năng

Mã chức năng có dạng `FR-<nhóm>-<số>`. Các thông báo lỗi trong hệ thống hiện bằng tiếng Anh.

### 3.1. Xác thực và tài khoản (AUTH)

#### FR-AUTH-01. Đăng ký (bước 1: gửi mã xác minh)

- Người dùng nhập **tên đăng nhập, email, mật khẩu**.
- Hệ thống kiểm tra dữ liệu, từ chối nếu email hoặc tên đăng nhập đã tồn tại (`409`), sau đó lưu thông tin đăng ký ở trạng thái **chờ xác minh** và gửi email chứa mã 6 chữ số.
- **Chưa có tài khoản nào được tạo** ở bước này.

| Trường | Quy tắc |
|---|---|
| Tên đăng nhập | Bắt buộc, bỏ khoảng trắng hai đầu, từ 3 đến 50 ký tự, không trùng. |
| Email | Bắt buộc, đúng định dạng, chuyển về chữ thường, tối đa 100 ký tự, không trùng. |
| Mật khẩu | Bắt buộc, tối thiểu 8 ký tự, tối đa 72 byte (giới hạn của bcrypt). |

#### FR-AUTH-02. Xác minh email (bước 2: tạo tài khoản)

- Người dùng nhập email và mã 6 chữ số. Nếu đúng, tài khoản `user` được tạo (`201`) và có thể đăng nhập.
- Quy tắc về mã:
  - Mã có hiệu lực **10 phút**.
  - Nhập sai tối đa **5 lần**; vượt quá thì phải đăng ký lại.
  - Mã được lưu dưới dạng băm HMAC-SHA256, so sánh theo cách chống tấn công đo thời gian.
  - Nếu trong lúc chờ có người khác lấy mất email hoặc tên đăng nhập, việc đăng ký bị từ chối (`409`).

#### FR-AUTH-03. Gửi lại mã

- Có thể gửi lại mã mới cho đăng ký đang chờ, nhưng phải cách lần gửi trước ít nhất **60 giây** (`429` nếu quá sớm). Mã cũ bị thay thế.
- Nếu không có đăng ký nào đang chờ cho email đó, hệ thống trả `404` và yêu cầu đăng ký lại.

#### FR-AUTH-04. Gửi email

- Gửi qua SMTP (cấu hình trong `.env`).
- Khi **không** cấu hình `SMTP_HOST` và không ở môi trường production, nội dung email được in ra console của server để phát triển. Ở production, thiếu SMTP là lỗi.
- Nếu gửi email thất bại, API trả `502`.

#### FR-AUTH-05. Đăng nhập

- Nhập email và mật khẩu. Thành công trả về `token` và thông tin người dùng (`id`, `username`, `email`, `role`).
- Sai email hoặc sai mật khẩu đều trả cùng một thông báo `401` ("Invalid email or password") để không lộ email nào tồn tại.
- Tài khoản bị khóa nhận `403`.
- Sau đăng nhập: admin vào `/admin`, user vào `/dashboard`.

#### FR-AUTH-06. Đăng xuất và duy trì phiên

- Token lưu trong `localStorage`. Khi mở lại trang, hệ thống gọi `GET /auth/me` để khôi phục phiên. Đăng xuất xóa token.

#### FR-AUTH-07. Hồ sơ cá nhân (user và admin)

- Xem thông tin: tên đăng nhập, email, ngày tham gia.
- **Cập nhật** tên đăng nhập và email theo cùng quy tắc ở FR-AUTH-01; không được trùng với tài khoản khác (`409`).
- **Đổi mật khẩu:** phải nhập đúng mật khẩu hiện tại, mật khẩu mới phải khác mật khẩu cũ và đạt quy tắc mật khẩu. Sai mật khẩu hiện tại trả `400` (không phải `401`, để không làm người dùng bị đăng xuất nhầm).

#### FR-AUTH-08. Quên mật khẩu

- **Bước 1:** từ trang đăng nhập, bấm "Forgot password?" và nhập email. Hệ thống gửi mã 6 chữ số tới email đó.
- Kết quả trả về **luôn giống nhau** dù email có tài khoản hay không. Tài khoản không tồn tại hoặc đã bị khóa thì không có email nào được gửi.
- **Bước 2:** nhập mã, mật khẩu mới và xác nhận mật khẩu. Mật khẩu mới theo cùng quy tắc ở FR-AUTH-01.
- Mã hết hạn sau 10 phút, tối đa 5 lần nhập sai và chỉ dùng được một lần. Mã mới thay thế mã cũ.
- Mỗi tài khoản nhận mã cách nhau ít nhất 60 giây và tối đa 10 mã trong 24 giờ. Vượt giới hạn thì không gửi thêm email, kết quả trả về vẫn như trên.
- Mã sai, hết hạn hoặc hết lượt thử đều trả `400` với cùng một thông báo. Không gửi được email trả `502`.
- Áp dụng cho cả `user` và `admin`. Các phiên đang đăng nhập vẫn còn hiệu lực cho tới khi token hết hạn.

### 3.2. Danh mục (CAT)

#### FR-CAT-01. Xem danh mục (user)

- User chỉ nhận các danh mục **đang hoạt động**, dùng cho form giao dịch và ngân sách.
- Dữ liệu mẫu có 14 danh mục:
  - **Thu (5):** Salary, Business, Investment, Gift, Other Income.
  - **Chi (9):** Food, Transportation, Housing, Utilities, Shopping, Healthcare, Entertainment, Education, Other Expense.

#### FR-CAT-02. Quản lý danh mục (admin)

| Thao tác | Quy tắc |
|---|---|
| Thêm | Tên 1-50 ký tự; loại `income` hoặc `expense`; cặp (tên, loại) không được trùng (`409`). |
| Sửa tên | Tuân theo quy tắc tên và không trùng. |
| Đổi loại | Chỉ được khi danh mục **chưa** được giao dịch hay ngân sách nào dùng, vì giao dịch và ngân sách phải khớp loại với danh mục. |
| Ẩn hoặc hiện | Đặt `is_active`. Danh mục bị ẩn không xuất hiện cho user khi tạo mới, nhưng dữ liệu cũ vẫn giữ. |
| Xóa | Chỉ xóa được danh mục **chưa dùng**. Danh mục đã dùng phải ẩn thay vì xóa (`409`). |

### 3.3. Giao dịch (TXN)

#### FR-TXN-01. Thêm và sửa giao dịch

| Trường | Quy tắc |
|---|---|
| Loại (`type`) | `income` hoặc `expense`. |
| Số tiền (`amount`) | Số lớn hơn 0, tối đa 2 chữ số thập phân. |
| Danh mục (`category_id`) | Phải tồn tại, **cùng loại** với giao dịch và đang hoạt động. |
| Ngày (`transaction_date`) | Định dạng `YYYY-MM-DD` và là ngày có thật trong lịch. |
| Mô tả | Không bắt buộc, tối đa 255 ký tự. |

- Khi **sửa**, giao dịch được giữ danh mục hiện tại ngay cả khi admin đã ẩn danh mục đó. Đổi sang danh mục khác thì phải là danh mục đang hoạt động.
- Mỗi người dùng chỉ truy cập được giao dịch của chính mình; giao dịch người khác trả `404`.

#### FR-TXN-02. Xóa giao dịch

- Xóa một giao dịch của chính mình (`404` nếu không tồn tại).

#### FR-TXN-03. Xem danh sách, tìm kiếm, lọc, sắp xếp, phân trang

| Tham số | Ý nghĩa |
|---|---|
| `type` | Lọc theo `income` hoặc `expense`. |
| `categoryId` | Lọc theo danh mục. |
| `startDate`, `endDate` | Lọc theo khoảng ngày; ngày bắt đầu không được sau ngày kết thúc. |
| `search` | Tìm theo mô tả hoặc tên danh mục, tối đa 100 ký tự. |
| `sortBy`, `sortOrder` | Sắp xếp theo `date` (mặc định) hoặc `amount`; `asc` hoặc `desc` (mặc định `desc`). |
| `limit`, `offset` | Phân trang. `limit` mặc định 20, tối đa 100. Trang Transactions trên giao diện hiển thị 10 giao dịch mỗi trang. |

#### FR-TXN-04. Nhập giao dịch từ ảnh SMS

Luồng gồm hai bước: **quét** (AI đề xuất) và **xác nhận** (người dùng duyệt rồi mới lưu).

**Bước 1 – Quét (`POST /transactions/import/scan`)**

- Trước khi quét, người dùng phải **tích ô đồng ý**: ảnh được gửi tới dịch vụ AI của Google (gói miễn phí, có thể được dùng để cải thiện sản phẩm của Google); người dùng nên che số tài khoản và số dư; SpendWise không lưu ảnh.
- Người dùng tải lên **1 đến 5 ảnh** chụp tin nhắn ngân hàng hoặc ví điện tử, định dạng JPG, PNG hoặc WebP, mỗi ảnh tối đa khoảng 3 MB.
- Server gửi từng ảnh đến Google Gemini kèm danh sách danh mục hiện có để AI gợi ý danh mục. Nội dung chữ trong ảnh được coi là **dữ liệu, không phải lệnh**.
- Kết quả của AI **không được tin tưởng**, mà được kiểm tra lại: loại giao dịch hợp lệ, số tiền lớn hơn 0 và nhỏ hơn 10^10, ngày không ở tương lai và không quá 5 năm trước, giờ đúng định dạng `HH:mm`, danh mục phải cùng loại. Mô tả bị cắt tối đa 255 ký tự. Giá trị không hợp lệ được bỏ trống để người dùng tự điền.
- Trên giao diện, mỗi dòng đề xuất có thể **sửa** loại, số tiền, ngày, danh mục và mô tả trước khi lưu. Mỗi giao dịch được gán trạng thái:

| Trạng thái | Ý nghĩa |
|---|---|
| `new` | Chưa có giao dịch tương tự. |
| `duplicate` | Chính tin nhắn này (cùng loại, số tiền, ngày và giờ) đã được lưu trước đó. |
| `possible_duplicate` | Đã có giao dịch cùng loại, số tiền, ngày, nhưng giờ chưa rõ hoặc khác. Cần người dùng cân nhắc. |

- Hai ảnh chụp chồng nhau chứa cùng một tin nhắn chỉ tạo một dòng.
- **Giới hạn mỗi ngày:** mặc định 10 ảnh cho mỗi người dùng (`SMS_SCAN_DAILY_LIMIT`), vì hạn mức miễn phí của Gemini dùng chung cho toàn hệ thống. Vượt giới hạn trả `429`. Số lượt được trừ trước khi gọi AI (để các yêu cầu song song không vượt giới hạn) và **hoàn lại** nếu AI lỗi.
- Thiếu `GEMINI_API_KEY` trả `503`; AI không phản hồi hoặc trả dữ liệu không đọc được trả `502`.
- Phản hồi gồm danh sách giao dịch nháp, tóm tắt số lượng theo trạng thái và số lượt quét còn lại hôm nay.

**Bước 2 – Xác nhận (`POST /transactions/import/confirm`)**

- Người dùng xem, chỉnh sửa và chọn các dòng muốn thêm (tối đa 50 giao dịch mỗi lần).
- Mỗi dòng phải qua **đúng các quy tắc như thêm giao dịch thủ công** (FR-TXN-01).
- Fingerprint được **tính lại ở server** từ thông tin SMS gốc (loại, số tiền, ngày, giờ của tin nhắn), không lấy từ dữ liệu client đã chỉnh sửa. Khóa duy nhất `(user_id, source_fingerprint)` trong database đảm bảo cùng một tin nhắn không bao giờ lưu hai lần, kể cả khi bấm hai lần hoặc gửi hai yêu cầu cùng lúc.
- Kết quả trả về số giao dịch đã tạo và số giao dịch bị bỏ qua vì trùng.

### 3.4. Ngân sách (BUD)

#### FR-BUD-01. Tạo, sửa, xóa ngân sách

| Trường | Quy tắc |
|---|---|
| Danh mục | Phải là danh mục **chi tiêu** đang hoạt động. |
| Số tiền | Lớn hơn 0, tối đa 2 chữ số thập phân. |
| Tháng | Từ 1 đến 12. |
| Năm | Từ 2000 đến 2100. |

- Mỗi người dùng chỉ có **một** ngân sách cho mỗi cặp (danh mục, tháng, năm). Tạo hoặc sửa gây trùng trả `409`.
- Khi sửa, ngân sách giữ được danh mục hiện tại dù danh mục đó đã bị ẩn.

#### FR-BUD-02. Theo dõi tiến độ

Với mỗi ngân sách, hệ thống tính từ các giao dịch chi của đúng danh mục và tháng đó:

| Trường | Cách tính |
|---|---|
| `spent_amount` | Tổng chi của danh mục trong tháng. |
| `remaining_amount` | `amount − spent_amount` (có thể âm khi vượt). |
| `usage_percentage` | `spent_amount / amount × 100`, làm tròn 2 chữ số. |
| `status` | `exceeded` nếu đã chi **nhiều hơn** hạn mức; `warning` nếu đã dùng từ **80%** trở lên; còn lại `within_limit`. |

Có thể lọc danh sách ngân sách theo tháng và năm.

### 3.5. Ngân sách gợi ý (SUG)

#### FR-SUG-01. Xem gói gợi ý (user)

- Danh sách theo cấu trúc **khoảng thu nhập → gói → các mục (danh mục + số tiền)**, kèm tổng tiền của từng gói.
- User chỉ thấy phần đang hoạt động: khoảng, gói và danh mục bị ẩn sẽ không hiện; gói không còn mục nào để nhập cũng bị ẩn; khoảng không còn gói nào cũng bị ẩn.
- Giao diện cho phép chọn khoảng thu nhập của mình để xem các gói tương ứng.

#### FR-SUG-02. Nhập gói vào ngân sách (user)

- Chọn một gói, tháng, năm và chế độ xử lý khi ngân sách đã tồn tại:
  - `skip` (mặc định): giữ nguyên ngân sách đã có, chỉ thêm mục còn thiếu.
  - `overwrite`: ghi đè số tiền của ngân sách đã có.
- Danh mục đã bị admin ẩn sau đó sẽ không được nhập. Nếu gói không còn mục nào nhập được, hệ thống từ chối.
- Kết quả cho biết số ngân sách đã tạo mới (`created`), đã ghi đè (`updated`) và đã bỏ qua (`skipped`).

#### FR-SUG-03. Quản lý khoảng thu nhập và gói (admin)

| Đối tượng | Quy tắc |
|---|---|
| Khoảng thu nhập | Tên 1-100 ký tự, không trùng. Thu nhập tối thiểu từ 0; thu nhập tối đa (nếu có) phải lớn hơn tối thiểu; để trống tối đa nghĩa là không giới hạn trên. Khoảng được hiểu là `[min, max)`: **các khoảng không được chồng lấn** (`409`). |
| Gói | Thuộc một khoảng; tên 1-100 ký tự, không trùng trong cùng khoảng; mô tả tối đa 255 ký tự. |
| Mục của gói | Từ 1 đến 30 mục; mỗi danh mục xuất hiện một lần; chỉ dùng danh mục **chi tiêu** đang hoạt động; số tiền lớn hơn 0, tối đa 2 chữ số thập phân và không vượt 9.999.999.999,99. |
| Trạng thái | Khoảng và gói có thể được ẩn (`is_active`). |
| Xóa | Xóa khoảng sẽ xóa luôn các gói và mục thuộc khoảng đó. Xóa gói xóa các mục của gói. |

Dữ liệu mẫu có 4 khoảng (Dưới 10 triệu, 10-20 triệu, 20-40 triệu, trên 40 triệu) với 5 gói.

### 3.6. Bảng điều khiển (DSH)

#### FR-DSH-01. Dashboard của user

| Thông tin | Cách tính |
|---|---|
| Tổng thu tháng này | Tổng giao dịch thu trong tháng hiện tại. |
| Tổng chi tháng này | Tổng giao dịch chi trong tháng hiện tại. |
| Chênh lệch tháng | Thu trừ chi của tháng hiện tại. |
| Số dư hiện tại | Tổng thu trừ tổng chi của **mọi** giao dịch có ngày không sau hôm nay (giao dịch ghi trước cho tương lai chưa tính). |
| Giao dịch gần đây | 5 giao dịch mới nhất. |
| Xu hướng 6 tháng | Thu và chi của 6 tháng gần nhất, tháng không có giao dịch hiển thị 0. |

### 3.7. Báo cáo (RPT)

#### FR-RPT-01. Báo cáo theo kỳ

- Kỳ báo cáo: **tháng này** (mặc định), tháng trước, 3 tháng gần nhất, 6 tháng gần nhất, năm nay, năm trước, hoặc **tùy chọn** từ ngày đến ngày.
- Ràng buộc: phải có cả ngày bắt đầu và kết thúc, ngày bắt đầu không sau ngày kết thúc, kỳ dài tối đa **24 tháng**.
- Nội dung báo cáo:

| Mục | Mô tả |
|---|---|
| Tóm tắt | Tổng thu, tổng chi, chênh lệch, số giao dịch thu, chi và tổng số giao dịch. |
| Tỷ lệ tiết kiệm | `(thu − chi) / thu × 100`; để trống nếu kỳ đó không có thu nhập. |
| Theo tháng | Mỗi tháng trong kỳ một cột thu, chi, chênh lệch (tháng không có dữ liệu là 0). |
| Theo ngày | Thu, chi từng ngày và **lũy kế**; chỉ vẽ đến hôm nay hoặc giao dịch cuối cùng, để phần còn lại của tháng hiện tại không bị vẽ phẳng. |
| Theo thứ trong tuần | Chi tiêu **trung bình** mỗi thứ (ngày không chi tiêu tính là 0). |
| Theo danh mục | Tổng tiền, số giao dịch và **tỷ trọng %** của từng danh mục, tách riêng thu và chi. |

#### FR-RPT-02. Biểu đồ

Trang báo cáo có 5 biểu đồ: cột theo danh mục, vòng (donut) tỷ trọng danh mục, cột thu chi theo tháng, đường lũy kế, và cột chi trung bình theo thứ. Có chế độ **xem dạng bảng** thay cho biểu đồ. Trang báo cáo được nạp theo kiểu lazy-load để giảm thời gian tải ban đầu.

### 3.8. Trợ lý chat (CHAT)

#### FR-CHAT-01. Hỏi đáp về tài chính cá nhân

- Nút chat ở góc phải dưới, chỉ hiện với vai trò `user`. Lần đầu dùng, người dùng phải **đồng ý** việc tin nhắn và số liệu liên quan được gửi tới dịch vụ AI của Google (gói miễn phí, có thể được dùng để cải thiện sản phẩm của Google).
- AI không truy cập database trực tiếp. Nó chỉ chọn một trong các hàm có sẵn, server chạy hàm đó và trả số liệu lại:

| Hàm | Dữ liệu |
|---|---|
| `get_report` | Tổng thu, chi theo kỳ, theo danh mục và theo tháng (tối đa 24 tháng). |
| `get_balance` | Số dư hiện tại. |
| `get_budgets` | Ngân sách của một tháng kèm tiến độ. |
| `list_transactions` | Tối đa 20 giao dịch theo bộ lọc. |
| `draft_transaction` | Tạo bản nháp giao dịch, **không lưu**. |

- Mọi hàm luôn dùng ID của người đang đăng nhập; AI không truyền được ID người dùng.
- Dưới câu trả lời có phần **số liệu gốc** mà server đã đọc, để người dùng đối chiếu.
- Trợ lý trả lời theo ngôn ngữ người dùng gõ, và từ chối nội dung ngoài tài chính cá nhân và SpendWise.

#### FR-CHAT-02. Thêm giao dịch bằng câu nói

- Ví dụ "Trưa nay ăn phở 50k" tạo một bản nháp (tối đa 5 bản nháp mỗi tin nhắn). Bản nháp được kiểm tra như dữ liệu quét SMS (FR-TXN-04); ngày hoặc danh mục không hợp lệ được bỏ trống.
- Người dùng sửa được bản nháp rồi bấm **Save** hoặc **Discard**. Khi lưu, giao dịch đi qua `POST /transactions` với đúng các quy tắc của FR-TXN-01.
- Trợ lý không sửa, không xóa giao dịch và không thay đổi ngân sách.

#### FR-CHAT-03. Giới hạn

- Mặc định 30 tin nhắn mỗi người dùng mỗi ngày (`CHAT_DAILY_LIMIT`). Vượt giới hạn trả `429`. Lượt được **hoàn lại** nếu AI lỗi.
- Thiếu `GEMINI_API_KEY` hoặc Gemini hết hạn mức trả `503`; AI không phản hồi hoặc không trả lời được trả `502`.
- Nội dung chat không lưu trên server, chỉ số lượt mỗi ngày được lưu. Trình duyệt gửi kèm tối đa 10 tin nhắn gần nhất để giữ ngữ cảnh.

### 3.9. Quản trị hệ thống (ADM)

#### FR-ADM-01. Thống kê hệ thống

Admin dashboard hiển thị: tổng số người dùng (đang hoạt động, bị khóa), số admin, tổng số giao dịch, tổng số danh mục (và số đang ẩn), cùng 5 người dùng đăng ký gần nhất.

#### FR-ADM-02. Quản lý người dùng

- Xem danh sách người dùng, có **tìm kiếm** (tối đa 100 ký tự), lọc theo **trạng thái** và **vai trò**, phân trang (20 người mỗi trang), kèm số liệu sử dụng.
- **Khóa hoặc mở khóa** tài khoản (`active` hoặc `disabled`). Người bị khóa không đăng nhập được và phiên hiện tại bị từ chối ngay ở yêu cầu kế tiếp.
- **Đổi vai trò** giữa `user` và `admin`.
- Ràng buộc an toàn:
  - Admin **không được thay đổi chính tài khoản của mình** (tránh tự khóa).
  - Luôn phải còn **ít nhất một admin đang hoạt động**: không được khóa hoặc hạ quyền admin cuối cùng (`409`).

#### FR-ADM-03. Quản lý danh mục và ngân sách gợi ý

Xem FR-CAT-02 và FR-SUG-03.

#### FR-ADM-04. Tạo admin đầu tiên

```bash
cd server
npm run create-admin -- <username> <email>
```

Script hỏi mật khẩu và xác nhận mật khẩu. Nếu email đã tồn tại, script **nâng quyền** tài khoản đó thành admin đang hoạt động. Nếu chưa có, script tạo tài khoản admin mới (kiểm tra tên đăng nhập trùng).

---

## 4. Mô hình dữ liệu

Cơ sở dữ liệu `spendwise` (MySQL 8, `utf8mb4`) gồm 11 bảng. Script tạo bảng: `database/SpendWise_01_Schema.sql`; dữ liệu mẫu: `database/SpendWise_02_Data.sql`.

| Bảng | Vai trò | Ràng buộc đáng chú ý |
|---|---|---|
| `users` | Tài khoản | `username` và `email` duy nhất; `role` (`user`/`admin`); `status` (`active`/`disabled`). |
| `email_verifications` | Đăng ký đang chờ xác minh | Khóa chính là `email`; lưu mã đã băm, số lần thử, thời điểm hết hạn và lần gửi cuối. |
| `password_resets` | Yêu cầu đặt lại mật khẩu | Khóa chính là `user_id` (xóa theo tài khoản); lưu mã đã băm, số lần thử, thời điểm hết hạn, lần gửi cuối và số mã đã gửi trong 24 giờ. |
| `categories` | Danh mục thu và chi | (`name`, `type`) duy nhất; `is_active`. |
| `transactions` | Giao dịch | `amount > 0`; khóa ngoại tới `users` (xóa theo) và `categories`; (`user_id`, `source_fingerprint`) duy nhất; có `sms_datetime` cho giao dịch nhập từ SMS. |
| `sms_scan_usage` | Số ảnh đã quét mỗi ngày | Khóa chính (`user_id`, `usage_date`). |
| `chat_usage` | Số tin nhắn gửi trợ lý mỗi ngày | Khóa chính (`user_id`, `usage_date`). |
| `budgets` | Ngân sách | `amount > 0`; tháng 1-12; (`user_id`, `category_id`, `budget_month`, `budget_year`) duy nhất. |
| `suggested_income_ranges` | Khoảng thu nhập gợi ý | Tên duy nhất; `min_income >= 0`; `max_income` null hoặc lớn hơn `min_income`. |
| `suggested_plans` | Gói ngân sách trong khoảng | (`range_id`, `name`) duy nhất; xóa khoảng thì xóa gói. |
| `suggested_plan_items` | Số tiền gợi ý từng danh mục | (`plan_id`, `category_id`) duy nhất; `amount > 0`. |

Quan hệ chính:

```text
users 1──* transactions *──1 categories
users 1──* budgets      *──1 categories
users 1──* sms_scan_usage
users 1──* chat_usage
users 1──0..1 password_resets
suggested_income_ranges 1──* suggested_plans 1──* suggested_plan_items *──1 categories
```

---

## 5. Danh sách API

Mọi endpoint có tiền tố `/api`. Phản hồi lỗi có dạng `{ "message": "..." }`.

### 5.1. Mã trạng thái thường gặp

| Mã | Ý nghĩa |
|---|---|
| `200`, `201` | Thành công, tạo mới thành công. |
| `400` | Dữ liệu không hợp lệ. |
| `401` | Thiếu, sai hoặc hết hạn token; hoặc tài khoản không còn hoạt động. |
| `403` | Không đủ quyền (sai vai trò, hoặc tài khoản bị khóa khi đăng nhập). |
| `404` | Không tìm thấy dữ liệu. |
| `409` | Xung đột: trùng dữ liệu hoặc vi phạm ràng buộc nghiệp vụ. |
| `429` | Quá giới hạn: gửi mã quá nhanh, nhập sai mã quá nhiều lần, hết lượt quét SMS hoặc lượt chat. |
| `502`, `503` | Lỗi dịch vụ ngoài (gửi email, Gemini) hoặc tính năng chưa được cấu hình. |

### 5.2. Xác thực (`/api/auth`)

| Phương thức | Đường dẫn | Mô tả | Quyền |
|---|---|---|---|
| POST | `/auth/register` | Bắt đầu đăng ký, gửi mã email. | Công khai |
| POST | `/auth/verify-email` | Xác minh mã, tạo tài khoản. | Công khai |
| POST | `/auth/resend-code` | Gửi lại mã. | Công khai |
| POST | `/auth/login` | Đăng nhập, nhận JWT. | Công khai |
| POST | `/auth/forgot-password` | Gửi mã đặt lại mật khẩu. | Công khai |
| POST | `/auth/reset-password` | Kiểm tra mã, đặt mật khẩu mới. | Công khai |
| GET | `/auth/me` | Thông tin tài khoản hiện tại. | Đã đăng nhập |

### 5.3. Hồ sơ (`/api/users`)

| Phương thức | Đường dẫn | Mô tả | Quyền |
|---|---|---|---|
| GET | `/users/me` | Xem hồ sơ. | `user`, `admin` |
| PUT | `/users/me` | Cập nhật tên đăng nhập, email. | `user`, `admin` |
| PUT | `/users/me/password` | Đổi mật khẩu. | `user`, `admin` |

### 5.4. Dữ liệu tài chính cá nhân (chỉ `user`)

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/categories` | Danh mục đang hoạt động. |
| GET | `/transactions` | Danh sách giao dịch (lọc, tìm, sắp xếp, phân trang). |
| GET | `/transactions/:id` | Chi tiết một giao dịch. |
| POST | `/transactions` | Thêm giao dịch. |
| PUT | `/transactions/:id` | Sửa giao dịch. |
| DELETE | `/transactions/:id` | Xóa giao dịch. |
| POST | `/transactions/import/scan` | Quét ảnh SMS, nhận giao dịch nháp. |
| POST | `/transactions/import/confirm` | Lưu các giao dịch đã duyệt. |
| GET | `/budgets` | Danh sách ngân sách (lọc `month`, `year`) kèm tiến độ. |
| GET | `/budgets/:id` | Chi tiết ngân sách. |
| POST | `/budgets` | Tạo ngân sách. |
| PUT | `/budgets/:id` | Sửa ngân sách. |
| DELETE | `/budgets/:id` | Xóa ngân sách. |
| GET | `/suggested-budgets` | Các gói gợi ý đang hoạt động. |
| POST | `/suggested-budgets/plans/:id/import` | Nhập gói vào ngân sách (`month`, `year`, `mode`). |
| GET | `/dashboard` | Dữ liệu bảng điều khiển. |
| GET | `/reports?startDate=&endDate=` | Dữ liệu báo cáo. |
| POST | `/chat` | Gửi tin nhắn cho trợ lý (`message`, `history`, `today`). |

### 5.5. Quản trị (`/api/admin`, chỉ `admin`)

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/admin/stats` | Thống kê hệ thống. |
| GET | `/admin/users` | Danh sách người dùng. |
| PATCH | `/admin/users/:id/status` | Khóa hoặc mở khóa. |
| PATCH | `/admin/users/:id/role` | Đổi vai trò. |
| GET | `/admin/categories` | Danh sách danh mục (cả đang ẩn). |
| POST | `/admin/categories` | Thêm danh mục. |
| PUT | `/admin/categories/:id` | Sửa danh mục. |
| PATCH | `/admin/categories/:id/status` | Ẩn hoặc hiện danh mục. |
| DELETE | `/admin/categories/:id` | Xóa danh mục chưa dùng. |
| GET | `/admin/suggested-budgets` | Toàn bộ khoảng thu nhập và gói. |
| POST | `/admin/suggested-budgets/ranges` | Thêm khoảng thu nhập. |
| PUT | `/admin/suggested-budgets/ranges/:id` | Sửa khoảng. |
| DELETE | `/admin/suggested-budgets/ranges/:id` | Xóa khoảng (kèm gói). |
| POST | `/admin/suggested-budgets/ranges/:rangeId/plans` | Thêm gói. |
| PUT | `/admin/suggested-budgets/plans/:id` | Sửa gói. |
| DELETE | `/admin/suggested-budgets/plans/:id` | Xóa gói. |

### 5.6. Hệ thống

| Phương thức | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/health` | Kiểm tra backend và kết nối database. |

---

## 6. Yêu cầu phi chức năng

### 6.1. Bảo mật

- Mật khẩu được băm bằng **bcrypt** (cost 10), không lưu dạng văn bản thường.
- Mã xác minh email được lưu dưới dạng **HMAC-SHA256**, có giới hạn thời gian, số lần thử và tần suất gửi.
- Token **JWT** được xác thực trên mọi yêu cầu cần đăng nhập; trạng thái và vai trò của tài khoản được đọc lại từ database mỗi lần.
- Phân quyền theo vai trò ở tầng route; dữ liệu cá nhân luôn truy vấn kèm `user_id` của người đang đăng nhập nên người dùng không xem được dữ liệu của nhau.
- Mọi câu lệnh SQL dùng tham số hóa (prepared statements).
- Dữ liệu từ AI được kiểm tra lại như dữ liệu không tin cậy; fingerprint được tính lại ở server.
- Thông báo đăng nhập sai không tiết lộ email có tồn tại hay không.
- Thông tin bí mật nằm trong `.env`, không đưa lên Git.

### 6.2. Toàn vẹn dữ liệu

- Ràng buộc `CHECK`, khóa ngoại và khóa duy nhất ở tầng database hỗ trợ cho việc kiểm tra ở tầng service (ví dụ số tiền phải lớn hơn 0, chống trùng ngân sách, chống nhập trùng SMS).
- Số tiền lưu dạng `DECIMAL`, không dùng số thực dấu phẩy động.
- Nếu một người dùng bị xóa trực tiếp trong database, giao dịch, ngân sách và lượt quét của người đó bị xóa theo (khóa ngoại `ON DELETE CASCADE`). Ứng dụng hiện chỉ khóa tài khoản chứ không xóa.

### 6.3. Hiệu năng và giới hạn

| Hạng mục | Giới hạn |
|---|---|
| Số giao dịch mỗi trang | Tối đa 100 (mặc định 20) |
| Kỳ báo cáo | Tối đa 24 tháng |
| Ảnh SMS mỗi lần quét | Tối đa 5, mỗi ảnh khoảng 3 MB |
| Lượt quét SMS mỗi ngày | Mặc định 10 ảnh mỗi người dùng |
| Giao dịch mỗi lần xác nhận nhập SMS | Tối đa 50 |
| Tin nhắn chat | Tối đa 1000 ký tự; mặc định 30 tin nhắn mỗi người dùng mỗi ngày |
| Thời gian xử lý một tin nhắn chat | Tối đa 60 giây, 5 lượt gọi AI |
| Số mục trong một gói ngân sách gợi ý | Tối đa 30 |
| Thời gian chờ một yêu cầu tới Gemini | 40 giây (timeout) |

### 6.4. Khả năng sử dụng

- Giao diện web responsive, có thanh điều hướng riêng theo vai trò.
- Tiền hiển thị theo định dạng Việt Nam, ngày theo `vi-VN`.
- Thông báo lỗi từ server hiển thị cho người dùng; các trang tải dữ liệu có trạng thái chờ và trạng thái rỗng.

### 6.5. Triển khai

- Frontend có thể triển khai lên Vercel (`client/vercel.json` chuyển mọi đường dẫn về `index.html` cho SPA).
- Backend kết nối MySQL cục bộ hoặc database cloud yêu cầu TLS (`DB_SSL=true`).

---

## 7. Giới hạn và phạm vi chưa hỗ trợ

Những điều dưới đây **chưa** có trong phiên bản hiện tại:

- Đa tiền tệ và quy đổi ngoại tệ.
- Giao dịch định kỳ (tự động lặp lại) và nhắc nhở.
- Xuất báo cáo ra PDF hoặc Excel; nhập giao dịch từ file CSV.
- Đăng nhập bằng tài khoản mạng xã hội, xác thực hai lớp.
- Chia sẻ ngân sách giữa nhiều người (ví gia đình).
- Giao diện đa ngôn ngữ (hiện giao diện và thông báo bằng tiếng Anh).
- Bộ kiểm thử tự động.
