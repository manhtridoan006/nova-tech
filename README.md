# NOVA TECH — Website Bán Thiết Bị Công Nghệ

Dự án Bài tập lớn môn **Công nghệ phần mềm** — xây dựng website bán thiết bị công nghệ (**Nova Tech**) bằng PHP 8, MySQL/MariaDB và HTML/CSS/JavaScript, vận hành theo quy trình **Agile/Scrum** trên Jira kết hợp quản lý mã nguồn trên GitHub.

## Thành viên & Phân công

| STT | Thành viên | Vai trò | Nhiệm vụ chính |
| :---: | :--- | :--- | :--- |
| 1 | **Trí** *(Nhóm trưởng)* | Team Leader / Scrum Master | Quản lý Jira, điều phối 4 Sprint, review/merge PR, tổng hợp báo cáo |
| 2 | **Đạt** | Business Analyst (BA) | Đặc tả yêu cầu (SRS), sơ đồ Use Case, ERD, Sequence, Data Dictionary |
| 3 | **Vinh** | UI/UX Designer | Thiết kế giao diện Figma, xây dựng Slide thuyết trình (Canva) |
| 4 | **Tuấn Anh** | QA / Tester | Xây dựng kịch bản kiểm thử, thực thi test, log Bug & báo cáo kiểm thử |
| 5 | **Thông** | Developer | Thiết kế CSDL MySQL, phát triển mã nguồn web (Khách hàng & Admin), fix bug |

## Cấu trúc thư mục

```text
nova-tech/
├── docs/       # Tài liệu SRS, sơ đồ phân tích thiết kế, báo cáo đồ án
├── design/     # Link thiết kế Figma (v1, v2) và Slide thuyết trình
├── testing/    # Kịch bản kiểm thử và báo cáo kết quả kiểm thử (Excel)
└── web/    # Mã nguồn website PHP/MySQL (cập nhật theo từng Sprint)
## Tiến độ thực hiện (4 Sprints)

| Sprint | Mục tiêu chính | Trạng thái |
| :---: | :--- | :---: |
| **Sprint 1** | Khởi tạo Repo & Jira; Đặc tả SRS & Use Case (`docs/`); Figma v1 (`design/`); Kịch bản kiểm thử trắng (`testing/`); Khởi tạo Core & CSDL MySQL (`website/`). | ✅ Hoàn thành |
| **Sprint 2** | Thiết kế chi tiết (ERD, Sequence, Data Dictionary); Figma v2; Phân hệ Khách hàng (Storefront); Kiểm thử đợt  & log Bug trên Jira. | ⏳ Đang thực hiện |
| **Sprint 3** | Phân hệ Quản trị (Admin), Doanh nghiệp & Deploy; Sửa lỗi trọng yếu & Re-test. | ⬜ Chưa bắt đầu |
| **Sprint 4** | Tổng hợp báo cáo kiểm thử  Hướng dẫn cài đặt XAMPP; Slide thuyết trình (Canva) & Báo cáo đồ án tổng hợp. | ⬜ Chưa bắt đầu |
