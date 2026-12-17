# Sơ đồ thực thể - quan hệ (ERD) – SpendWise

Tài liệu mô tả cơ sở dữ liệu `spendwise` (MySQL 8, InnoDB, `utf8mb4`) gồm **11 bảng**. Nội dung lấy từ [`database/SpendWise_01_Schema.sql`](../database/SpendWise_01_Schema.sql); khi đổi schema, hãy cập nhật cả file này.

- [1. Sơ đồ tổng quan](#1-sơ-đồ-tổng-quan)
- [2. Sơ đồ chi tiết](#2-sơ-đồ-chi-tiết)
- [3. Quan hệ giữa các bảng](#3-quan-hệ-giữa-các-bảng)
- [4. Mô tả từng bảng](#4-mô-tả-từng-bảng)
- [5. Quy tắc do ứng dụng kiểm tra](#5-quy-tắc-do-ứng-dụng-kiểm-tra)

## 1. Sơ đồ tổng quan

```mermaid
erDiagram
    direction LR
    users ||--o{ transactions : "ghi nhận"
    users ||--o{ budgets : "đặt"
    users ||--o{ sms_scan_usage : "quét SMS"
    users ||--o{ chat_usage : "nhắn trợ lý"
    users ||--o| password_resets : "đặt lại mật khẩu"
    categories ||--o{ transactions : "phân loại"
    categories ||--o{ budgets : "giới hạn chi"
    categories ||--o{ suggested_plan_items : "được gợi ý"
    suggested_income_ranges ||--o{ suggested_plans : "gồm"
    suggested_plans ||--o{ suggested_plan_items : "gồm"
    email_verifications
```

**Cách đọc:** `||` là đúng một, `o|` là không hoặc một, `o{` là không hoặc nhiều. Ví dụ, một người dùng có không hoặc nhiều giao dịch, và mỗi giao dịch thuộc đúng một người dùng.

`email_verifications` đứng riêng vì nó giữ các đăng ký **chưa** trở thành tài khoản, nên chưa có `users.id` để tham chiếu.

## 2. Sơ đồ chi tiết

`PK` là khóa chính, `FK` là khóa ngoại, `UK` là cột thuộc một khóa duy nhất (có thể gồm nhiều cột, xem [mục 4](#4-mô-tả-từng-bảng)).

### 2.1. Tài khoản và lượt dùng AI

```mermaid
erDiagram
    users {
        int id PK
        varchar username UK
        varchar email UK
        varchar password_hash
        enum role "user, admin"
        enum status "active, disabled"
        timestamp created_at
        timestamp updated_at
    }
    email_verifications {
        varchar email PK
        varchar username
        varchar password_hash
        char code_hash
        tinyint attempts
        datetime expires_at
        datetime last_sent_at
        timestamp created_at
    }
    password_resets {
        int user_id PK, FK
        char code_hash
        tinyint attempts
        datetime expires_at
        datetime last_sent_at
        int sent_count
        datetime count_started_at
    }
    sms_scan_usage {
        int user_id PK, FK
        date usage_date PK
        int scans
    }
    chat_usage {
        int user_id PK, FK
        date usage_date PK
        int messages
    }
    users ||--o| password_resets : "đặt lại mật khẩu"
    users ||--o{ sms_scan_usage : "quét SMS"
    users ||--o{ chat_usage : "nhắn trợ lý"
```

### 2.2. Giao dịch và ngân sách

```mermaid
erDiagram
    users {
        int id PK
    }
    categories {
        int id PK
        varchar name UK
        enum type UK "income, expense"
        tinyint is_active
        timestamp created_at
        timestamp updated_at
    }
    transactions {
        int id PK
        int user_id FK, UK
        int category_id FK
        enum type "income, expense"
        decimal amount
        varchar description "null"
        date transaction_date
        datetime sms_datetime "null"
        char source_fingerprint UK "null"
        timestamp created_at
        timestamp updated_at
    }
    budgets {
        int id PK
        int user_id FK, UK
        int category_id FK, UK
        decimal amount
        tinyint budget_month UK
        smallint budget_year UK
        timestamp created_at
    }
    users ||--o{ transactions : "ghi nhận"
    users ||--o{ budgets : "đặt"
    categories ||--o{ transactions : "phân loại"
    categories ||--o{ budgets : "giới hạn chi"
```

### 2.3. Ngân sách gợi ý

```mermaid
erDiagram
    suggested_income_ranges {
        int id PK
        varchar name UK
        decimal min_income
        decimal max_income "null"
        tinyint is_active
        timestamp created_at
        timestamp updated_at
    }
    suggested_plans {
        int id PK
        int range_id FK, UK
        varchar name UK
        varchar description "null"
        tinyint is_active
        timestamp created_at
        timestamp updated_at
    }
    suggested_plan_items {
        int id PK
        int plan_id FK, UK
        int category_id FK, UK
        decimal amount
    }
    categories {
        int id PK
    }
    suggested_income_ranges ||--o{ suggested_plans : "gồm"
    suggested_plans ||--o{ suggested_plan_items : "gồm"
    categories ||--o{ suggested_plan_items : "được gợi ý"
```

Khi user nhập một gói, số tiền được **sao chép** sang `budgets`. Hai phần không có khóa ngoại với nhau, nên admin sửa hoặc xóa gói không ảnh hưởng ngân sách đã nhập.

## 3. Quan hệ giữa các bảng

| Bảng cha | Bảng con | Khóa ngoại | Kiểu | Khi xóa bản ghi cha |
|---|---|---|:---:|---|
| `users` | `transactions` | `user_id` | 1 – n | Xóa theo (`CASCADE`) |
| `users` | `budgets` | `user_id` | 1 – n | Xóa theo |
| `users` | `sms_scan_usage` | `user_id` | 1 – n | Xóa theo |
| `users` | `chat_usage` | `user_id` | 1 – n | Xóa theo |
| `users` | `password_resets` | `user_id` | 1 – 0..1 | Xóa theo |
| `categories` | `transactions` | `category_id` | 1 – n | **Bị chặn** nếu còn giao dịch |
| `categories` | `budgets` | `category_id` | 1 – n | **Bị chặn** nếu còn ngân sách |
| `categories` | `suggested_plan_items` | `category_id` | 1 – n | Xóa theo |
| `suggested_income_ranges` | `suggested_plans` | `range_id` | 1 – n | Xóa theo |
| `suggested_plans` | `suggested_plan_items` | `plan_id` | 1 – n | Xóa theo |

Ứng dụng chỉ khóa tài khoản (`status = 'disabled'`), không có chức năng xóa người dùng.

## 4. Mô tả từng bảng

Trừ khi ghi "cho phép null", mọi cột đều bắt buộc. Cột `created_at` và `updated_at` do MySQL tự điền nên không nhắc lại.

### 4.1. `users` – Tài khoản

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | INT, tự tăng | Khóa chính. |
| `username` | VARCHAR(50) | Tên đăng nhập, duy nhất. |
| `email` | VARCHAR(100) | Dùng để đăng nhập, duy nhất. |
| `password_hash` | VARCHAR(255) | Mật khẩu băm bằng bcrypt. |
| `role` | ENUM | `user` (mặc định) hoặc `admin`. |
| `status` | ENUM | `active` (mặc định) hoặc `disabled`. |

### 4.2. `email_verifications` – Đăng ký chờ xác minh

Bản ghi bị xóa khi tài khoản được tạo. Mỗi email có tối đa một đăng ký đang chờ.

| Cột | Kiểu | Mô tả |
|---|---|---|
| `email` | VARCHAR(100) | Khóa chính. |
| `username`, `password_hash` | VARCHAR(50), VARCHAR(255) | Thông tin sẽ chuyển sang `users`. |
| `code_hash` | CHAR(64) | Mã 6 số, băm HMAC-SHA256. |
| `attempts` | TINYINT | Số lần nhập sai. |
| `expires_at` | DATETIME | Thời điểm mã hết hạn. |
| `last_sent_at` | DATETIME | Lần gửi mã gần nhất, dùng để giới hạn tần suất gửi lại. |

### 4.3. `password_resets` – Yêu cầu đặt lại mật khẩu

Mỗi tài khoản có tối đa một bản ghi. Bản ghi bị xóa khi đổi mật khẩu thành công.

| Cột | Kiểu | Mô tả |
|---|---|---|
| `user_id` | INT | Khóa chính, đồng thời là khóa ngoại tới `users`. |
| `code_hash` | CHAR(64) | Mã 6 số, băm HMAC-SHA256. |
| `attempts` | TINYINT | Số lần đã thử mã. |
| `expires_at`, `last_sent_at` | DATETIME | Thời điểm hết hạn và lần gửi gần nhất. |
| `sent_count` | INT | Số mã đã gửi trong cửa sổ 24 giờ hiện tại. |
| `count_started_at` | DATETIME | Thời điểm bắt đầu cửa sổ 24 giờ. |

### 4.4. `categories` – Danh mục

Dùng chung cho mọi người dùng, do admin quản lý.

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | INT, tự tăng | Khóa chính. |
| `name` | VARCHAR(50) | Tên danh mục. |
| `type` | ENUM | `income` hoặc `expense`. |
| `is_active` | TINYINT(1) | `0` là đã ẩn: không chọn được khi tạo mới, dữ liệu cũ vẫn giữ. |

**Duy nhất:** (`name`, `type`).

### 4.5. `transactions` – Giao dịch

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | INT, tự tăng | Khóa chính. |
| `user_id` | INT | Chủ giao dịch. |
| `category_id` | INT | Danh mục. |
| `type` | ENUM | `income` hoặc `expense`. |
| `amount` | DECIMAL(12,2) | Số tiền, lớn hơn 0. |
| `description` | VARCHAR(255) | Mô tả, cho phép null. |
| `transaction_date` | DATE | Ngày giao dịch. |
| `sms_datetime` | DATETIME | Giờ ghi trên tin nhắn SMS, cho phép null. |
| `source_fingerprint` | CHAR(64) | Mã băm nhận diện tin nhắn SMS, cho phép null. Giao dịch nhập tay để null. |

- **Duy nhất:** (`user_id`, `source_fingerprint`), để một tin nhắn không bao giờ lưu hai lần. Các giá trị null không bị coi là trùng nhau.
- **Chỉ mục:** (`user_id`, `transaction_date`) và (`category_id`).

### 4.6. `budgets` – Ngân sách tháng

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | INT, tự tăng | Khóa chính. |
| `user_id` | INT | Chủ ngân sách. |
| `category_id` | INT | Danh mục chi. |
| `amount` | DECIMAL(12,2) | Hạn mức, lớn hơn 0. |
| `budget_month` | TINYINT | Tháng, từ 1 đến 12. |
| `budget_year` | SMALLINT | Năm. |

- **Duy nhất:** (`user_id`, `category_id`, `budget_month`, `budget_year`).
- Số đã chi và trạng thái **không được lưu**, mà tính từ `transactions` mỗi lần xem.

### 4.7. `sms_scan_usage` và `chat_usage` – Lượt dùng AI mỗi ngày

| Cột | Kiểu | Mô tả |
|---|---|---|
| `user_id` | INT | Khóa ngoại tới `users`. |
| `usage_date` | DATE | Ngày sử dụng. |
| `scans` hoặc `messages` | INT | Số ảnh đã quét, hoặc số tin nhắn đã gửi trợ lý. |

**Khóa chính:** (`user_id`, `usage_date`). Ảnh SMS và nội dung chat không được lưu.

### 4.8. `suggested_income_ranges` – Khoảng thu nhập

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | INT, tự tăng | Khóa chính. |
| `name` | VARCHAR(100) | Tên khoảng, duy nhất. |
| `min_income` | DECIMAL(15,2) | Thu nhập tối thiểu (tính cả giá trị này), từ 0 trở lên. |
| `max_income` | DECIMAL(15,2) | Thu nhập tối đa (không tính giá trị này), phải lớn hơn `min_income`. Null là không giới hạn. |
| `is_active` | TINYINT(1) | `0` là đã ẩn với user. |

### 4.9. `suggested_plans` – Gói ngân sách gợi ý

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | INT, tự tăng | Khóa chính. |
| `range_id` | INT | Khoảng thu nhập chứa gói. |
| `name` | VARCHAR(100) | Tên gói. |
| `description` | VARCHAR(255) | Mô tả, cho phép null. |
| `is_active` | TINYINT(1) | `0` là đã ẩn với user. |

**Duy nhất:** (`range_id`, `name`).

### 4.10. `suggested_plan_items` – Mục trong gói

| Cột | Kiểu | Mô tả |
|---|---|---|
| `id` | INT, tự tăng | Khóa chính. |
| `plan_id` | INT | Gói chứa mục này. |
| `category_id` | INT | Danh mục chi. |
| `amount` | DECIMAL(12,2) | Số tiền gợi ý mỗi tháng, lớn hơn 0. |

**Duy nhất:** (`plan_id`, `category_id`).

## 5. Quy tắc do ứng dụng kiểm tra

Database không tự chặn được các trường hợp sau, nên khi sửa dữ liệu trực tiếp bằng SQL cần tự bảo đảm:

- `transactions.type` phải trùng với `categories.type` của danh mục được chọn.
- `budgets` và `suggested_plan_items` chỉ dùng danh mục loại `expense`.
- Danh mục đã ẩn không dùng được cho giao dịch hoặc ngân sách mới.
- Các khoảng thu nhập không được chồng lấn nhau.
- `budget_year` nằm trong khoảng 2000 đến 2100.
- Hệ thống luôn còn ít nhất một admin đang hoạt động.
