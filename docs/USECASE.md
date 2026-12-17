# Đặc tả Use Case – SpendWise

Tài liệu mô tả **ai dùng hệ thống và làm được gì**. Quy tắc kiểm tra dữ liệu và API chi tiết nằm ở [`FUNCTIONAL_SPECIFICATION.md`](../FUNCTIONAL_SPECIFICATION.md); cấu trúc dữ liệu nằm ở [`ERD.md`](ERD.md).

- [1. Tác nhân](#1-tác-nhân)
- [2. Sơ đồ use case](#2-sơ-đồ-use-case)
- [3. Danh sách use case](#3-danh-sách-use-case)
- [4. Đặc tả: Tài khoản](#4-đặc-tả-tài-khoản)
- [5. Đặc tả: Tài chính cá nhân](#5-đặc-tả-tài-chính-cá-nhân)
- [6. Đặc tả: Quản trị](#6-đặc-tả-quản-trị)

## 1. Tác nhân

| Tác nhân | Loại | Mô tả |
|---|---|---|
| **Khách** | Chính | Người chưa đăng nhập. |
| **User** | Chính | Người dùng đã đăng nhập, quản lý tài chính của riêng mình. |
| **Admin** | Chính | Quản trị viên. Không dùng được các chức năng tài chính cá nhân. |
| **Dịch vụ email** | Phụ | Gửi mã xác minh và mã đặt lại mật khẩu (SMTP hoặc Brevo). |
| **Google Gemini** | Phụ | AI đọc ảnh SMS và trả lời trong trợ lý chat. |

User và Admin là hai vai trò **tách biệt**: Admin không kế thừa quyền của User.

## 2. Sơ đồ use case

Mermaid không có loại sơ đồ use case riêng nên các sơ đồ dưới đây dùng flowchart. Hình bầu dục là use case, hình chữ nhật là tác nhân. `include` là bước luôn xảy ra, `extend` là bước chỉ xảy ra khi cần.

### 2.1. Tài khoản

```mermaid
flowchart LR
    guest["Khách"]
    member["User / Admin"]
    mail["Dịch vụ email"]

    subgraph sys["SpendWise – Tài khoản"]
        uc01(["UC01 Đăng ký tài khoản"])
        uc01a(["Xác minh email bằng mã"])
        uc01b(["Gửi lại mã"])
        uc02(["UC02 Đăng nhập"])
        uc03(["UC03 Đặt lại mật khẩu đã quên"])
        uc04(["UC04 Đăng xuất"])
        uc05(["UC05 Xem và sửa hồ sơ"])
        uc06(["UC06 Đổi mật khẩu"])
    end

    guest --- uc01
    guest --- uc02
    guest --- uc03
    member --- uc04
    member --- uc05
    member --- uc06
    uc01 -. include .-> uc01a
    uc01b -. extend .-> uc01a
    uc01b -. extend .-> uc03
    uc01 --- mail
    uc01b --- mail
    uc03 --- mail
```

### 2.2. Tài chính cá nhân (User)

```mermaid
flowchart LR
    user["User"]
    ai["Google Gemini"]

    subgraph sys["SpendWise – Tài chính cá nhân"]
        uc07(["UC07 Xem và tìm giao dịch"])
        uc08(["UC08 Thêm, sửa, xóa giao dịch"])
        uc09(["UC09 Nhập giao dịch từ ảnh SMS"])
        uc10(["UC10 Quản lý ngân sách tháng"])
        uc11(["UC11 Nhập gói ngân sách gợi ý"])
        uc12(["UC12 Xem dashboard"])
        uc13(["UC13 Xem báo cáo"])
        uc14(["UC14 Hỏi trợ lý chat"])
        uc15(["UC15 Thêm giao dịch qua chat"])
    end

    user --- uc07
    user --- uc08
    user --- uc09
    user --- uc10
    user --- uc11
    user --- uc12
    user --- uc13
    user --- uc14
    uc15 -. extend .-> uc14
    uc09 --- ai
    uc14 --- ai
```

### 2.3. Quản trị (Admin)

```mermaid
flowchart LR
    admin["Admin"]

    subgraph sys["SpendWise – Quản trị"]
        uc16(["UC16 Xem thống kê hệ thống"])
        uc17(["UC17 Quản lý người dùng"])
        uc17a(["Khóa hoặc mở khóa tài khoản"])
        uc17b(["Đổi vai trò"])
        uc18(["UC18 Quản lý danh mục"])
        uc19(["UC19 Quản lý ngân sách gợi ý"])
    end

    admin --- uc16
    admin --- uc17
    admin --- uc18
    admin --- uc19
    uc17a -. extend .-> uc17
    uc17b -. extend .-> uc17
```

## 3. Danh sách use case

| Mã | Use case | Tác nhân | Trang | Đặc tả chức năng |
|---|---|---|---|---|
| UC01 | Đăng ký tài khoản | Khách | `/register` | FR-AUTH-01, 02, 03 |
| UC02 | Đăng nhập | Khách | `/login` | FR-AUTH-05 |
| UC03 | Đặt lại mật khẩu đã quên | Khách | `/forgot-password` | FR-AUTH-08 |
| UC04 | Đăng xuất | User, Admin | Mọi trang sau đăng nhập | FR-AUTH-06 |
| UC05 | Xem và sửa hồ sơ | User, Admin | `/profile` | FR-AUTH-07 |
| UC06 | Đổi mật khẩu | User, Admin | `/profile` | FR-AUTH-07 |
| UC07 | Xem và tìm giao dịch | User | `/transactions` | FR-TXN-03 |
| UC08 | Thêm, sửa, xóa giao dịch | User | `/transactions` | FR-TXN-01, 02 |
| UC09 | Nhập giao dịch từ ảnh SMS | User | `/transactions` | FR-TXN-04 |
| UC10 | Quản lý ngân sách tháng | User | `/budgets` | FR-BUD-01, 02 |
| UC11 | Nhập gói ngân sách gợi ý | User | `/suggested-budgets` | FR-SUG-01, 02 |
| UC12 | Xem dashboard | User | `/dashboard` | FR-DSH-01 |
| UC13 | Xem báo cáo | User | `/reports` | FR-RPT-01, 02 |
| UC14 | Hỏi trợ lý chat | User | Nút chat trên mọi trang của User | FR-CHAT-01, 03 |
| UC15 | Thêm giao dịch qua chat | User | Khung chat | FR-CHAT-02 |
| UC16 | Xem thống kê hệ thống | Admin | `/admin` | FR-ADM-01 |
| UC17 | Quản lý người dùng | Admin | `/admin/users` | FR-ADM-02 |
| UC18 | Quản lý danh mục | Admin | `/admin/categories` | FR-CAT-02 |
| UC19 | Quản lý ngân sách gợi ý | Admin | `/admin/suggested-budgets` | FR-SUG-03 |

**Điều kiện chung:** UC04 đến UC19 yêu cầu đã đăng nhập đúng vai trò. Token sai, hết hạn hoặc tài khoản bị khóa thì hệ thống đưa về trang đăng nhập. Vào trang của vai trò khác thì được chuyển về trang chủ của mình.

## 4. Đặc tả: Tài khoản

### UC01. Đăng ký tài khoản

| | |
|---|---|
| **Tác nhân** | Khách, Dịch vụ email |
| **Điều kiện trước** | Email và tên đăng nhập chưa được dùng. |
| **Kết quả** | Có tài khoản mới với vai trò `user`. |

**Luồng chính**
1. Khách nhập tên đăng nhập, email, mật khẩu và xác nhận mật khẩu.
2. Hệ thống kiểm tra dữ liệu, lưu đăng ký ở trạng thái chờ và gửi mã 6 số tới email.
3. Khách nhập mã.
4. Hệ thống kiểm tra mã, tạo tài khoản và chuyển tới trang đăng nhập.

**Luồng khác**
- **2a.** Email hoặc tên đăng nhập đã tồn tại: báo lỗi, không gửi mã.
- **2b.** Không gửi được email: báo lỗi để thử lại sau.
- **3a.** Không nhận được mã: khách yêu cầu gửi lại sau ít nhất 60 giây. Mã mới thay mã cũ.
- **4a.** Mã sai: báo lỗi, cho nhập lại. Sau 5 lần sai phải đăng ký lại.
- **4b.** Mã quá 10 phút: phải đăng ký lại.

### UC02. Đăng nhập

| | |
|---|---|
| **Tác nhân** | Khách |
| **Điều kiện trước** | Đã có tài khoản. |
| **Kết quả** | Có phiên đăng nhập, mặc định kéo dài 1 ngày. |

**Luồng chính**
1. Khách nhập email và mật khẩu.
2. Hệ thống kiểm tra và cấp token.
3. User được đưa tới `/dashboard`, Admin tới `/admin`.

**Luồng khác**
- **2a.** Sai email hoặc mật khẩu: cùng một thông báo cho cả hai trường hợp.
- **2b.** Tài khoản bị khóa: từ chối đăng nhập và báo tài khoản đã bị khóa.

### UC03. Đặt lại mật khẩu đã quên

| | |
|---|---|
| **Tác nhân** | Khách, Dịch vụ email |
| **Điều kiện trước** | Có tài khoản đang hoạt động với email đã nhập. |
| **Kết quả** | Mật khẩu được thay bằng mật khẩu mới. |

**Luồng chính**
1. Từ trang đăng nhập, khách bấm **Forgot password?** và nhập email.
2. Hệ thống gửi mã 6 số tới email đó.
3. Khách nhập mã, mật khẩu mới và xác nhận mật khẩu.
4. Hệ thống kiểm tra mã, đổi mật khẩu và mời đăng nhập lại.

**Luồng khác**
- **2a.** Email không có tài khoản, tài khoản bị khóa hoặc đã vượt giới hạn gửi (cách nhau 60 giây, tối đa 10 mã trong 24 giờ): không gửi email, nhưng vẫn hiện cùng một thông báo để không lộ email nào có tài khoản.
- **2b.** Không gửi được email: báo lỗi để thử lại sau.
- **4a.** Mã sai, quá 10 phút, đã dùng hoặc đã thử 5 lần: báo lỗi, khách nhập lại hoặc yêu cầu mã mới.

### UC04. Đăng xuất

**Tác nhân:** User, Admin. **Kết quả:** token bị xóa khỏi trình duyệt.

1. Người dùng bấm **Log out**.
2. Hệ thống xóa token và đưa về trang đăng nhập.

### UC05. Xem và sửa hồ sơ

**Tác nhân:** User, Admin. **Kết quả:** tên đăng nhập hoặc email được cập nhật.

1. Người dùng mở trang Profile, xem tên đăng nhập, email và ngày tham gia.
2. Người dùng sửa tên đăng nhập hoặc email rồi lưu.
3. Hệ thống kiểm tra và cập nhật.

**Luồng khác**
- **3a.** Tên đăng nhập hoặc email đã thuộc tài khoản khác: báo lỗi, không thay đổi gì.

### UC06. Đổi mật khẩu

**Tác nhân:** User, Admin. **Kết quả:** mật khẩu mới có hiệu lực.

1. Người dùng nhập mật khẩu hiện tại, mật khẩu mới và xác nhận.
2. Hệ thống kiểm tra và lưu mật khẩu mới.

**Luồng khác**
- **2a.** Mật khẩu hiện tại sai, hoặc mật khẩu mới trùng mật khẩu cũ: báo lỗi. Người dùng không bị đăng xuất.

## 5. Đặc tả: Tài chính cá nhân

User chỉ thấy và thay đổi được dữ liệu của chính mình.

### UC07. Xem và tìm giao dịch

**Tác nhân:** User.

1. User mở trang Transactions. Hệ thống hiện các giao dịch mới nhất, 10 giao dịch mỗi trang.
2. User tìm theo mô tả hoặc tên danh mục, lọc theo loại, danh mục, khoảng ngày, hoặc đổi cách sắp xếp.
3. Hệ thống hiện kết quả phù hợp.

**Luồng khác**
- **3a.** Không có giao dịch phù hợp: hiện danh sách rỗng.
- **3b.** Ngày bắt đầu sau ngày kết thúc: báo lỗi.

### UC08. Thêm, sửa, xóa giao dịch

| | |
|---|---|
| **Tác nhân** | User |
| **Kết quả** | Giao dịch được lưu, cập nhật hoặc xóa. Dashboard, ngân sách và báo cáo phản ánh thay đổi. |

**Luồng chính (thêm)**
1. User bấm **+ Add Transaction**.
2. User chọn loại, nhập số tiền, chọn danh mục và ngày; mô tả không bắt buộc.
3. Hệ thống kiểm tra và lưu giao dịch.

**Luồng khác**
- **1a. Sửa:** user bấm **Edit** trên một dòng, thay đổi rồi lưu. Giao dịch được giữ danh mục cũ dù danh mục đó đã bị ẩn.
- **1b. Xóa:** user bấm **Delete** và xác nhận.
- **3a.** Dữ liệu không hợp lệ (số tiền không lớn hơn 0, danh mục khác loại hoặc đã ẩn): báo lỗi, không lưu.

### UC09. Nhập giao dịch từ ảnh SMS

| | |
|---|---|
| **Tác nhân** | User, Google Gemini |
| **Điều kiện trước** | Hệ thống có khóa Gemini và user còn lượt quét trong ngày (mặc định 10 ảnh). |
| **Kết quả** | Các giao dịch user đã chọn được lưu. Ảnh không được lưu. |

**Luồng chính**
1. User bấm **Import from SMS**, chọn 1 đến 5 ảnh và đồng ý gửi ảnh tới AI của Google.
2. Hệ thống gửi ảnh cho Gemini, kiểm tra lại kết quả và đánh dấu giao dịch trùng.
3. User xem từng dòng, sửa nếu cần và chọn dòng muốn thêm. Dòng mới được chọn sẵn.
4. Hệ thống lưu các dòng đã chọn và báo số giao dịch đã thêm, đã bỏ qua.

**Luồng khác**
- **1a.** Ảnh sai định dạng hoặc quá lớn: báo lỗi.
- **2a.** Hết lượt quét trong ngày: từ chối.
- **2b.** AI lỗi hoặc không phản hồi: báo lỗi và hoàn lại lượt quét.
- **3a.** Tin nhắn đã được lưu trước đó: dòng bị khóa, không thêm lại được.
- **3b.** Có thể trùng với giao dịch đã có: không chọn sẵn, user tự quyết định.

### UC10. Quản lý ngân sách tháng

| | |
|---|---|
| **Tác nhân** | User |
| **Kết quả** | Hạn mức chi của một danh mục trong một tháng được lưu và theo dõi. |

**Luồng chính**
1. User mở trang Budgets. Hệ thống hiện từng ngân sách cùng số đã chi, còn lại và trạng thái.
2. User thêm ngân sách: chọn danh mục chi, số tiền, tháng và năm.
3. Hệ thống kiểm tra, lưu và tính tiến độ từ các giao dịch chi của tháng đó.

**Luồng khác**
- **2a.** User sửa hoặc xóa một ngân sách đã có.
- **3a.** Đã có ngân sách cho cùng danh mục và tháng: báo lỗi.

**Trạng thái:** *cảnh báo* khi đã dùng từ 80% hạn mức, *vượt* khi chi nhiều hơn hạn mức.

### UC11. Nhập gói ngân sách gợi ý

| | |
|---|---|
| **Tác nhân** | User |
| **Điều kiện trước** | Admin đã tạo gói và gói đang hoạt động (UC19). |
| **Kết quả** | Các mục trong gói trở thành ngân sách của user. |

**Luồng chính**
1. User chọn khoảng thu nhập của mình và xem các gói.
2. User chọn gói, tháng, năm và cách xử lý ngân sách đã có: giữ nguyên (mặc định) hoặc thay thế.
3. Hệ thống tạo ngân sách và báo số mục đã thêm, đã cập nhật, đã bỏ qua.

**Luồng khác**
- **3a.** Gói vừa bị ẩn hoặc không còn danh mục nào dùng được: báo lỗi, không tạo gì.

### UC12. Xem dashboard

**Tác nhân:** User.

1. User đăng nhập hoặc mở trang Dashboard.
2. Hệ thống hiện tổng thu, tổng chi và chênh lệch tháng này, số dư hiện tại, 5 giao dịch gần nhất và xu hướng 6 tháng.

Số dư chỉ tính giao dịch có ngày không sau hôm nay.

### UC13. Xem báo cáo

**Tác nhân:** User.

1. User mở trang Reports. Mặc định là tháng này.
2. User chọn kỳ khác hoặc tự nhập khoảng ngày.
3. Hệ thống hiện tóm tắt, tỷ lệ tiết kiệm và 5 biểu đồ. Mỗi biểu đồ xem được dạng bảng.

**Luồng khác**
- **2a.** Khoảng ngày không hợp lệ hoặc dài hơn 24 tháng: báo lỗi.

### UC14. Hỏi trợ lý chat

| | |
|---|---|
| **Tác nhân** | User, Google Gemini |
| **Điều kiện trước** | Hệ thống có khóa Gemini và user còn lượt chat trong ngày (mặc định 30 tin nhắn). |
| **Kết quả** | User nhận câu trả lời dựa trên số liệu của mình. Nội dung chat không được lưu. |

**Luồng chính**
1. User mở khung chat. Lần đầu, user đồng ý gửi tin nhắn và số liệu liên quan tới AI của Google.
2. User đặt câu hỏi, ví dụ "Tháng này tôi chi bao nhiêu?".
3. Gemini chọn hàm cần dùng; hệ thống chạy hàm với dữ liệu của chính user và trả kết quả cho Gemini.
4. Hệ thống hiện câu trả lời kèm số liệu gốc để đối chiếu.

**Luồng khác**
- **2a.** Hết lượt chat trong ngày: từ chối.
- **3a.** Câu hỏi ngoài tài chính cá nhân và SpendWise: trợ lý từ chối trả lời.
- **3b.** AI lỗi hoặc quá tải: báo lỗi và hoàn lại lượt chat.

### UC15. Thêm giao dịch qua chat

Mở rộng UC14 khi user kể một khoản thu hoặc chi.

| | |
|---|---|
| **Tác nhân** | User, Google Gemini |
| **Kết quả** | Giao dịch chỉ được lưu sau khi user xác nhận. |

**Luồng chính**
1. User nhắn, ví dụ "Trưa nay ăn phở 50k".
2. Trợ lý tạo bản nháp gồm loại, số tiền, ngày, danh mục và mô tả (tối đa 5 bản nháp mỗi tin nhắn).
3. User kiểm tra, sửa nếu cần và bấm **Save**.
4. Hệ thống lưu theo đúng quy tắc của UC08 và làm mới trang đang xem.

**Luồng khác**
- **2a.** Không xác định được ngày hoặc danh mục: để trống cho user tự điền.
- **3a.** User bấm **Discard**: bỏ bản nháp, không lưu gì.

## 6. Đặc tả: Quản trị

### UC16. Xem thống kê hệ thống

**Tác nhân:** Admin.

1. Admin mở Admin Dashboard.
2. Hệ thống hiện số người dùng (đang hoạt động, bị khóa), số admin, số giao dịch, số danh mục và 5 người dùng mới nhất.

### UC17. Quản lý người dùng

| | |
|---|---|
| **Tác nhân** | Admin |
| **Kết quả** | Trạng thái hoặc vai trò thay đổi, có hiệu lực ngay ở yêu cầu kế tiếp của người đó. |

**Luồng chính**
1. Admin xem danh sách, tìm kiếm hoặc lọc theo trạng thái và vai trò.
2. Admin khóa, mở khóa hoặc đổi vai trò một tài khoản.
3. Hệ thống kiểm tra ràng buộc và cập nhật.

**Luồng khác**
- **3a.** Admin thao tác trên tài khoản của chính mình: từ chối.
- **3b.** Thao tác làm hệ thống không còn admin nào đang hoạt động: từ chối.

Admin đầu tiên được tạo bằng script `npm run create-admin`, không qua giao diện.

### UC18. Quản lý danh mục

| | |
|---|---|
| **Tác nhân** | Admin |
| **Kết quả** | Danh sách danh mục dùng chung được cập nhật. |

**Luồng chính**
1. Admin xem danh mục kèm số giao dịch và ngân sách đang dùng.
2. Admin thêm, đổi tên, đổi loại, ẩn, hiện hoặc xóa danh mục.
3. Hệ thống kiểm tra và cập nhật.

**Luồng khác**
- **3a.** Tên đã tồn tại trong cùng loại: báo lỗi.
- **3b.** Xóa hoặc đổi loại danh mục đã có giao dịch hoặc ngân sách: từ chối. Admin có thể ẩn danh mục thay cho xóa.

### UC19. Quản lý ngân sách gợi ý

| | |
|---|---|
| **Tác nhân** | Admin |
| **Kết quả** | User thấy các khoảng thu nhập và gói đang hoạt động (UC11). |

**Luồng chính**
1. Admin tạo khoảng thu nhập với mức tối thiểu và tối đa (để trống tối đa là không giới hạn).
2. Admin thêm gói vào khoảng, gồm 1 đến 30 danh mục chi và số tiền cho từng danh mục.
3. Hệ thống kiểm tra và lưu.

**Luồng khác**
- **1a.** Sửa, ẩn hoặc xóa khoảng hay gói đã có. Xóa khoảng sẽ xóa mọi gói bên trong. Ngân sách user đã nhập trước đó không bị ảnh hưởng.
- **3a.** Khoảng thu nhập chồng lấn với khoảng khác, hoặc trùng tên: báo lỗi.
