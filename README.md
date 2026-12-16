# 🥕 PantryPal – Quản lý thực phẩm và lên thực đơn

<p align="center">
  <strong>Theo dõi hạn dùng · Chọn món từ kho · Mua đúng phần còn thiếu</strong><br>
  Ứng dụng lập kế hoạch bữa ăn bằng React, Express và MySQL, có trợ lý nấu ăn tùy chọn.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite 8">
  <img src="https://img.shields.io/badge/Express-5-24292F?logo=express&logoColor=white" alt="Express 5">
  <img src="https://img.shields.io/badge/Database-MySQL-4479A1?logo=mysql&logoColor=white" alt="Database MySQL">
  <img src="https://img.shields.io/badge/AI-Groq-F55036" alt="AI Groq">
</p>

<p align="center"><a href="https://pantrypal-web-flax.vercel.app"><strong>Xem bản demo ↗</strong></a></p>

## 📖 Giới thiệu

PantryPal kết nối kho thực phẩm, công thức và thực đơn tuần. Khi bạn chọn món cho từng bữa, ứng dụng tính lại lượng nguyên liệu theo số khẩu phần rồi đối chiếu với kho để lập danh sách đi chợ.

Bạn có thể tự tạo công thức, chia sẻ với bạn bè hoặc lưu một bản riêng từ công thức được chia sẻ. Trợ lý nấu ăn qua Groq là tính năng tùy chọn. Các chức năng quản lý kho, thực đơn và mua sắm vẫn dùng được khi chưa cấu hình AI.

> Trước khi tạo danh sách đi chợ, hãy kiểm tra các mục đã hết hạn. Phép tính lượng còn thiếu hiện vẫn tính cả những mục này nếu chúng còn trong kho.

## 🧭 Mục lục

- [Tính năng](#-tính-năng)
- [Luồng từ kho đến danh sách mua sắm](#-luồng-từ-kho-đến-danh-sách-mua-sắm)
- [Công nghệ](#-công-nghệ)
- [Cấu trúc thư mục](#-cấu-trúc-thư-mục)
- [Cài đặt và chạy](#-cài-đặt-và-chạy)
- [Tài khoản và phân quyền](#-tài-khoản-và-phân-quyền)
- [Cấu hình và an toàn](#-cấu-hình-và-an-toàn)
- [API](#-api)
- [Triển khai lên Vercel](#-triển-khai-lên-vercel)
- [Giới hạn hiện tại](#-giới-hạn-hiện-tại)
- [Tác giả](#-tác-giả)

## ✨ Tính năng

| Khu vực | Chức năng |
|---|---|
| **Tài khoản** | Đăng ký, đăng nhập và quản lý phiên đăng nhập bằng JWT. |
| **Kho thực phẩm** | Thêm, sửa, xóa, tìm kiếm nguyên liệu. Lưu loại thực phẩm, số lượng, đơn vị, vị trí và hạn dùng. Ba ô tóm tắt *Đã hết hạn / Sắp hết hạn / Còn hạn* vừa đếm số lượng vừa bấm để lọc bảng. |
| **Công thức** | Tạo công thức từ nguyên liệu trong kho, xem nguyên liệu có sẵn/còn thiếu và quản lý công thức cá nhân. |
| **Bạn bè và chia sẻ** | Tìm người dùng, gửi và xử lý lời mời kết bạn. Chia sẻ công thức với bạn bè và lưu công thức được chia sẻ thành bản riêng. |
| **Thực đơn** | Lập kế hoạch bữa ăn theo ngày và bữa (sáng/trưa/tối/phụ), chọn số khẩu phần cho từng món. |
| **Danh sách mua sắm** | Tạo danh sách thủ công hoặc từ kế hoạch bữa ăn, cập nhật trạng thái đã mua. |
| **Trợ lý AI** | Gợi ý món từ kho nguyên liệu và trả lời câu hỏi về nấu ăn bằng tiếng Việt qua Groq. Giao diện yêu cầu bạn đồng ý gửi dữ liệu kho trước khi dùng AI. |
| **Tổng quan** | Số nguyên liệu trong kho, sắp hết hạn, đã quá hạn, số nhóm thực phẩm và danh sách nguyên liệu gần nhất. |

### 🔄 Luồng từ kho đến danh sách mua sắm

1. Nhập nguyên liệu, số lượng, đơn vị và hạn dùng. Lọc nhóm **Sắp hết hạn** để ưu tiên món cần nấu trước.
2. Tạo công thức từ nguyên liệu trong kho, điền định lượng và đánh dấu thành phần tùy chọn.
3. Thêm món vào thực đơn theo ngày, bữa ăn và số khẩu phần.
4. Tạo danh sách mua sắm từ thực đơn. Máy chủ cộng lượng bắt buộc, quy đổi các đơn vị tương thích và trừ lượng đang có.
5. Xem lại các mục thiếu định lượng, bổ sung món cần mua và đánh dấu từng mục sau khi mua.

**Ví dụ** · Một công thức cần 300 g thịt bò cho 2 người. Nếu lên kế hoạch cho 4 người, PantryPal tính cần 600 g. Khi kho còn 100 g cùng loại, danh sách mua sắm sẽ ghi 500 g. Có thể xem cách tính trong [shoppingListModel.js](backend/src/models/shoppingListModel.js).

## 🧰 Công nghệ

- **React 19, React Router và Vite 8** dựng các màn hình và điều hướng.
- **Axios** gửi yêu cầu tới API và đính kèm JWT.
- **Node.js, Express 5, bcryptjs và jsonwebtoken** xử lý nghiệp vụ và xác thực.
- **MySQL hoặc TiDB với mysql2** lưu kho, công thức, thực đơn, danh sách mua sắm và quan hệ bạn bè.
- **Groq Chat Completions** xử lý gợi ý món và hội thoại khi được bật.

## 🗂 Cấu trúc thư mục

~~~text
PantryPal_Web/
├── backend/
│   ├── database/
│   │   ├── migrations/       # Các migration cơ sở dữ liệu
│   │   ├── schema.sql        # Schema nền cho MySQL
│   │   └── migrate.js        # Chạy migration
│   ├── scripts/              # Script quản trị tiện ích
│   ├── src/
│   │   ├── config/           # Cấu hình database
│   │   ├── controllers/      # Xử lý yêu cầu API
│   │   ├── middleware/       # Xác thực JWT
│   │   ├── models/           # Truy vấn dữ liệu
│   │   ├── routes/           # Khai báo endpoint
│   │   ├── services/         # Tích hợp Groq
│   │   └── server.js         # Điểm khởi động Express
│   ├── .env.example          # Mẫu biến môi trường backend
│   └── package.json
├── frontend/
│   ├── public/               # Icon và tài nguyên tĩnh
│   ├── src/
│   │   ├── components/       # Icon SVG và bộ hiển thị Markdown cho câu trả lời AI
│   │   ├── context/          # Trạng thái đăng nhập
│   │   ├── pages/            # Các màn hình ứng dụng
│   │   ├── services/         # Kết nối API
│   │   ├── App.jsx           # Khung ứng dụng, điều hướng
│   │   ├── App.css           # Toàn bộ giao diện (design tokens, component, responsive)
│   │   └── index.css
│   ├── vercel.json           # Rewrite cho ứng dụng một trang
│   └── package.json
├── DEPLOY_VERCEL.md          # Hướng dẫn triển khai chi tiết
└── README.md
~~~

## 🚀 Cài đặt và chạy

### Yêu cầu

Node.js 20 (từ 20.19) hoặc Node.js 22 (từ 22.12) hay 24, npm và MySQL 8 hoặc TiDB tương thích. Các lệnh bên dưới dùng PowerShell.

### 1. Tải mã nguồn

~~~powershell
git clone https://github.com/NguyenVinh68/PantryPal_Web.git
cd PantryPal_Web
~~~

### 2. Khởi tạo cơ sở dữ liệu

Dùng MySQL Workbench hoặc MySQL CLI chạy [backend/database/schema.sql](backend/database/schema.sql) trên cơ sở dữ liệu mới. Tệp này tạo `pantrypal` và các bảng nền. Nếu đang nâng cấp bản đã có dữ liệu, hãy sao lưu và dùng migration thay vì nhập lại toàn bộ tệp.

### 3. Cấu hình và chạy API

~~~powershell
cd backend
npm ci
Copy-Item .env.example .env
~~~

Chỉ sao chép mẫu khi chưa có `.env`. Điền các biến `DB_*`, đặt `DB_NAME=pantrypal` và tạo `JWT_SECRET` riêng. Chạy tiếp trong thư mục `backend`.

~~~powershell
npm run migrate
npm run dev
~~~

Mở [trang kiểm tra API và cơ sở dữ liệu](http://localhost:5000/api/health). Giữ cửa sổ này chạy trong khi sử dụng giao diện.

### 4. Chạy giao diện

Mở cửa sổ PowerShell thứ hai tại thư mục gốc dự án.

~~~powershell
cd frontend
npm ci
npm run dev
~~~

Mở [http://localhost:5173](http://localhost:5173) hoặc địa chỉ do Vite hiển thị. Nếu Vite đổi cổng, bổ sung địa chỉ tương ứng vào `CORS_ORIGINS` và khởi động lại API.

### 5. Kiểm tra bản dựng

Trong `frontend`, chạy `npm run lint`, `npm run build` và `npm run preview`. Để bản xem trước gọi đúng API cục bộ, đặt `VITE_API_URL=http://localhost:5000/api` **trước khi build** và cho phép địa chỉ của bản xem trước trong `CORS_ORIGINS`.

## 🔐 Tài khoản và phân quyền

Người dùng đăng ký và đăng nhập bằng giao diện web. API xác minh JWT và đọc tài khoản hiện tại trước khi xử lý dữ liệu cá nhân.

Trong `backend`, [tập lệnh quản trị](backend/scripts/createAdmin.js) hỗ trợ `npm run create-admin` với các biến môi trường `ADMIN_EMAIL`, `ADMIN_PASSWORD` và `ADMIN_NAME`. Mật khẩu phải có ít nhất 12 ký tự. Chỉ cấp các biến này cho phiên chạy cần thiết.

> Nếu email đã tồn tại, lệnh sẽ cập nhật tên, đặt lại mật khẩu, kích hoạt tài khoản và cấp vai trò quản trị. Hãy kiểm tra đúng email và cơ sở dữ liệu trước khi chạy. Phiên bản giao diện hiện tại chưa có trang quản trị riêng.

## ⚙ Cấu hình và an toàn

Mẫu biến backend nằm trong [`backend/.env.example`](backend/.env.example). Không commit tệp `.env` hoặc đưa khóa bí mật vào mã frontend.

| Biến | Mục đích |
|---|---|
| `DB_HOST` | Host của MySQL/TiDB |
| `DB_PORT` | Cổng database. MySQL thường dùng `3306`, TiDB Cloud thường dùng `4000` |
| `DB_USER` | Tài khoản database |
| `DB_PASSWORD` | Mật khẩu database |
| `DB_NAME` | Tên cơ sở dữ liệu theo tệp SQL là `pantrypal` |
| `DB_SSL` | Bật TLS cho database cloud bằng `true` |
| `PORT` | Cổng chạy API, mặc định `5000` |
| `CORS_ORIGINS` | Danh sách origin frontend được phép, ngăn cách bằng dấu phẩy |
| `JWT_SECRET` | Chuỗi bí mật dùng ký JWT. Hãy tạo chuỗi riêng, khó đoán |
| `JWT_EXPIRES_IN` | Thời hạn JWT, ví dụ `7d` |
| `GROQ_API_KEY` | Khóa Groq. Chỉ đặt ở backend/Vercel API |
| `GROQ_MODEL` | Tên model Groq, mặc định `openai/gpt-oss-20b` |
| `VITE_API_URL` | URL API đầy đủ kết thúc bằng `/api`. Chỉ cần đặt khi frontend không dùng URL mặc định |

Nếu cần chỉ rõ địa chỉ API, lưu dòng sau trong `frontend/.env.local`.

~~~dotenv
VITE_API_URL=http://localhost:5000/api
~~~

Khi triển khai hai project riêng trên Vercel, đặt `VITE_API_URL` trong Environment Variables của project frontend thành URL API production, ví dụ `https://pantrypal-api.vercel.app/api`. Đặt origin của frontend vào `CORS_ORIGINS` trong project backend, không thêm dấu `/` cuối địa chỉ.

### Dữ liệu gửi tới Groq

Giao diện yêu cầu xác nhận trước khi dùng trợ lý. Khi gửi yêu cầu, máy chủ có thể chuyển câu hỏi, sở thích, tối đa 6 tin nhắn gần nhất và tối đa 60 nguyên liệu gồm tên, loại, số lượng, đơn vị và hạn dùng tới Groq. [Xem cách chuẩn bị dữ liệu](backend/src/controllers/aiController.js).

Giữ khóa Groq trong môi trường backend. Mọi biến có tiền tố `VITE_` đều có thể xuất hiện trong mã tải về trình duyệt.

## 🔌 API

Các đường dẫn dưới đây dùng tiền tố `/api`. Đăng ký, đăng nhập và kiểm tra tình trạng dịch vụ là các thao tác công khai. Với các yêu cầu còn lại, gửi JWT trong tiêu đề HTTP sau.

~~~http
Authorization: Bearer <JWT>
~~~

### Tài khoản

| Method | Đường dẫn | Chức năng |
|---|---|---|
| POST | `/api/auth/register` | Đăng ký tài khoản |
| POST | `/api/auth/login` | Đăng nhập và nhận JWT |
| GET | `/api/auth/me` | Lấy thông tin tài khoản hiện tại |

### Kho thực phẩm và công thức

| Method | Đường dẫn | Chức năng |
|---|---|---|
| GET | `/api/ingredients/catalog` | Xem danh mục nguyên liệu |
| GET, POST | `/api/ingredients` | Xem kho hoặc thêm nguyên liệu |
| PUT, DELETE | `/api/ingredients/:id` | Sửa hoặc xóa nguyên liệu |
| GET | `/api/recipes` | Xem công thức cá nhân |
| GET | `/api/recipes/suggestions` | Gợi ý công thức theo dữ liệu ứng dụng |
| GET | `/api/recipes/friends` | Xem công thức bạn bè chia sẻ |
| GET | `/api/recipes/:id` | Xem chi tiết công thức |
| POST | `/api/recipes` | Tạo công thức. Nguyên liệu phải chọn từ kho của tài khoản |
| PUT, DELETE | `/api/recipes/:id` | Sửa hoặc xóa công thức |
| POST | `/api/recipes/:id/share` | Chia sẻ công thức với bạn bè |
| POST | `/api/recipes/:id/withdraw` | Thu hồi chia sẻ |
| POST | `/api/recipes/:id/save` | Lưu bản sao công thức được chia sẻ |

### Bạn bè, thực đơn và mua sắm

| Method | Đường dẫn | Chức năng |
|---|---|---|
| GET | `/api/friends` | Xem bạn bè và lời mời |
| GET | `/api/friends/search` | Tìm tài khoản người dùng |
| POST | `/api/friends/:id/requests` | Gửi lời mời kết bạn |
| POST | `/api/friends/:id/accept` | Chấp nhận lời mời |
| POST | `/api/friends/:id/reject` | Từ chối lời mời |
| DELETE | `/api/friends/:id` | Hủy kết bạn |
| GET, POST | `/api/meal-plans` | Xem hoặc tạo kế hoạch bữa ăn |
| GET, PUT, DELETE | `/api/meal-plans/:id` | Xem, sửa hoặc xóa kế hoạch |
| GET, POST | `/api/shopping-lists` | Xem hoặc tạo danh sách mua sắm |
| GET, PUT, DELETE | `/api/shopping-lists/:id` | Xem, sửa hoặc xóa danh sách |
| PATCH | `/api/shopping-lists/:id/items/:itemId` | Cập nhật trạng thái đã mua |
| POST | `/api/shopping-lists/from-meal-plan/:mealPlanId` | Tạo danh sách từ kế hoạch bữa ăn |

### Trợ lý AI và kiểm tra dịch vụ

| Method | Đường dẫn | Chức năng |
|---|---|---|
| GET | `/api/ai/status` | Kiểm tra trạng thái cấu hình Groq |
| POST | `/api/ai/suggestions` | Gợi ý món từ kho và sở thích |
| POST | `/api/ai/chat` | Hỏi đáp về nấu ăn và nguyên liệu |
| GET | `/api/health` | Kiểm tra API và kết nối database |

## ☁ Triển khai lên Vercel

Giao diện và API được triển khai từ hai thư mục riêng trong cùng kho mã nguồn.

| Project | Thư mục gốc | Địa chỉ |
|---|---|---|
| `pantrypal-web` | `frontend` | [pantrypal-web-flax.vercel.app](https://pantrypal-web-flax.vercel.app) |
| `pantrypal-api` | `backend` | [pantrypal-api.vercel.app](https://pantrypal-api.vercel.app/api/health) |

API cần kết nối tới cơ sở dữ liệu tương thích MySQL mà máy chủ có thể truy cập. Thiết lập `VITE_API_URL` và `CORS_ORIGINS` cho đúng cặp địa chỉ triển khai.

Hướng dẫn tạo database, cấu hình biến môi trường, CORS và deploy từng project nằm trong [`DEPLOY_VERCEL.md`](DEPLOY_VERCEL.md).

## 🧩 Giới hạn hiện tại

- Danh sách tự động bỏ qua nguyên liệu tùy chọn và đưa ra cảnh báo nếu thiếu định lượng. Các đơn vị không quy đổi được có thể xuất hiện thành những dòng riêng.
- Kho cục bộ và kho trên bản demo dùng các cơ sở dữ liệu độc lập.
- Gợi ý của AI có thể sai. Kiểm tra lại nguyên liệu, dị ứng và hạn dùng trước khi nấu.
- Backend chưa có bộ kiểm thử tự động được cấu hình trong `npm test`.

## 👤 Tác giả

**Nguyễn Quang Vinh** · [GitHub](https://github.com/NguyenVinh68)

---

<p align="center"><sub>PantryPal · Từ nguyên liệu sẵn có đến bữa ăn trong tuần</sub></p>
