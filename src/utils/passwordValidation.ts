export function validateNewPassword(password: string): string | null {
  if (password.length < 8 || password.length > 64 || new TextEncoder().encode(password).length > 72) return "Mật khẩu phải từ 8 đến 64 ký tự. Nếu dùng ký tự đặc biệt hoặc có dấu, hãy chọn mật khẩu ngắn hơn.";
  if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) return "Mật khẩu phải gồm chữ hoa, chữ thường và số.";
  return null;
}
