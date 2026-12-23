# FretLab v18 — hướng dẫn chạy local

Mã nguồn gốc được xuất nguyên vẹn từ Git của website FretLab phiên bản 18.
Commit: 056f4c902c66891a022119220f12b2f6320324e3
Website: https://fretlab-guitar-bass-studio.middleoctet256.chatgpt.site

## Chạy trên Windows (macOS/Linux tương tự)
1. Giải nén ZIP, mở thư mục FretLab-v18 bằng VS Code hoặc File Explorer.
2. Mở Terminal/PowerShell tại thư mục FretLab-v18. Cần Python 3 (kiểm tra bằng py --version hoặc python --version).
3. Windows: chạy
   py -m http.server 8000 --directory dist
   Nếu không có lệnh py, thử python -m http.server 8000 --directory dist.
   macOS/Linux: chạy
   python3 -m http.server 8000 --directory dist
4. Mở http://localhost:8000/ trong Chrome, Edge hoặc Firefox.
5. Dừng server: Ctrl+C trong Terminal. Nếu cổng 8000 bận, dùng 8001 và mở localhost:8001.

Không phải chạy npm install, không cần build hoặc backend riêng. Có thể dùng tiện ích Live Server trong VS Code để phục vụ thư mục dist nếu đã cài. Nên chạy HTTP server thay vì mở index.html bằng file://, vì Web Worker, storage và các tính năng nhập dữ liệu có thể gặp hạn chế với file://.

## Xem/chỉnh sửa
Mở dist/index.html, dist/style.css hoặc các tệp JavaScript trong VS Code.
Sau khi sửa, lưu rồi tải lại trình duyệt. Việc chạy/sửa bản local không sửa website đang hoạt động.
.openai/hosting.json là cấu hình hosting gốc, không cần dùng để chạy local; không sử dụng để đăng đè website.

## Các chức năng và giới hạn local
- Fretboard, Piano, Builder, Theory, Ear training, giao diện song ngữ và các bài mẫu có sẵn hoạt động bằng HTML/CSS/JavaScript trên trình duyệt.
- Âm thanh tạo bằng Web Audio; cần bấm nút để trình duyệt cho phép phát.
- Bài hát tự thêm, tiến độ, cài đặt và cơ sở dữ liệu nhập vào được lưu trong localStorage/IndexedDB của trình duyệt, theo từng origin. Dữ liệu cá nhân đã lưu trên website/thiết bị cũ không nằm trong ZIP, không tự đồng bộ sang localhost.
- Tìm kiếm HarmonyDB, tra cứu dữ liệu Spotify/Chordonomicon và nhập URL cần kết nối mạng, nguồn ngoài còn hoạt động và cho phép CORS. Spotify không phải một dịch vụ phát nhạc hay kho hợp âm được nhúng đầy đủ. Có thể nhập dữ liệu CSV nếu có tệp phù hợp.
- Các tệp gốc gồm 14 tệp tracked trong commit (13 trong dist và 1 manifest hosting); README này được thêm riêng chỉ để hướng dẫn. Không bao gồm Git history, thông tin xác thực, dữ liệu trình duyệt hoặc bộ dữ liệu bên ngoài.

## Tệp chính
- index.html: điểm vào và thứ tự tải script
- style.css: toàn bộ giao diện và responsive
- app.js: điều hướng, fretboard, audio, ear training
- builder.js: tạo vòng hợp âm
- piano.js: bàn phím tương tác
- songs.js: sổ bài hát, nhập và xem hợp âm, hướng dẫn nhạc cụ
- theory.js: modes, quan hệ hòa âm, Circle of Fifths
- theory-guide.js: lộ trình nhạc lý, bài tập, ví dụ nghe
- vi.js: ngôn ngữ EN/VI
- curriculum.js: nội dung giáo trình có sẵn (một số module ẩn trong UI)
- discovery.js: các tính năng tìm kiếm & nguồn nhập dữ liệu hợp âm
- spotify-local.js: cơ sở dữ liệu tra cứu Spotify/Chordonomicon cục bộ
- chord-csv-worker.js: xử lý CSV trong Web Worker
