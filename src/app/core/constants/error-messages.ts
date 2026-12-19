export const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Tên đăng nhập hoặc mật khẩu không chính xác hoặc phiên làm việc đã hết hạn.',
  FORBIDDEN: 'Bạn không có quyền thực hiện chức năng này.',
  RESOURCE_NOT_FOUND: 'Không tìm thấy tài nguyên yêu cầu.',
  VALIDATION_ERROR: 'Dữ liệu không hợp lệ.',
  INTERNAL_ERROR: 'Lỗi máy chủ hệ thống.',
  BOOKING_TIME_CONFLICT: 'Thời gian đặt sân bị trùng lặp.',
  COURT_UNAVAILABLE: 'Sân không khả dụng trong khung giờ này.',
  COURT_UNSAN_SONG: 'Sân không khả dụng trong khung giờ này.',
  CUSTOMER_BLACKLISTED: 'Khách hàng nằm trong danh sách đen.',
  CUSTOMER_BLACKLIST: 'Khách hàng nằm trong danh sách đen.',
  INSUFFICIENT_STOCK: 'Số lượng trong kho không đủ.',
  PROMOTION_NOT_AVAILABLE: 'Khuyến mãi không khả dụng.',
  PROMOTION_NOT_SAN_SONG: 'Khuyến mãi không khả dụng.',

  'Refund must not exceed the deposit': 'Số tiền hoàn không được lớn hơn tiền cọc.',
  'Check-out time must be after start time': 'Giờ trả sân phải sau giờ bắt đầu.',
  'A khuyenmai has already been applied': 'Lịch này đã áp dụng một mã khuyến mãi.',

  'Invalid credentials': 'Tên đăng nhập hoặc mật khẩu không chính xác.',
  'Time range must not be null': 'Khung giờ không được để trống.',
  'Start time must be before end time': 'Giờ bắt đầu phải trước giờ kết thúc.',
  'Amount must not be null': 'Số tiền không được để trống.',
  'Amount must not be negative': 'Số tiền không được âm.',
  'Multiplier must not be negative': 'Hệ số nhân không được âm.',
  'Service item name must not be blank': 'Tên sản phẩm/dịch vụ không được để trống.',
  'Stock quantity must not be negative': 'Số lượng tồn kho không được âm.',
  'Promotion code must not be blank': 'Mã khuyến mãi không được để trống.',
  'Remaining quantity must not be negative': 'Số lượng còn lại không được âm.',
  'Payment amount must be positive': 'Số tiền thanh toán phải lớn hơn 0.',
  'Quantity must be positive': 'Số lượng phải lớn hơn 0.',
  'Booking is already cancelled': 'Đơn đặt sân đã bị hủy trước đó.',
  'Playing booking cannot be cancelled': 'Không thể hủy đơn đặt sân đang chơi.',
  'Booking code must not be blank': 'Mã đơn đặt sân không được để trống.',
  'Booking not found': 'Không tìm thấy đơn đặt sân.',
  'You cannot change the status of your own account': 'Bạn không thể khóa hoặc thay đổi trạng thái tài khoản của chính mình.',
  'You cannot change the role of your own account': 'Bạn không thể thay đổi vai trò của chính tài khoản mình.',
  'At least one active ADMIN account is required': 'Hệ thống phải còn ít nhất một tài khoản ADMIN đang hoạt động.'
};

export function getFriendlyErrorMessage(code?: string, defaultMessage?: string): string {
  // A known backend message is more specific than its code (most rule violations share VALIDATION_ERROR).
  if (defaultMessage && ERROR_MESSAGES[defaultMessage]) {
    return ERROR_MESSAGES[defaultMessage];
  }
  if (code && ERROR_MESSAGES[code]) {
    return ERROR_MESSAGES[code];
  }
  if (defaultMessage?.includes('Invalid credentials')) {
    return 'Tên đăng nhập hoặc mật khẩu không chính xác.';
  }
  return defaultMessage || 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.';
}
