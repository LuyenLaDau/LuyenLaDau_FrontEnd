export function validateNewPassword(password: string): string | null {
  if (password.length < 8 || password.length > 64 || new TextEncoder().encode(password).length > 72
    || !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
    return "Mật khẩu phải từ 8 đến 64 ký tự, gồm ít nhất một chữ hoa, một chữ thường và một chữ số.";
  }
  return null;
}
