# 🍛 Cơm Tấm Sài Gòn Simulator (`quan-com-tam`)

> **Game mô phỏng kinh doanh (Tycoon) & quản lý chuỗi quán Cơm Tấm đậm chất Sài Gòn** — nơi bạn bắt đầu từ một quán nhỏ trong hẻm Xóm Chiếu, tự tay canh lửa bếp than hồng, lắp dĩa sườn bì chả chuẩn vị, thiết kế mặt bằng, đi chợ sáng, điều phối nhân sự AI và mở rộng thành chuỗi thương hiệu trải dài 4 tuyến đường nổi tiếng Sài Gòn.

🔗 **Chơi trực tiếp (Live Demo):** [https://quan-com-tam.vercel.app](https://quan-com-tam.vercel.app)

![React](https://img.shields.io/badge/React-19.0-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-5.1-443E38?style=flat-square)
![Canvas 2D](https://img.shields.io/badge/HTML5_Canvas-60fps-E34F26?style=flat-square)
![Web Audio API](https://img.shields.io/badge/Web_Audio_API-Procedural_SFX-F59E0B?style=flat-square)

---

## 1. Tổng quan lối chơi

Mỗi ngày kinh doanh tại **Cơm Tấm Sài Gòn Simulator** diễn ra theo nhịp sống quen thuộc của một quán cơm tấm chính hiệu:

1. **Chuẩn bị buổi sáng (`05:30`)**: Sắp xếp bàn ghế và đồ trang trí trong **Build Mode**, mở rộng mặt bằng hoặc khu bếp, đi **Chợ Sáng** nhập nguyên liệu theo giá biến động hằng ngày, chạy chiến dịch **Quảng cáo** và tuyển/đào tạo **Nhân sự AI**.
2. **Đón khách & Đứng bếp (`06:30 – 21:00`)**: Nướng sườn trên bếp than theo thời gian thực, gắp sườn vàng thơm đúng thời điểm vào khay giữ nóng, lắp dĩa cơm theo đúng yêu cầu từng nhóm khách hàng (từ khách quen, dân văn phòng đến Shipper và Food Reviewer), dọn dĩa bẩn trên bàn để đón lượt khách kế tiếp.
3. **Chốt sổ cuối ngày (`21:00`)**: Tổng kết doanh thu, tiền tip, chi phí nguyên liệu, mặt bằng, lương nhân viên, lợi nhuận chạy nền từ các chi nhánh khác, hao hụt thực phẩm tươi và tích lũy danh tiếng sao (`★`) để mở rộng chuỗi.

---

## 2. Các tính năng cốt lõi

### 🔥 Nướng sườn canh lửa & Lắp dĩa Suất Đặc Biệt
- **Bếp than trực quan**: Đặt sườn sống lên vỉ, theo dõi thanh nhiệt qua 3 vùng **Còn sống → Vàng thơm (`60–80%`, mở rộng khi nâng cấp Ướp mật ong) → Cháy khét**. Gắp đúng vùng vàng giúp thưởng tip; để cháy phải vứt thùng rác và tốn nguyên liệu.
- **Lắp dĩa & Suất Đặc Biệt (Full Topping)**: Kết hợp linh hoạt `Cơm tấm`, `Sườn nướng`, `Bì`, `Chả trứng`, `Ốp la` và `Canh chua / Đồ chua`. Tỉ lệ khách gọi **Suất Đặc Biệt** tăng dần theo **Điểm Thẩm Mỹ**, cấp quán, chiến dịch quảng cáo, danh tiếng sao và vị trí tuyến đường.
- **Tủ kính Topping Đôi**: Hỗ trợ thao tác **Lắp nhanh** tăng tốc độ ra món vào giờ cao điểm.

### 🪑 Build Mode theo lưới & Điểm Thẩm Mỹ (Ambiance)
- **Lưới xây dựng trực quan**: Đặt, di chuyển, xoay (`R`) hoặc bán lại đồ đạc hoàn **70% giá**. Hiển thị bóng xem trước xanh/đỏ theo thời gian thực.
- **3 nhóm nội thất & thiết bị**:
  - *Bàn ghế & Bếp*: Bàn inox, Bàn gỗ Sài Gòn xưa (`+15%` tiền tip), Bếp đơn, Bếp 3 vỉ, Tủ cơm, Thùng rác.
  - *Tiện nghi*: Quạt đứng (`+15%` kiên nhẫn), Máy lạnh (`+35%` kiên nhẫn).
  - *Trang trí (Điểm Thẩm Mỹ)*: Chậu cây xanh, Tranh Sài Gòn xưa, Đèn lồng vàng, Bàn thờ Ông Địa - Thần Tài, Đèn Neon Cơm Tấm. Mỗi **20 Điểm Thẩm Mỹ** cộng thêm `+5% kiên nhẫn`, `+4% tiền tip` và `+3% tỉ lệ Suất Đặc Biệt`.
- **Mở rộng 4 cấp mặt bằng & Khu bếp**: Mở rộng không gian từ `12×9` lên `16×11`, `20×13` (tách **Quầy Mang Đi** riêng cho Shipper) và `24×15` mà không làm mất đồ đạc đã đặt; nâng cấp Bếp than, Khay giữ nóng và Máy phát điện dự phòng.

### 🧺 Chợ sáng, Quảng cáo & Biến cố mỗi ngày
- **Chợ Sáng & Tồn kho**: Giá nguyên liệu (`Sườn`, `Gạo tấm`, `Bì`, `Chả`, `Trứng`, `Canh & Rau`) biến động **±15%** mỗi sáng. Cuối ngày hàng tươi hao hụt **50%** (riêng Gạo tấm bảo quản 100%). Hỗ trợ nút **Nhập nhanh đủ bán** và mua gấp khi hết hàng giữa ca.
- **Quảng cáo (Marketing)**: Gồm chiến dịch ngắn hạn theo ngày (*Phát tờ rơi ngã tư*, *Booking TikTok/Facebook Review*, *Tặng trà đá + khăn lạnh*) và nâng cấp thương hiệu vĩnh viễn (*Bảng hiệu Hộp đèn*, *Menu Combo Đặc Biệt*, *Đồng phục & Bao bì in logo*).
- **Biến cố & 4 nhóm khách hàng**:
  - Thời tiết & sự kiện ngẫu nhiên mỗi ngày (*Nắng đẹp*, *Mưa lớn*, *Giá thịt tăng*, *Hội chợ văn phòng*, *Cúp điện giờ trưa* làm tắt quạt/máy lạnh nếu chưa có máy phát điện).
  - 4 nhóm khách riêng biệt: **Khách quen**, **Dân văn phòng** (ưu tiên giờ trưa), **Shipper Mang Đi**, và **Food Reviewer** (`+0.4★` và tăng lưu lượng khách ngày hôm sau nếu phục vụ tốt, `-0.5★` nếu để đợi bỏ về).

### 🤖 Nhân sự AI, Bàn bẩn & Chống cháy sườn
- **3 vị trí nhân sự AI** (tuyển dụng & nâng cấp Lv1–Lv3):
  - **Phụ bếp**: Tự động gắp sườn chín vào khay giữ nóng và đặt sườn mới lên vỉ trống.
  - **Chạy bàn**: Tự động di chuyển theo A* đi **dọn dĩa bẩn** và **bưng dĩa cơm** tới bàn khách.
  - **Thu ngân**: Tăng tốc độ dùng bữa và quay vòng bàn (`+10%` mỗi cấp).
- **Cơ chế Bàn bẩn**: Khách ngồi ăn xong rời đi sẽ để lại dĩa bẩn (`DỌN BÀN!`), ngăn khách mới ngồi vào cho tới khi người chơi chạm 1 lần trên Canvas để dọn hoặc Chạy bàn AI tới xử lý.
- **Tự động tạm dừng**: Lắng nghe `visibilitychange` và `window.blur` để tự chuyển sang `PAUSED` khi chuyển tab trình duyệt, tránh cháy sườn hàng loạt.

### 🗺️ Chuỗi 4 tuyến đường Sài Gòn & Quản lý chạy nền
Mở khóa dần theo **Ngân quỹ chung** và **Danh tiếng sao**:
1. **Hẻm Xóm Chiếu (Quận 4)** — *Quán Khởi Nghiệp* (nền gạch bông cổ điển, giá `x1.0`, khách `x1.0`).
2. **Đường Nguyễn Trãi (Q.1 – Q.5)** — *Phố Mua Sắm & Văn Phòng* (gạch men sáng, giá `x1.25`, khách `x1.35`).
3. **Đường Phan Xích Long (Phú Nhuận)** — *Thiên Đường Ẩm Thực* (đá granite vàng ấm, giá `x1.45`, khách `x1.6`).
4. **Đại Lộ Lê Lợi / Thảo Điền** — *Flagship Cao Cấp* (nền gỗ sang trọng, giá `x1.75`, khách `x1.8`, bonus Suất Đặc Biệt `+40%`).
- Mỗi chi nhánh lưu riêng layout nội thất, cấp mở rộng, bếp và nhân sự; có thể thuê **Quản lý chi nhánh** để các quán không trực tiếp đứng bếp tự vận hành chạy nền và báo cáo lãi/lỗ cuối ngày.

### 💾 Lưu tiến độ `.json` & Tối ưu Mobile (`< 768px`)
- **Tự động lưu (`quan_com_tam_save_v1`)**: Lưu toàn bộ dữ liệu thương hiệu vào `localStorage` mỗi khi chốt sổ cuối ngày hoặc thoát Build Mode; màn hình Title tự nhận diện để hiện nút **Tiếp tục điều hành chuỗi**.
- **Hộp thoại Cài đặt (⚙️)**: Hỗ trợ **Xuất file sao lưu (`.json`)**, **Nhập file sao lưu (`.json`)** có kiểm tra cấu trúc an toàn, **Xóa dữ liệu & Chơi lại** (xác nhận 2 bước) và **Hướng dẫn nhanh 3 bước**.
- **Giao diện Mobile (`< 768px`)**: Tự động chia dọc nửa trên Canvas – nửa dưới bảng điều khiển với **2 tab chuyển nhanh (Bếp than / Trạm lắp ráp)** kèm badge đếm số sườn chín & đơn chờ, vùng chạm tối thiểu `44×44px` và modal cuộn dọc mượt mà không tràn ngang.

---

## 3. Công nghệ & Kiến trúc kỹ thuật

| Thành phần | Công nghệ / Giải pháp | Vai trò trong dự án |
| :--- | :--- | :--- |
| **UI & State** | React 19, TypeScript, Tailwind CSS v4, Zustand 5 | Giao diện phản hồi nhanh; tách state vận hành theo từng `branchId` và ngân quỹ/quảng cáo dùng chung toàn chuỗi |
| **Đồ họa 2D** | HTML5 Canvas 2D (`requestAnimationFrame`, `dpr <= 2`) | Vẽ quán, hiệu ứng khói than, hạt lấp lánh, chữ nổi, nhân vật/khách hàng với depth-sorting theo trục Y ở 60fps |
| **Tối ưu Render** | Direct DOM `ref` polling (`80ms`) | Thanh nhiệt bếp than cập nhật mượt mà không gây re-render React ở 60fps |
| **Tìm đường & Build** | Thuật toán **A\* 4 hướng** & **BFS** (`validateLayout`) | Khách hàng và Chạy bàn AI tự né vật phẩm; BFS kiểm tra thông đường từ cửa tới tất cả bàn và khu bếp trước khi mở cửa |
| **Hành vi AI** | Finite State Machine (FSM) | Chạy bàn AI vận hành theo chu trình `IDLE -> CLEAN_TABLE -> SERVE_ORDER` |
| **Âm thanh** | Web Audio API (`soundEngine`) | Tổng hợp toàn bộ hiệu ứng tiếng xèo sườn nướng, chuông cửa, gắp dĩa, dọn bàn, cảnh báo cháy và thu tiền không cần file audio ngoài |

---

## 4. Cấu trúc thư mục & Cài đặt cục bộ

### 📂 Cấu trúc thư mục thực tế

```text
quan-com-tam/
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx                       # Layout chính, phím tắt toàn cục, tab Mobile & auto-pause chuyển tab
    ├── index.css                     # Cấu hình Tailwind CSS v4 & typography
    ├── main.tsx                      # Điểm khởi chạy React
    ├── assets/
    │   └── images/
    │       └── saigon_com_tam_hero_1796475070115.jpg
    ├── components/
    │   ├── BuildToolbar.tsx          # Thanh Build Mode, đặt/xoay/bán nội thất & mở modal quản trị sáng
    │   ├── ChainModal.tsx            # Bản đồ chuỗi 4 chi nhánh Sài Gòn & thuê Quản lý chạy nền
    │   ├── DaySummaryModal.tsx       # Bảng chốt sổ cuối ngày 21:00 & nâng cấp quán
    │   ├── ExpansionModal.tsx        # Nâng cấp mặt bằng 4 cấp & công suất khu bếp
    │   ├── GrillPanel.tsx            # Bảng điều khiển bếp than & khay giữ nóng
    │   ├── MarketingModal.tsx        # Chiến dịch quảng cáo ngắn hạn & nâng cấp thương hiệu
    │   ├── MarketModal.tsx           # Chợ sáng biến động giá & quản lý tồn kho
    │   ├── PauseAndGameOverModal.tsx # Hộp thoại Tạm dừng & Kết thúc khi hết vốn
    │   ├── PlatePreviewSvg.tsx       # Xem trước dĩa cơm tấm đang lắp ráp bằng SVG
    │   ├── PrepStation.tsx           # Trạm chọn khách, chọn topping & giao món
    │   ├── SettingsModal.tsx         # Xuất/Nhập sao lưu .json, xóa dữ liệu 2 bước & hướng dẫn 3 bước
    │   ├── ShopCanvas.tsx            # Wrapper Canvas gắn vòng lặp 60fps & ResizeObserver
    │   ├── StaffModal.tsx            # Tuyển dụng & nâng cấp Phụ bếp, Chạy bàn, Thu ngân AI
    │   ├── TitleScreen.tsx           # Màn hình chào, nhận diện bản lưu localStorage
    │   └── TopHud.tsx                # Thanh HUD thông số chuỗi, đồng hồ, tốc độ 1x/2x, âm thanh & cài đặt
    ├── data/
    │   ├── branches.ts               # Dữ liệu 4 tuyến đường Sài Gòn & mô phỏng lợi nhuận chạy nền
    │   ├── events.ts                 # Danh mục biến cố thời tiết / sự kiện ngày & cúp điện
    │   ├── expansions.ts             # Thông số mở rộng mặt bằng 4 cấp, vỉ bếp & khay giữ nóng
    │   ├── furniture.ts              # Danh mục bàn ghế, bếp, tiện nghi, trang trí & tính Điểm Thẩm Mỹ
    │   ├── marketing.ts              # Chiến dịch quảng cáo & công thức tỉ lệ Suất Đặc Biệt
    │   └── menu.ts                   # Thực đơn, nguyên liệu chợ sáng, khách hàng & cấu hình kinh tế
    ├── engine/
    │   ├── gameLoop.ts               # Vòng lặp Canvas 60fps, xử lý chuột/chạm & kéo thả Build Mode
    │   ├── pathfinding.ts            # Thuật toán tìm đường A* 4 hướng & BFS kiểm tra thông thoáng lối đi
    │   ├── renderer.ts               # Bộ vẽ Canvas 2D toàn bộ quán, món ăn, bàn bẩn, khách & nhân viên
    │   ├── sound.ts                  # Bộ tổng hợp âm thanh Web Audio API
    │   └── staffAI.ts                # Định nghĩa vai trò nhân sự AI, FSM & tính vị trí đứng
    ├── store/
    │   └── useGameStore.ts           # Zustand Store trung tâm điều phối toàn bộ gameplay & chuỗi
    └── utils/
        └── saveSystem.ts             # Hệ thống lưu/nạp/validate dữ liệu v1 (localStorage & .json)
```

### 🚀 Cài đặt & Chạy cục bộ

Yêu cầu **Node.js** (khuyến nghị `>= 18`).

```bash
# 1. Cài đặt dependencies
npm install --legacy-peer-deps

# 2. Khởi chạy server phát triển (http://localhost:3000)
npm run dev
```

Các lệnh hữu ích khác:
- `npm run lint` — Kiểm tra kiểu TypeScript (`tsc --noEmit`).
- `npm run build` — Build bản production vào thư mục `dist/`.
- `npm run preview` — Xem trước bản build production.

### ⌨️ Phím tắt nhanh trong game
- **`1 – 0`**: Đặt sườn / Gắp sườn chín / Vứt sườn cháy theo số thứ tự vỉ bếp.
- **`Tab`**: Chuyển nhanh sang khách hàng đang đợi tiếp theo.
- **`Enter`**: Giao dĩa cơm đã lắp ráp cho khách đang chọn.
- **`Space` / `Esc`**: Tạm dừng hoặc tiếp tục (hoặc hủy thao tác trong Build Mode).
- **`B`**: Bật/tắt Build Mode ở pha chuẩn bị sáng.
- **`R`**: Xoay đồ đạc 90° trong Build Mode.
