import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay } from 'rxjs/operators';
import { ApiConfigService } from '../services/api-config.service';
import { CUSTOMER_REQUEST } from './customer-http';
import { ApiEnvelope, CustomerRegisterRequest, CustomerRegistrationResult, CustomerSession, CustomerTokenPair } from './customer.models';

/** Phiên đăng nhập của khách hàng, tách biệt hoàn toàn với phiên nhân viên. */
@Injectable({ providedIn: 'root' })
export class CustomerAuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiConfig = inject(ApiConfigService);
  private readonly STORAGE_KEY = 'badmintonhub_customer_session';
  private refreshInFlight$: Observable<string> | null = null;

  readonly session = signal<CustomerSession | null>(this.read());
  readonly isLoggedIn = computed(() => {
    const s = this.session();
    return !!s && (s.expiresAt > Date.now() || s.refreshExpiresAt > Date.now());
  });

  url(path: string): string {
    return `${this.apiConfig.backendUrl()}/customer${path}`;
  }

  get context(): HttpContext {
    return new HttpContext().set(CUSTOMER_REQUEST, true);
  }

  register(request: CustomerRegisterRequest): Observable<CustomerRegistrationResult> {
    return this.http.post<ApiEnvelope<CustomerRegistrationResult>>(this.url('/auth/register'), request, { context: this.context })
      .pipe(map((res: ApiEnvelope<CustomerRegistrationResult>) => res.data));
  }

  login(email: string, password: string): Observable<void> {
    return this.http.post<ApiEnvelope<CustomerTokenPair>>(this.url('/auth/login'), { email, password }, { context: this.context })
      .pipe(map((res: ApiEnvelope<CustomerTokenPair>) => this.store(res.data)));
  }

  verifyEmail(token: string): Observable<void> {
    return this.http.post<ApiEnvelope<string>>(this.url('/auth/verify-email'), { token }, { context: this.context })
      .pipe(map(() => undefined));
  }

  resendVerification(email: string): Observable<void> {
    return this.http.post<ApiEnvelope<string>>(this.url('/auth/resend-verification'), { email }, { context: this.context })
      .pipe(map(() => undefined));
  }

  accessToken(): string | null {
    const s = this.session();
    return s && s.expiresAt > Date.now() + 5000 ? s.accessToken : null;
  }

  /** Xin access token mới bằng refresh token (rotation phía server); nhiều lời gọi đồng thời dùng chung 1 request. */
  refresh(): Observable<string> {
    const s = this.session();
    if (!s?.refreshToken || s.refreshExpiresAt <= Date.now()) {
      return throwError(() => new Error('No refresh token'));
    }
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = (this.http.post<ApiEnvelope<CustomerTokenPair>>(
        `${this.apiConfig.backendUrl()}/auth/refresh`, { refreshToken: s.refreshToken }, { context: this.context }) as Observable<ApiEnvelope<CustomerTokenPair>>)
        .pipe(
          map((res: ApiEnvelope<CustomerTokenPair>) => {
            this.store(res.data);
            return res.data.accessToken;
          }),
          finalize(() => (this.refreshInFlight$ = null)),
          shareReplay(1)
        );
    }
    return this.refreshInFlight$ as Observable<string>;
  }

  logout(redirect = true): void {
    const refreshToken = this.session()?.refreshToken;
    if (refreshToken) {
      this.http.post(`${this.apiConfig.backendUrl()}/auth/logout`, { refreshToken }, { context: this.context })
        .pipe(catchError(() => of(null))).subscribe();
    }
    localStorage.removeItem(this.STORAGE_KEY);
    this.session.set(null);
    if (redirect) {
      this.router.navigate(['/khach/dang-nhap']);
    }
  }

  private store(pair: CustomerTokenPair): void {
    const session: CustomerSession = {
      accountId: pair.subjectId,
      email: pair.username,
      accessToken: pair.accessToken,
      expiresAt: Date.now() + pair.expiresIn * 1000,
      refreshToken: pair.refreshToken,
      refreshExpiresAt: Date.now() + pair.refreshExpiresIn * 1000
    };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(session));
    this.session.set(session);
  }

  private read(): CustomerSession | null {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CustomerSession) : null;
    } catch {
      return null;
    }
  }
}
