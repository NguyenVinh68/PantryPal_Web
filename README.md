# 🥕 PantryPal

**Ứng dụng quản lý kho thực phẩm và lên kế hoạch bữa ăn**

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20.19%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-compatible-4479A1?logo=mysql&logoColor=white)
![AI](https://img.shields.io/badge/AI-Groq-F55036)

PantryPal giúp bạn theo dõi thực phẩm trong kho, lưu công thức từ nguyên liệu sẵn có, lập kế hoạch bữa ăn và tạo danh sách mua sắm. Ứng dụng có giao diện React, API Express, cơ sở dữ liệu MySQL-compatible và trợ lý nấu ăn AI dùng Groq.

## 🔗 Bản chạy trực tuyến

- **Giao diện:** [pantrypal-web-flax.vercel.app](https://pantrypal-web-flax.vercel.app)
- **Kiểm tra API và database:** [pantrypal-api.vercel.app/api/health](https://pantrypal-api.vercel.app/api/health)

---

## 📚 Mục lục

- [Tính năng](#-tính-năng)
- [Giao diện](#-giao-diện)
- [Công nghệ](#-công-nghệ)
- [Cấu trúc dự án](#-cấu-trúc-dự-án)
- [Yêu cầu](#-yêu-cầu)
- [Cài đặt và chạy local](#-cài-đặt-và-chạy-local)
- [Cấu hình môi trường](#-cấu-hình-môi-trường)
- [API](#-api)
- [Triển khai lên Vercel](#-triển-khai-lên-vercel)
- [Nhật ký thay đổi](#-nhật-ký-thay-đổi)
- [Quyền riêng tư và lưu ý](#-quyền-riêng-tư-và-lưu-ý)
- [Tác giả](#-tác-giả)

---

## ✨ Tính năng

| Khu vực | Chức năng |
|---|---|
| **Tài khoản** | Đăng ký, đăng nhập và quản lý phiên đăng nhập bằng JWT. |
| **Kho thực phẩm** | Thêm, sửa, xóa, tìm kiếm nguyên liệu; lưu loại thực phẩm, số lượng, đơn vị, vị trí và hạn dùng. Ba ô tóm tắt *Đã hết hạn / Sắp hết hạn / Còn hạn* vừa đếm số lượng vừa bấm để lọc bảng. |
| **Công thức** | Tạo công thức từ nguyên liệu trong kho, xem nguyên liệu có sẵn/còn thiếu và quản lý công thức cá nhân. |
| **Bạn bè và chia sẻ** | Tìm người dùng, gửi và xử lý lời mời kết bạn; chia sẻ công thức với bạn bè và lưu công thức được chia sẻ thành bản riêng. |
| **Thực đơn** | Lập kế hoạch bữa ăn theo ngày và bữa (sáng/trưa/tối/phụ), chọn số khẩu phần cho từng món. |
| **Danh sách mua sắm** | Tạo danh sách thủ công hoặc từ kế hoạch bữa ăn, cập nhật trạng thái đã mua. |
| **Trợ lý AI** | Gợi ý món từ kho nguyên liệu và trả lời câu hỏi về nấu ăn bằng tiếng Việt qua Groq. Chỉ hoạt động sau khi người dùng đồng ý gửi dữ liệu kho; câu trả lời hiển thị có định dạng (tiêu đề, chữ đậm, danh sách). |
| **Tổng quan** | Số nguyên liệu trong kho, sắp hết hạn, đã quá hạn, số nhóm thực phẩm và danh sách nguyên liệu gần nhất. |

---

## 🎨 Giao diện

- Phong cách "bếp nhà": nền giấy ấm, màu chủ đạo xanh lá `#1f5f45`, điểm nhấn cam `#e0673a`, font **Be Vietnam Pro** hiển thị tốt tiếng Việt.
- Thanh điều hướng bên trái có icon; trên điện thoại (≤ 900px) chuyển thành thanh trên cùng cuộn ngang.
- Trang đăng nhập/đăng ký có khối giới thiệu tính năng bên cạnh form.
- Hạn dùng được tô màu theo tình trạng: đỏ (hết hạn), cam (sắp hết hạn), xanh (còn hạn), xám (chưa cập nhật).
- Bấm **Sửa** hoặc **Chi tiết** sẽ tự cuộn tới form/khối chi tiết; ngày hiển thị dạng `dd/mm/yyyy`.
- Kiểm tra ở các độ rộng 375px, 1024px và 1366px: không có trang nào bị tràn ngang.

---

## 🧰 Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Frontend | React 19, React Router, Vite 8, Axios |
| Backend | Node.js, Express 5, JWT, bcryptjs |
| Cơ sở dữ liệu | MySQL-compatible, `mysql2`; có thể dùng MySQL hoặc TiDB Cloud |
| AI | Groq Chat Completions API |
| Triển khai | Vercel cho frontend và API; MySQL-compatible database trên cloud |

---

## 📁 Cấu trúc dự án

```text
PantryPal/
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
```

---

## ✅ Yêu cầu

- Node.js **20.19 trở lên** hoặc **22.12 trở lên**.
- npm.
- MySQL 8-compatible hoặc TiDB Cloud.
- Khóa Groq nếu muốn dùng tính năng AI.

---

## 🚀 Cài đặt và chạy local

### 1. Tạo cơ sở dữ liệu

Khởi động MySQL, sau đó chạy `backend/database/schema.sql` bằng MySQL Workbench, TiDB SQL Editor hoặc MySQL CLI. Schema sẽ tạo database `pantrypal` cùng các bảng cần thiết.

### 2. Cấu hình backend

PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Mở `backend/.env`, điền thông tin kết nối cơ sở dữ liệu và `JWT_SECRET`. Thêm `GROQ_API_KEY` nếu muốn bật AI. Sau đó chạy migration và API:

```powershell
npm run migrate
npm run dev
```

API chạy mặc định tại <http://localhost:5000>. Có thể kiểm tra kết nối database tại <http://localhost:5000/api/health>.

### 3. Chạy giao diện

Mở cửa sổ terminal thứ hai từ thư mục dự án:

```powershell
cd frontend
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị trong terminal, thường là <http://localhost:5173>. Khi chạy ở chế độ development, frontend mặc định gọi API tại `http://localhost:5000/api`.

### 4. Tạo bản build frontend

```powershell
cd frontend
npm run build
```

Các lệnh lint và preview:

```powershell
npm run lint
npm run preview
```

---

## ⚙️ Cấu hình môi trường

Mẫu biến backend nằm trong [`backend/.env.example`](backend/.env.example). Không commit tệp `.env` hoặc đưa khóa bí mật vào mã frontend.

| Biến | Mục đích |
|---|---|
| `DB_HOST` | Host của MySQL/TiDB |
| `DB_PORT` | Cổng database; MySQL thường dùng `3306`, TiDB Cloud thường dùng `4000` |
| `DB_USER` | Tài khoản database |
| `DB_PASSWORD` | Mật khẩu database |
| `DB_NAME` | Tên database, mặc định `pantrypal` |
| `DB_SSL` | Bật TLS cho database cloud bằng `true` |
| `PORT` | Cổng chạy API, mặc định `5000` |
| `CORS_ORIGINS` | Danh sách origin frontend được phép, ngăn cách bằng dấu phẩy |
| `JWT_SECRET` | Chuỗi bí mật dùng ký JWT; hãy tạo chuỗi riêng, khó đoán |
| `JWT_EXPIRES_IN` | Thời hạn JWT, ví dụ `7d` |
| `GROQ_API_KEY` | Khóa Groq; chỉ đặt ở backend/Vercel API |
| `GROQ_MODEL` | Tên model Groq, mặc định `openai/gpt-oss-20b` |
| `VITE_API_URL` | URL API đầy đủ kết thúc bằng `/api`; chỉ cần đặt khi frontend không dùng URL mặc định |

Ví dụ giá trị cho **frontend local** nếu muốn khai báo URL API tường minh trong `frontend/.env.local`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Khi triển khai hai project riêng trên Vercel, đặt `VITE_API_URL` trong Environment Variables của project frontend thành URL API production, ví dụ `https://pantrypal-api.vercel.app/api`. Đặt origin của frontend vào `CORS_ORIGINS` trong project backend, không thêm dấu `/` cuối địa chỉ.

---

## 🔌 API

API có tiền tố `/api`. Ngoại lệ là `GET /api/health`. Đăng ký và đăng nhập không cần JWT; các endpoint ứng dụng còn lại yêu cầu header:

```http
Authorization: Bearer <JWT>
```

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
| POST | `/api/recipes` | Tạo công thức; nguyên liệu phải chọn từ kho của tài khoản |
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

---

## ☁️ Triển khai lên Vercel

PantryPal dùng hai Vercel project nối với repository này:

| Project | Thư mục gốc | Địa chỉ |
|---|---|---|
| `pantrypal-web` | `frontend` | [pantrypal-web-flax.vercel.app](https://pantrypal-web-flax.vercel.app) |
| `pantrypal-api` | `backend` | [pantrypal-api.vercel.app](https://pantrypal-api.vercel.app/api/health) |

Mỗi lần push lên nhánh `main`, Vercel tự build và deploy lại cả hai project. Các nhánh khác tạo bản Preview riêng. API cần MySQL-compatible database có thể truy cập từ cloud (ví dụ TiDB Cloud).

Hướng dẫn tạo database, cấu hình biến môi trường, CORS và deploy từng project nằm trong [`DEPLOY_VERCEL.md`](DEPLOY_VERCEL.md).

---

## 🔐 Quyền riêng tư và lưu ý

- Không đưa `.env`, `GROQ_API_KEY`, mật khẩu database hoặc `JWT_SECRET` lên GitHub. Các tệp `.env` đã được loại trừ trong `.gitignore`.
- API key Groq chỉ được backend sử dụng; không đặt khóa trong biến `VITE_*` vì các biến đó được đóng gói vào frontend.
- Khi dùng tính năng AI, câu hỏi, một phần lịch sử hội thoại và tối đa 60 nguyên liệu trong kho (tên, loại, số lượng, đơn vị, hạn dùng) được gửi từ backend đến Groq để tạo câu trả lời.
- AI có thể trả lời sai. Hãy tự kiểm tra dị ứng, hạn sử dụng và hướng dẫn an toàn thực phẩm trước khi nấu.
- Database cloud mới chỉ có schema; dữ liệu local không tự động được chuyển lên.

---

## 📝 Nhật ký thay đổi

### Tháng 12/2026 — Giao diện mới và sửa lỗi

- Thiết kế lại toàn bộ giao diện (xem mục [Giao diện](#-giao-diện)).
- **Sửa lỗi hạn dùng lệch 1 ngày:** cột `DATE` của MySQL trước đây bị chuyển sang giờ UTC nên ở múi giờ Việt Nam (UTC+7) nhập ngày 11 lại hiện ngày 10. Backend giờ trả ngày dạng `YYYY-MM-DD` (`dateStrings` trong `backend/src/config/db.js`).
- Nút **Lưu bản sao** ở trang Bạn bè chuyển ngay sang **Đã lưu** sau khi lưu, không cần tải lại trang.
- Trang Tổng quan hiển thị đúng nhóm thực phẩm và số nhóm (trước đây luôn là "Chưa phân loại" và 0).
- Câu trả lời AI hiển thị định dạng Markdown thay vì ký hiệu `**`, `###`.
- Danh sách mua sắm không còn giữ thông báo cũ sau khi đánh dấu đã mua.

---

## 👤 Tác giả

**Nguyễn Quang Vinh**  
GitHub: [github.com/NguyenVinh68](https://github.com/NguyenVinh68)

*PantryPal là dự án học tập và thực hành phát triển ứng dụng web full-stack.*

