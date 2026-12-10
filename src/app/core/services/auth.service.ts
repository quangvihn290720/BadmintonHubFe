import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay, tap } from 'rxjs/operators';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import { ApiResponse } from '../models/api-response.model';
import { AuthSession, BackendRole, LoginResponse, RefreshResponse } from '../models/auth.model';
import { BackendEmployee } from '../models/backend-api.model';
import { ApiConfigService } from './api-config.service';
import { getFriendlyErrorMessage } from '../constants/error-messages';
import { hasAdminAccessRole } from '../utils/backend-contract.utils';

export interface StaffMember {
  id: string;
  name: string;
  username: string;
  role: 'staff' | 'admin';
  backendRole?: BackendRole;
  status?: string;
  password?: string;
}

const toUiRole = (role?: string): 'staff' | 'admin' => {
  switch (role) {
    case 'THU_NGAN':
    case 'CASHIER':
      return 'staff';
    default:
      return 'admin';
  }
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly apiConfig = inject(ApiConfigService);
  private readonly STORAGE_KEY = 'badmintonhub_auth';
  private refreshInFlight$: Observable<string> | null = null;

  private readonly staffListSignal = signal<StaffMember[]>([]);
  readonly staffList = this.staffListSignal.asReadonly();
  readonly currentUser = signal<AuthSession | null>(this.readSession());

  constructor() {
    this.fetchStaff();
  }

  fetchStaff(): void {
    if (this.apiConfig.isMockMode() || !hasAdminAccessRole(this.readSession()?.backendRole)) {
      return;
    }

    (this.http.get(API_ENDPOINTS.STAFF.BASE) as Observable<ApiResponse<unknown[]>>)
      .pipe(
        catchError(() => of({
          success: false,
          code: 'ERROR',
          message: 'Error',
          data: [],
          timestamp: new Date().toISOString()
        }))
      )
      .subscribe(response => {
        const employees = (response.data || []) as BackendEmployee[];
        this.staffListSignal.set(employees.map(employee => this.toStaffMember(employee)));
      });
  }

  getAllStaff(): StaffMember[] {
    return [...this.staffListSignal()];
  }

  addStaff(staff: Omit<StaffMember, 'id'>): void {
    // Không giữ mật khẩu trong state của UI
    const { password: _password, ...withoutPassword } = staff;
    const local: StaffMember = { id: crypto.randomUUID(), ...withoutPassword };
    this.staffListSignal.update(list => [...list, local]);
    if (this.apiConfig.isMockMode()) {
      return;
    }

    const headers = new HttpHeaders({ 'Idempotency-Key': crypto.randomUUID() });
    (this.http.post(API_ENDPOINTS.ADMIN.EMPLOYEES, {
      fullName: staff.name,
      username: staff.username,
      password: staff.password,
      role: staff.role === 'admin' ? 'ADMIN' : 'THU_NGAN',
      status: 'ACTIVE'
    }, { headers }) as Observable<ApiResponse<BackendEmployee>>)
      .pipe(catchError(() => of(null)))
      .subscribe(response => {
        if (response?.data) {
          const saved = this.toStaffMember(response.data);
          this.staffListSignal.update(list => list.map(item => item.id === local.id ? saved : item));
        }
      });
  }

  updateStaff(updated: Partial<StaffMember> & { id: string }): void {
    const previousRole = this.staffListSignal().find(staff => staff.id === updated.id)?.role;
    this.staffListSignal.update(list => {
      const idx = list.findIndex(staff => staff.id === updated.id);
      if (idx === -1) {
        return list;
      }
      const copy = [...list];
      copy[idx] = { ...copy[idx], ...updated } as StaffMember;
      return copy;
    });

    if (this.apiConfig.isMockMode()) {
      return;
    }

    const existing = this.staffListSignal().find(staff => staff.id === updated.id);
    if (!existing) {
      return;
    }

    // Only call the API when the role really changed: QUAN_LY shows as 'admin' in the UI,
    // so re-sending it on every edit would silently promote a manager to ADMIN.
    if (!updated.role || updated.role === previousRole) {
      return;
    }
    const role = updated.role === 'admin' ? 'ADMIN' : 'THU_NGAN';
    (this.http.patch(API_ENDPOINTS.ADMIN.EMPLOYEE_ROLE(existing.id), { role }) as Observable<ApiResponse<BackendEmployee>>)
      .pipe(catchError(() => of(null)))
      .subscribe(() => this.fetchStaff());
  }

  deleteStaff(id: string): void {
    this.staffListSignal.update(list => list.filter(staff => staff.id !== id));
    if (this.apiConfig.isMockMode()) {
      return;
    }
    (this.http.patch(API_ENDPOINTS.ADMIN.EMPLOYEE_STATUS(id), { status: 'INACTIVE' }) as Observable<ApiResponse<BackendEmployee>>)
      .pipe(catchError(() => of(null)))
      .subscribe(response => {
        if (!response) {
          // Rejected (e.g. own account or last ADMIN): restore the row that was removed optimistically.
          this.fetchStaff();
        }
      });
  }

  login(username: string, password: string): Observable<{ success: boolean; message: string }> {
    this.apiConfig.setToken(null);
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return (this.http.post(API_ENDPOINTS.AUTH.LOGIN, { username, password }, { headers }) as Observable<ApiResponse<LoginResponse>>)
      .pipe(
        tap(response => {
          if (!response.success || !response.data?.accessToken) {
            return;
          }
          const data = response.data;
          this.storeSession({
            id: data.nhanvienId || data.employeeId || '',
            name: data.username,
            username: data.username,
            role: toUiRole(data.role),
            backendRole: data.role,
            accessToken: data.accessToken,
            expiresAt: Date.now() + data.expiresIn * 1000,
            refreshToken: data.refreshToken,
            refreshExpiresAt: data.refreshExpiresIn ? Date.now() + data.refreshExpiresIn * 1000 : undefined
          });
        }),
        map(response => ({
          success: response.success,
          message: response.message || 'Đăng nhập thành công.'
        })),
        catchError(err => {
          let errorMessage = 'Không thể kết nối đến máy chủ backend.';
          if (err.status === 401) {
            errorMessage = 'Tên đăng nhập hoặc mật khẩu không chính xác.';
          } else if (err.status === 400) {
            errorMessage = 'Dữ liệu đăng nhập không hợp lệ. Vui lòng thử lại.';
          } else if (err.error && typeof err.error === 'object') {
            errorMessage = getFriendlyErrorMessage(err.error.code, err.error.message);
          }
          return of({
            success: false,
            message: errorMessage
          });
        })
      );
  }

  /** Có refresh token còn hạn để xin access token mới hay không. */
  canRefresh(): boolean {
    const session = this.readSession();
    return !!session?.refreshToken && (session.refreshExpiresAt ?? 0) > Date.now();
  }

  /**
   * Xin cặp token mới bằng refresh token (backend xoay vòng refresh token mỗi lần dùng).
   * Nhiều request 401 cùng lúc chỉ gây ra một lần gọi /auth/refresh.
   */
  refreshAccessToken(): Observable<string> {
    const session = this.readSession();
    if (!session?.refreshToken) {
      return throwError(() => new Error('No refresh token'));
    }
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = (this.http.post(API_ENDPOINTS.AUTH.REFRESH, { refreshToken: session.refreshToken }) as Observable<ApiResponse<RefreshResponse>>)
        .pipe(
          map(response => {
            const data = response.data;
            if (!response.success || !data?.accessToken) {
              throw new Error('Refresh failed');
            }
            this.storeSession({
              ...session,
              accessToken: data.accessToken,
              expiresAt: Date.now() + data.expiresIn * 1000,
              refreshToken: data.refreshToken,
              refreshExpiresAt: Date.now() + data.refreshExpiresIn * 1000
            });
            return data.accessToken;
          }),
          finalize(() => {
            this.refreshInFlight$ = null;
          }),
          shareReplay(1)
        );
    }
    return this.refreshInFlight$;
  }

  logout(): void {
    const refreshToken = this.readSession()?.refreshToken;
    if (refreshToken && !this.apiConfig.isMockMode()) {
      // Thu hồi refresh token phía server (không chặn việc đăng xuất ở client)
      this.http.post(API_ENDPOINTS.AUTH.LOGOUT, { refreshToken }).pipe(catchError(() => of(null))).subscribe();
    }
    localStorage.removeItem(this.STORAGE_KEY);
    this.apiConfig.setToken(null);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    const session = this.readSession();
    if (!session?.accessToken) {
      return false;
    }
    return session.expiresAt > Date.now() || (!!session.refreshToken && (session.refreshExpiresAt ?? 0) > Date.now());
  }

  getCurrentStaff(): AuthSession | null {
    return this.readSession();
  }

  getCurrentSession(): AuthSession | null {
    return this.readSession();
  }

  getCurrentToken(): string | null {
    return this.apiConfig.token();
  }

  hasRole(role: BackendRole): boolean {
    return this.readSession()?.backendRole === role;
  }

  hasAnyRole(roles: BackendRole[]): boolean {
    const role = this.readSession()?.backendRole;
    return !!role && roles.includes(role);
  }

  getStaffName(): string {
    return this.readSession()?.name || 'Nhân viên';
  }

  private storeSession(session: AuthSession): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(session));
    this.apiConfig.setToken(session.accessToken);
    this.currentUser.set(session);
  }

  private readSession(): AuthSession | null {
    const data = localStorage.getItem(this.STORAGE_KEY);
    if (!data) {
      return null;
    }
    try {
      return JSON.parse(data) as AuthSession;
    } catch {
      localStorage.removeItem(this.STORAGE_KEY);
      return null;
    }
  }

  private toStaffMember(employee: BackendEmployee): StaffMember {
    const name = employee.ten || employee.fullName || employee.username;
    const backendRole = (employee.vaiTro || employee.role || 'THU_NGAN') as BackendRole;
    return {
      id: employee.id,
      name,
      username: employee.username,
      role: toUiRole(backendRole),
      backendRole,
      status: employee.trangThai || employee.status
    };
  }
}
