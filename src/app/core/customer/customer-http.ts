import { HttpContextToken } from '@angular/common/http';

/**
 * Đánh dấu request thuộc khu vực khách hàng: interceptor của app nhân viên sẽ không gắn
 * token nhân viên và không xử lý đăng xuất nhân viên cho các request này.
 */
export const CUSTOMER_REQUEST = new HttpContextToken<boolean>(() => false);
