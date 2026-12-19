import { HttpErrorResponse } from '@angular/common/http';

/** Chuyển lỗi từ API sang thông điệp tiếng Việt dễ hiểu cho khách. */
export function customerErrorMessage(err: unknown, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại.'): string {
  if (!(err instanceof HttpErrorResponse)) {
    return fallback;
  }
  if (err.status === 0) {
    return 'Không kết nối được máy chủ. Kiểm tra mạng và thử lại.';
  }
  if (err.status === 429) {
    const retry = err.headers?.get('Retry-After');
    return retry ? `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${retry} giây.` : 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.';
  }
  const body = (err.error ?? {}) as { code?: string; message?: string };
  const message = body.message ?? '';
  switch (body.code) {
    case 'EMAIL_NOT_VERIFIED':
      return 'Email chưa được xác thực. Vui lòng mở email xác thực hoặc gửi lại email.';
    case 'DUPLICATE_RESOURCE':
      return 'Email hoặc số điện thoại đã được đăng ký.';
    case 'BOOKING_TIME_CONFLICT':
      return 'Khung giờ này vừa có người đặt. Vui lòng chọn giờ khác.';
    case 'COURT_UNSAN_SONG':
      return 'Sân này đang tạm ngưng phục vụ.';
    case 'CUSTOMER_BLACKLIST':
      return 'Tài khoản đang bị hạn chế đặt sân. Vui lòng liên hệ quầy.';
    case 'RESOURCE_NOT_FOUND':
      return 'Không tìm thấy lịch đặt.';
    case 'UNAUTHORIZED':
      return message === 'Invalid credentials' ? 'Email hoặc mật khẩu không đúng.' : 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.';
    case 'FORBIDDEN':
      return message === 'Payment simulation is disabled'
        ? 'Môi trường này không hỗ trợ mô phỏng thanh toán.'
        : 'Tài khoản không có quyền thực hiện thao tác này.';
    case 'VALIDATION_ERROR':
      return translateValidation(message);
  }
  return fallback;
}

const VALIDATION_MESSAGES: Array<[RegExp, string]> = [
  [/Full name/i, 'Họ tên không hợp lệ (chỉ gồm chữ cái và khoảng trắng).'],
  [/Phone number/i, 'Số điện thoại không hợp lệ (ví dụ 0912345678).'],
  [/Email is invalid/i, 'Email không hợp lệ.'],
  [/at least 8 characters/i, 'Mật khẩu phải có ít nhất 8 ký tự.'],
  [/letters and digits/i, 'Mật khẩu phải gồm cả chữ và số.'],
  [/verification token/i, 'Liên kết xác thực không hợp lệ hoặc đã hết hạn. Hãy gửi lại email xác thực.'],
  [/in the future/i, 'Giờ bắt đầu phải ở tương lai.'],
  [/30 days/i, 'Chỉ được đặt trước tối đa 30 ngày.'],
  [/duration/i, 'Thời lượng đặt sân từ 30 phút đến 4 giờ.'],
  [/Online cancellation/i, 'Chỉ được hủy online trước giờ chơi ít nhất 2 tiếng. Vui lòng liên hệ quầy.'],
  [/Self check-in/i, 'Chỉ check-in được trong khoảng 30 phút trước đến 15 phút sau giờ bắt đầu.'],
  [/already cancelled/i, 'Lịch này đã được hủy trước đó.'],
  [/Deposit has not been paid/i, 'Lịch này chưa được cọc nên chưa thể check-in.'],
  [/deposit deadline has passed/i, 'Đã quá hạn chuyển khoản cọc. Lịch sẽ được hủy, vui lòng đặt lại.'],
  [/not awaiting a deposit/i, 'Lịch này đã được cọc hoặc đã bị hủy.'],
  [/unpaid bookings/i, 'Bạn đang giữ 3 lịch chưa cọc. Hãy chuyển khoản cọc hoặc hủy bớt rồi đặt tiếp.'],
  [/No pending deposit payment/i, 'Không còn yêu cầu thanh toán cọc cho lịch này.'],
  [/Deposit must be at least/i, 'Số tiền cọc thấp hơn mức tối thiểu.'],
  [/Only deposited lichdat can be checked in/i, 'Lịch này không ở trạng thái có thể check-in.'],
  [/Playing lichdat cannot be cancelled|Completed lichdat/i, 'Lịch đã bắt đầu hoặc hoàn thành nên không thể hủy.'],
];

function translateValidation(message: string): string {
  const hit = VALIDATION_MESSAGES.find(([pattern]) => pattern.test(message));
  return hit ? hit[1] : 'Dữ liệu chưa hợp lệ, vui lòng kiểm tra lại.';
}
