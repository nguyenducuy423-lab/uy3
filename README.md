# HỆ THỐNG QUẢN LÝ KHO & QC - NISSEI ELECTRIC

## 1. Cấu trúc thư mục chia nhỏ theo Module
- `backend/database.py`: Khởi tạo 10 bảng cơ sở dữ liệu SQLite (`nissei_wms.db`) và dữ liệu mẫu.
- `backend/auth.py`: Xác thực phiên đăng nhập và kiểm soát phân quyền chặt chẽ (`admin`, `warehouse`, `qc`).
- `backend/simulator.py`: Tiến trình nền giả lập máy đo lực phá tự động trả kết quả mỗi **10 giây/lần**.
- `backend/routers/users_router.py`: Quản lý User (Admin) và Đổi mật khẩu cá nhân (tất cả tài khoản).
- `backend/routers/inventory_router.py`: Tra cứu, Nhập kho, Xuất hàng, Tồn kho LOTNO, Hàng hỏng & nhập lại.
- `backend/routers/labels_po_module.py`: Quản lý Tem bọc/thùng, Tem đã xóa, Đơn hàng PO.
- `backend/routers/qc_router.py`: Master đóng gói & màu tem, Dữ liệu máy đo lực, Cấu hình & Sao lưu SQLite (Admin).
- `frontend/js/modules/`: Tách riêng 5 module giao diện JS tương ứng từng nhóm nghiệp vụ để dễ bảo trì, nâng cấp.

## 2. Hướng dẫn chạy trực tiếp trên máy (VS Code / Windows / Mac)
1. Giải nén thư mục dự án và mở bằng **Visual Studio Code**.
2. Trên **Windows**: Nhấp đúp file `run_windows.bat` (hoặc mở Terminal trong VS Code gõ `pip install -r requirements.txt` rồi chạy `python -m uvicorn backend.main:app --reload`).
3. Trên **macOS / Linux**: Chạy `bash run_mac_linux.sh`.
4. Mở trình duyệt tại địa chỉ: `http://127.0.0.1:8000`
   - Tài khoản Admin: `admin` / `123456`
   - Tài khoản NV Kho: `kho01` / `123456`
   - Tài khoản NV QC: `qc01` / `123456`
