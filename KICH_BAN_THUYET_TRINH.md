# KỊCH BẢN THUYẾT TRÌNH - MUSIC MOBILE APP

---

## PHẦN 1: GIỚI THIỆU ỨNG DỤNG

**Xin chào thầy và các bạn!**

Hôm nay em xin được trình bày về dự án **Music Mobile App** - một ứng dụng nghe nhạc di động mà em đã phát triển.

### Ứng dụng này làm gì?

Đây là một ứng dụng nghe nhạc tương tự như Spotify hay Apple Music, nhưng được thiết kế đơn giản hơn, phù hợp cho một dự án học tập. Ứng dụng cho phép người dùng:

- **Nghe nhạc** với đầy đủ các tính năng như phát, tạm dừng, tua, lặp lại, xáo trộn
- **Tìm kiếm** bài hát, ca sĩ, album
- **Quản lý playlist** - tạo danh sách phát riêng, thêm bài hát yêu thích
- **Chat với AI** để tìm nhạc bằng ngôn ngữ tự nhiên
- **Quản lý tài khoản** - chỉnh sửa thông tin, đổi mật khẩu

Ứng dụng có thể chạy trên cả điện thoại Android, iOS và cả trình duyệt web.

### Công nghệ sử dụng

**Frontend:**
- **React Native** - Framework để phát triển ứng dụng di động đa nền tảng
- **Expo** - Platform và công cụ để phát triển React Native dễ dàng hơn
- **TypeScript** - Ngôn ngữ lập trình với kiểu dữ liệu an toàn
- **Expo Router** - Hệ thống điều hướng dựa trên file system

**Backend:**
- **Node.js** - Môi trường chạy JavaScript phía server
- **Express** - Framework web cho Node.js
- **MongoDB** - Cơ sở dữ liệu NoSQL
- **Mongoose** - Thư viện để làm việc với MongoDB

**AI:**
- **Groq API** - Dịch vụ AI để xử lý ngôn ngữ tự nhiên

**Deployment:**
- **Render.com** - Cloud hosting cho backend
- **MongoDB Atlas** - Cloud database

---

## PHẦN 2: DEMO CÁC CHỨC NĂNG VÀ GIAO DIỆN

### Công nghệ Frontend

Ứng dụng được xây dựng bằng **React Native** với **Expo**, cho phép viết code một lần và chạy trên nhiều nền tảng. Sử dụng **TypeScript** để đảm bảo code an toàn và dễ bảo trì. Giao diện được thiết kế với:

- **Expo Linear Gradient** - Tạo hiệu ứng gradient đẹp mắt
- **Expo AV** - Xử lý phát nhạc
- **React Native Reanimated** - Tạo animation mượt mà
- **React Native Gesture Handler** - Xử lý các cử chỉ vuốt, kéo
- **Expo Image** - Tối ưu hóa hiển thị hình ảnh
- **React Context API** - Quản lý state toàn cục (Audio, Auth, Chat)

### 2.1. Màn hình đăng nhập và đăng ký

*[Mở app và demo]*

Đầu tiên, khi mở ứng dụng, người dùng sẽ thấy màn hình đăng nhập. Nếu chưa có tài khoản, có thể đăng ký bằng email và mật khẩu.

Sau khi đăng nhập thành công, người dùng sẽ được chuyển đến màn hình chính.

### 2.2. Màn hình Home - Trang chủ

*[Chuyển đến màn hình Home]*

Đây là màn hình chính của ứng dụng. Ở đây người dùng có thể:

- **Xem các album mới** - danh sách các album mới nhất được hiển thị dạng cuộn ngang
- **Các ca sĩ nổi tiếng** - danh sách các ca sĩ nổi tiếng được hiển thị dạng cuộn ngang
- **Top Trending** - những bài hát đang hot nhất
- **Nhạc nghe gần đây** - lịch sử nghe nhạc của người dùng

Ở góc dưới màn hình có một thanh nhỏ hiển thị bài hát đang phát. Khi nhấn vào, sẽ mở ra màn hình phát nhạc đầy đủ.

### 2.3. Màn hình phát nhạc

*[Chọn một bài hát để phát]*

Khi người dùng chọn một bài hát, màn hình phát nhạc sẽ hiện ra với đầy đủ các tính năng:

- **Nút Play/Pause** - phát hoặc tạm dừng
- **Thanh tiến trình** - có thể kéo để tua đến vị trí bất kỳ trong bài hát
- **Nút lặp lại** - có 3 chế độ: không lặp, lặp tất cả, lặp một bài
- **Nút xáo trộn** - phát ngẫu nhiên các bài hát trong danh sách
- **Danh sách hàng đợi** - xem và quản lý các bài hát sắp phát
- **Hiển thị lời bài hát (Lyric)** - lời bài hát được hiển thị đồng bộ với nhạc, tự động cuộn theo thời gian phát

Giao diện có hiệu ứng gradient đẹp mắt và hiển thị ảnh bìa album.

### 2.4. Màn hình tìm kiếm

*[Chuyển đến màn hình Search]*

Màn hình tìm kiếm cho phép người dùng tìm kiếm theo nhiều danh mục:

- **Tất cả** - tìm trong toàn bộ dữ liệu
- **Ca sĩ** - chỉ tìm ca sĩ
- **Album** - chỉ tìm album
- **Bài hát** - chỉ tìm bài hát

Khi gõ từ khóa, kết quả sẽ hiển thị ngay lập tức. Ứng dụng cũng lưu lịch sử tìm kiếm để người dùng có thể nhanh chóng tìm lại những gì đã tìm trước đó.

### 2.5. Màn hình Playlist

*[Chuyển đến màn hình Playlist]*

Người dùng có thể tạo các playlist riêng của mình:

- **Tạo playlist mới** - đặt tên và mô tả
- **Thêm bài hát** vào playlist
- **Xóa bài hát** khỏi playlist
- **Xóa playlist** nếu không cần nữa

Có một playlist đặc biệt là **Favorites** - danh sách yêu thích, nơi người dùng có thể lưu những bài hát yêu thích nhất.

### 2.6. Màn hình tài khoản

*[Chuyển đến màn hình Account]*

Ở đây người dùng có thể:

- **Xem thông tin cá nhân** - tên, email, avatar
- **Chỉnh sửa profile** - thay đổi tên, upload ảnh đại diện
- **Đổi mật khẩu**
- **Xem thống kê** - số bài hát đã nghe, số playlist đã tạo
- **Cài đặt** - các tùy chọn khác

### 2.7. Màn hình lịch sử nghe nhạc

*[Chuyển đến màn hình History]*

Hiển thị tất cả các bài hát mà người dùng đã nghe, sắp xếp theo thời gian. Người dùng có thể nhấn vào bất kỳ bài hát nào để phát lại.

---

## PHẦN 3: BACKEND - THIẾT KẾ VÀ DEPLOYMENT

### 3.1. Backend được thiết kế như thế nào?

Backend của ứng dụng được xây dựng bằng **Node.js** và framework **Express 5.1.0**. Đây là một RESTful API, nghĩa là tất cả các chức năng đều được truy cập thông qua các đường dẫn URL chuẩn.

**Công nghệ Backend chi tiết:**

- **Node.js** - Môi trường runtime JavaScript phía server
- **Express 5.1.0** - Framework web framework nhẹ và linh hoạt
- **Mongoose 8.19.2** - ODM (Object Data Modeling) để làm việc với MongoDB
- **JWT (jsonwebtoken)** - Tạo và xác thực token bảo mật
- **bcrypt** - Mã hóa mật khẩu an toàn
- **CORS** - Cho phép frontend truy cập API từ các domain khác
- **dotenv** - Quản lý biến môi trường
- **SendGrid** - Dịch vụ gửi email (cho chức năng quên mật khẩu)
- **Cloudinary** - Lưu trữ và xử lý hình ảnh

**Các chức năng chính của backend:**

1. **Xác thực người dùng** - đăng ký, đăng nhập, quên mật khẩu
2. **Quản lý dữ liệu nhạc** - lấy danh sách bài hát, ca sĩ, album
3. **Quản lý playlist** - tạo, sửa, xóa playlist của người dùng
4. **Lưu lịch sử nghe nhạc** - ghi nhận những bài hát người dùng đã nghe
5. **Chat AI** - xử lý các yêu cầu từ AI chat

**Bảo mật:**

- Mật khẩu được mã hóa bằng thuật toán bcrypt trước khi lưu vào database
- Sử dụng JWT (JSON Web Token) để xác thực người dùng - mỗi khi đăng nhập, người dùng nhận được một token, và token này được gửi kèm trong mọi yêu cầu để chứng minh đã đăng nhập
- Token tự động được làm mới sau một khoảng thời gian để đảm bảo bảo mật

### 3.2. Server deployment

Backend được deploy lên **Render.com** - một dịch vụ cloud hosting miễn phí.

**Địa chỉ API:** `https://music-moblie-app.onrender.com/api`

Render.com tự động deploy code từ GitHub mỗi khi có thay đổi, rất tiện lợi. Server chạy 24/7 và tự động khởi động lại nếu có lỗi.

### 3.3. Cơ sở dữ liệu

Ứng dụng sử dụng **MongoDB** - một cơ sở dữ liệu NoSQL, lưu trữ dữ liệu dưới dạng JSON (BSON).

**MongoDB được host trên MongoDB Atlas** - dịch vụ cloud database của MongoDB, hoàn toàn miễn phí cho dự án nhỏ.

**Công nghệ Database:**
- **MongoDB** - NoSQL database linh hoạt, dễ mở rộng
- **Mongoose** - Thư viện giúp định nghĩa schema và validate dữ liệu
- **MongoDB Atlas** - Cloud-hosted MongoDB với backup tự động và bảo mật cao

**Các bảng dữ liệu chính:**

1. **Users** - lưu thông tin người dùng:
   - Email, tên, mật khẩu (đã mã hóa)
   - Ảnh đại diện
   - Thời gian tạo tài khoản

2. **Songs** - lưu thông tin bài hát:
   - Tên bài hát, ca sĩ, album
   - Link file nhạc, ảnh bìa
   - Thời lượng, lời bài hát

3. **Artists** - lưu thông tin ca sĩ:
   - Tên ca sĩ, tiểu sử
   - Ảnh đại diện
   - Danh sách bài hát

4. **Albums** - lưu thông tin album:
   - Tên album, mô tả
   - Ca sĩ, ngày phát hành
   - Ảnh bìa, danh sách bài hát

5. **Playlists** - lưu playlist của người dùng:
   - Tên playlist, mô tả
   - Danh sách bài hát
   - Người tạo

6. **History** - lưu lịch sử nghe nhạc:
   - Bài hát đã nghe
   - Thời gian nghe
   - Người dùng

Tất cả dữ liệu được lưu trữ an toàn trên cloud và có thể truy cập từ bất kỳ đâu.

---

## PHẦN 4: CHAT AI - TÍNH NĂNG ĐẶC BIỆT

### 4.1. Chat AI là gì?

Đây là tính năng đặc biệt của ứng dụng - cho phép người dùng tìm nhạc bằng cách **trò chuyện với AI** như đang nói chuyện với một người bạn.

Thay vì phải gõ từ khóa chính xác trong ô tìm kiếm, người dùng có thể nói tự nhiên như: "Tìm cho tôi bài hát buồn", "Phát bài Shape of You", "Gợi ý nhạc rock cho tôi".

### 4.2. Cách sử dụng Chat AI

*[Mở màn hình Chat AI]*

**Cách truy cập:**

- Từ màn hình Home, có một nút "Chat với AI" ở trên cùng
- Hoặc vào tab Chat ở thanh điều hướng dưới cùng

**Giao diện:**

Giao diện giống như một ứng dụng chat thông thường:
- Bên trái là tin nhắn của người dùng (màu xanh)
- Bên phải là phản hồi của AI (màu xám)
- Có ô nhập tin nhắn ở dưới cùng

**Các câu hỏi mẫu:**

Ứng dụng cung cấp sẵn một số câu hỏi gợi ý để người dùng dễ bắt đầu, ví dụ:
- "Gợi ý nhạc buồn cho tôi"
- "Bài hát hot nhất hiện tại"
- "Tìm album của Taylor Swift"

### 4.3. AI hiểu được những gì?

AI có thể hiểu nhiều loại yêu cầu:

**1. Yêu cầu phát nhạc:**
- "Phát bài [tên bài hát]"
- "Mở bài Shape of You"
- "Chơi bài hát này"

**2. Yêu cầu tìm kiếm:**
- "Tìm bài hát [tên]"
- "Tìm ca sĩ [tên ca sĩ]"
- "Tìm album [tên album]"

**3. Yêu cầu gợi ý:**
- "Gợi ý nhạc buồn"
- "Nhạc vui cho tôi"
- "Bài hát hot"
- "Nhạc mới"

**4. Tìm theo tâm trạng:**
- "Nhạc buồn"
- "Nhạc yêu đời"
- "Nhạc rock"
- "Nhạc EDM"

### 4.4. Phản hồi của AI

Khi AI tìm thấy kết quả, nó không chỉ trả lời bằng text, mà còn hiển thị:

- **Thẻ bài hát** - có ảnh bìa, tên bài, ca sĩ
- Người dùng có thể **nhấn trực tiếp vào thẻ** để phát bài hát ngay lập tức
- AI có thể trả về nhiều bài hát cùng lúc nếu phù hợp

**Ví dụ:**

*[Demo: Gõ "Gợi ý nhạc buồn"]*

AI sẽ trả lời: "Dưới đây là một số bài hát buồn mà bạn có thể thích:" và hiển thị các thẻ bài hát. Người dùng chỉ cần nhấn vào thẻ là có thể nghe ngay.

### 4.5. AI được tích hợp như thế nào?

**Công nghệ sử dụng:**

Ứng dụng sử dụng **Groq SDK (groq-sdk)** - một dịch vụ AI mạnh mẽ với tốc độ xử lý cực nhanh, cho phép xử lý ngôn ngữ tự nhiên rất tốt. Groq sử dụng các mô hình LLM (Large Language Model) để hiểu và phản hồi các yêu cầu của người dùng.

**Cách hoạt động:**

1. Người dùng gửi tin nhắn từ app
2. Backend nhận tin nhắn và gửi đến Groq API
3. Groq AI phân tích tin nhắn, hiểu ý định của người dùng
4. Backend tìm kiếm trong database dựa trên ý định đó
5. Kết quả được gửi về app và hiển thị cho người dùng

**AI có nhớ context:**

AI không chỉ hiểu từng câu hỏi riêng lẻ, mà còn nhớ được cuộc trò chuyện trước đó. Ví dụ:
- Người dùng: "Tìm bài hát của Taylor Swift"
- AI: [Hiển thị kết quả]
- Người dùng: "Phát bài đầu tiên"
- AI: [Hiểu được "bài đầu tiên" là bài trong kết quả vừa tìm]

Điều này làm cho trải nghiệm trò chuyện tự nhiên hơn nhiều.

---

## PHẦN 5: KẾT LUẬN

### Tóm tắt

Ứng dụng Music Mobile App là một dự án hoàn chỉnh với:

✅ **Frontend** - Giao diện đẹp, dễ sử dụng, chạy mượt trên nhiều nền tảng  
✅ **Backend** - API đầy đủ chức năng, bảo mật tốt  
✅ **Database** - Lưu trữ dữ liệu an toàn trên cloud  
✅ **AI Integration** - Tính năng chat AI độc đáo, giúp tìm nhạc dễ dàng hơn  
✅ **Deployment** - Đã deploy lên server thật, có thể sử dụng ngay

### Tổng hợp công nghệ đã sử dụng

**Frontend Stack:**
- React Native 0.81.5 + Expo SDK 54
- TypeScript 5.9.2
- Expo Router (File-based routing)
- React 19.1.0
- React Native Reanimated (Animations)
- Expo AV (Audio playback)
- React Context API (State management)

**Backend Stack:**
- Node.js
- Express 5.1.0
- MongoDB + Mongoose 8.19.2
- JWT (Authentication)
- bcrypt (Password hashing)
- Groq SDK (AI integration)
- SendGrid (Email service)
- Cloudinary (Image storage)

**Infrastructure:**
- Render.com (Backend hosting)
- MongoDB Atlas (Database hosting)
- GitHub (Version control & CI/CD)

### Hướng phát triển

Trong tương lai, ứng dụng có thể được mở rộng thêm:
- Phát nhạc nền khi tắt màn hình
- Tải nhạc để nghe offline
- Chia sẻ playlist với bạn bè
- Phát nhạc theo radio
- Và nhiều tính năng khác

---

**Cảm ơn thầy và các bạn đã lắng nghe!**

*[Mở phần hỏi đáp nếu có]*

