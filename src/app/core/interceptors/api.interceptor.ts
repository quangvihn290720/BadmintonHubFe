import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { ApiConfigService } from '../services/api-config.service';
import { AuthService } from '../services/auth.service';
import { getFriendlyErrorMessage } from '../constants/error-messages';
import { CUSTOMER_REQUEST } from '../customer/customer-http';

const AUTH_PATHS = ['/auth/login', '/auth/refresh', '/auth/logout'];

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const apiConfig = inject(ApiConfigService);
  const authService = inject(AuthService);
  let apiReq = req;
  const isAuthRequest = AUTH_PATHS.some(path => req.url.includes(path));
  const isLoginRequest = req.url.includes('/auth/login');

  // Khu vực khách hàng tự quản lý token và lỗi của mình
  if (req.context.get(CUSTOMER_REQUEST)) {
    return next(req.clone({ setHeaders: { 'X-Request-Id': crypto.randomUUID() } }));
  }

  if (req.url.startsWith('/')) {
    apiReq = req.clone({
      url: `${apiConfig.backendUrl()}${req.url}`
    });
  }

  const headers: Record<string, string> = {
    'X-Request-Id': crypto.randomUUID()
  };

  if (!apiConfig.isMockMode() && !isAuthRequest) {
    const token = apiConfig.token();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  apiReq = apiReq.clone({ setHeaders: headers });

  const handleError = (err: HttpErrorResponse) => {
    let errorMsg = 'Đã xảy ra lỗi kết nối hệ thống.';

    if (err.status === 0) {
      errorMsg = 'Không thể kết nối đến máy chủ Backend.';
    } else if (err.status === 401) {
      if (isLoginRequest) {
        errorMsg = 'Tên đăng nhập hoặc mật khẩu không chính xác.';
      } else {
        errorMsg = 'Phiên đăng nhập đã hết hạn hoặc không hợp lệ.';
        authService.logout();
      }
    } else if (err.status === 403) {
      errorMsg = 'Bạn không có quyền thực hiện chức năng này.';
    } else if (err.status === 404) {
      errorMsg = 'Tài nguyên không tồn tại trên hệ thống.';
    } else if (err.status === 429) {
      errorMsg = 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.';
    } else if (err.status >= 500) {
      errorMsg = `Lỗi máy chủ hệ thống (${err.status}).`;
    } else if (err.error && typeof err.error === 'object') {
      const errObj = err.error as { code?: string; message?: string };
      errorMsg = getFriendlyErrorMessage(errObj.code, errObj.message);
    } else if (err.message) {
      errorMsg = err.message;
    }

    if (!isLoginRequest) {
      apiConfig.triggerError(errorMsg);
    }
    return throwError(() => err);
  };

  return next(apiReq).pipe(
    catchError((err: HttpErrorResponse) => {
      // Access token hết hạn (15 phút): dùng refresh token xin token mới rồi gửi lại request một lần.
      if (err.status === 401 && !isAuthRequest && !apiConfig.isMockMode() && authService.canRefresh()) {
        return authService.refreshAccessToken().pipe(
          catchError(() => handleError(err)),
          switchMap(token => next(apiReq.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
            catchError((retryErr: HttpErrorResponse) => handleError(retryErr))
          ))
        );
      }
      return handleError(err);
    })
  );
};
