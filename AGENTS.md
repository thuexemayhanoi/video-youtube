# AGENTS.md

Repo gồm nhiều xưởng độc lập. Tìm xưởng của việc đang làm, đọc hướng dẫn của xưởng đó rồi mới sửa.

| Xưởng | Dùng cho | Đọc trước |
|---|---|---|
| `horror_studio/` | Phim kinh dị Mỹ 8–15 phút, ảnh AI chân thực, 1080p30 | [horror_studio/AGENTS.md](horror_studio/AGENTS.md) |
| `studio/` | Skills, QA, danh mục công cụ dùng chung | [studio/AGENTS.md](studio/AGENTS.md) |
| `cine3d/`, `toon/` | Phim 3D và hoạt hình 2D | `cine3d/README.md`, `toon/README.md` |
| `ytstudio/`, `channels/` | Video đa kênh | [README.md](README.md) |

## Luật chung

- Đẩy tệp vào `toon/*queue/`, `toon/artq/`, `cine3d/*queue/`, `cine3d/opus3d/queue/`, `*/jobs/` hoặc `tasks/inbox/` sẽ **khởi động render thật**. Không làm khi chưa được giao.
- Làm trên nhánh riêng; không force-push; không gộp vào `main` khi chủ repo chưa duyệt.
- Không API trả phí, không GPU thuê khi chưa được duyệt. Repo đang công khai: không commit khoá, token, kịch bản riêng tư.
