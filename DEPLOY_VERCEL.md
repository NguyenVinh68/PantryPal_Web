# Đưa PantryPal lên Vercel

PantryPal cần hai dự án Vercel: một dự án giao diện lấy từ `frontend`, một dự án API lấy từ `backend`. API hiện dùng MySQL, vì vậy cần một MySQL trên đám mây. Hướng dẫn này dùng TiDB Cloud Starter, một lựa chọn MySQL-compatible có hạn mức miễn phí.

## 1. Tạo cơ sở dữ liệu trên đám mây

1. Tạo tài khoản tại [TiDB Cloud](https://tidbcloud.com/), rồi tạo một cụm MySQL-compatible loại Starter.
2. Mở SQL Editor của cụm và chạy nội dung trong `backend/database/schema.sql`. Tệp này chỉ có cấu trúc 14 bảng, không chứa tài khoản, công thức hay dữ liệu kho ở máy hiện tại.
3. Mở phần Connect của cụm và lưu riêng các giá trị host, port, user, password và tên database. Không gửi mật khẩu lên chat.
4. Bật TLS cho kết nối công khai; ứng dụng sẽ dùng `DB_SSL=true`.

Hạn mức Starter được tính theo lưu trữ và Request Units. Khi cụm miễn phí chạm hạn mức, kết nối mới có thể bị từ chối cho tới kỳ hạn mức tiếp theo hoặc khi chủ tài khoản tăng hạn mức.

## 2. Đưa API lên Vercel

1. Đăng nhập Vercel, mở PowerShell tại thư mục `backend`, chạy `npx vercel --prod`, rồi làm theo câu hỏi để tạo dự án `pantrypal-api`.
2. Trong Vercel, mở dự án API → **Settings → Environment Variables**, thêm các biến sau cho **Production**:

   - `DB_HOST`: host TiDB
   - `DB_PORT`: port TiDB (thường là `4000`)
   - `DB_USER`: user TiDB
   - `DB_PASSWORD`: mật khẩu TiDB
   - `DB_NAME`: tên database
   - `DB_SSL`: `true`
   - `JWT_SECRET`: một chuỗi ngẫu nhiên mới, dài và riêng cho môi trường công khai
   - `JWT_EXPIRES_IN`: `7d`
   - `GROQ_API_KEY`: khóa Groq mới
   - `CORS_ORIGINS`: tạm thời có thể để trống; cập nhật sau khi biết địa chỉ giao diện ở bước 4

   Nhập các giá trị nhạy cảm trực tiếp vào trang cài đặt Vercel; không đưa chúng vào mã nguồn, tệp này hoặc chat.
3. Sau khi thêm biến, tạo lại deployment API để Vercel áp dụng chúng.

## 3. Đưa giao diện lên Vercel

1. Mở PowerShell tại thư mục `frontend`, chạy `npx vercel --prod`, rồi tạo dự án `pantrypal-web`.
2. Trong **Settings → Environment Variables** của dự án giao diện, thêm `VITE_API_URL` với giá trị `https://<địa-chỉ-dự-án-api>.vercel.app/api`.
3. Tạo deployment giao diện mới. Vercel dùng `frontend/vercel.json` để các đường dẫn nội bộ như `/friends` vẫn mở đúng khi tải lại trang.

## 4. Cho phép giao diện gọi API

1. Sao chép địa chỉ Production của giao diện, ví dụ `https://pantrypal-web.vercel.app`.
2. Trong Environment Variables của dự án API, đặt `CORS_ORIGINS` thành địa chỉ đó, không thêm dấu `/` ở cuối.
3. Tạo lại deployment API.
4. Mở địa chỉ giao diện, đăng ký một tài khoản mới và thử đăng nhập. Cơ sở dữ liệu mới chỉ có cấu trúc bảng; dữ liệu người dùng trên máy hiện tại chưa được chuyển lên.

## Lưu ý

- Vercel Hobby miễn phí cho dự án cá nhân, không mang tính thương mại. Nếu vượt hạn mức, một số tính năng phải đợi sang chu kỳ tiếp theo thay vì tự động nâng gói.
- Khóa Groq đã gửi trong cuộc trò chuyện trước đó nên được thu hồi và thay bằng khóa mới trước khi công khai.
- Hai project đã được nối với GitHub repository [NguyenVinh68/PantryPal_Web](https://github.com/NguyenVinh68/PantryPal_Web) (thư mục gốc lần lượt là `frontend` và `backend`). Mỗi lần push lên nhánh `main`, Vercel tự deploy lại; `npx vercel --prod` vẫn dùng được khi muốn deploy thủ công từ máy.

