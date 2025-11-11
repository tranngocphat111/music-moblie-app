import { API_URL } from "@/constants/Api";

export interface User {
  _id: string;
  username: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export const loginUser = async (
  email: string,
  password: string
): Promise<AuthResponse> => {
  try {
    // Create timeout promise
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout: Kết nối quá lâu")), 10000)
    );

    // Create fetch promise
    const fetchPromise = fetch(`${API_URL}/users/sign-in`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    // Race between fetch and timeout
    const response = (await Promise.race([
      fetchPromise,
      timeoutPromise,
    ])) as Response;

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));

      // Xử lý các status codes cụ thể
      switch (response.status) {
        case 400:
          throw new Error(errorData.message || "Dữ liệu không hợp lệ");
        case 401:
          throw new Error("Email hoặc mật khẩu không chính xác");
        case 404:
          throw new Error("Tài khoản không tồn tại");
        case 429:
          throw new Error("Quá nhiều lần thử. Vui lòng thử lại sau");
        case 500:
        case 502:
        case 503:
          throw new Error("Lỗi server. Vui lòng thử lại sau");
        default:
          throw new Error(
            errorData.message || `Lỗi ${response.status}: Đăng nhập thất bại`
          );
      }
    }

    const data = await response.json();

    // Validate response structure
    if (!data.token || !data.user) {
      throw new Error("Phản hồi từ server không hợp lệ");
    }

    return data;
  } catch (error) {
    // Network errors
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }

    // Re-throw known errors
    if (error instanceof Error) {
      throw error;
    }

    // Unknown errors
    throw new Error("Đã xảy ra lỗi không xác định");
  }
};

export const registerUser = async (data: any): Promise<AuthResponse> => {
  try {
    // Create timeout promise
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout: Kết nối quá lâu")), 10000)
    );

    // Create fetch promise
    const fetchPromise = fetch(`${API_URL}/users/sign-up`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    // Race between fetch and timeout
    const response = (await Promise.race([
      fetchPromise,
      timeoutPromise,
    ])) as Response;

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));

      // Xử lý các status codes cụ thể
      switch (response.status) {
        case 400:
          throw new Error(errorData.message || "Dữ liệu đăng ký không hợp lệ");
        case 409:
          throw new Error("Email đã được sử dụng");
        case 422:
          throw new Error("Dữ liệu không đúng định dạng");
        case 429:
          throw new Error("Quá nhiều lần thử. Vui lòng thử lại sau");
        case 500:
        case 502:
        case 503:
          throw new Error("Lỗi server. Vui lòng thử lại sau");
        default:
          throw new Error(
            errorData.message || `Lỗi ${response.status}: Đăng ký thất bại`
          );
      }
    }

    const responseData = await response.json();

    // Validate response structure
    if (!responseData.token || !responseData.user) {
      throw new Error("Phản hồi từ server không hợp lệ");
    }

    return responseData;
  } catch (error) {
    // Network errors
    if (error instanceof TypeError && error.message.includes("fetch")) {
      throw new Error("Không thể kết nối đến server. Kiểm tra kết nối mạng");
    }

    // Re-throw known errors
    if (error instanceof Error) {
      throw error;
    }

    // Unknown errors
    throw new Error("Đã xảy ra lỗi không xác định");
  }
};

export const fetchUserByToken = async (token: string): Promise<User> => {
  const response = await fetch(`${API_URL}/users/me`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || "Xác thực phiên làm việc thất bại");
  }

  // Giả định API trả về trực tiếp đối tượng User
  return response.json();
};
