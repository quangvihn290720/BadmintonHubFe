import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, defer, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { CustomerAuthService } from './customer-auth.service';
import { ApiEnvelope, CustomerBooking, CustomerCourt, CustomerDeposit, DepositQuote, OccupiedSlot } from './customer.models';

/** API đặt sân của khách. Mọi request mang token của khách; hết hạn thì tự refresh và gửi lại 1 lần. */
@Injectable({ providedIn: 'root' })
export class CustomerApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(CustomerAuthService);

  courts(): Observable<CustomerCourt[]> {
    return this.authed(headers => this.http.get<ApiEnvelope<CustomerCourt[]>>(this.auth.url('/courts'), { headers, context: this.auth.context }));
  }

  availability(date: string): Observable<OccupiedSlot[]> {
    return this.authed(headers => this.http.get<ApiEnvelope<OccupiedSlot[]>>(this.auth.url('/availability'), { headers, params: { date }, context: this.auth.context }));
  }

  myBookings(): Observable<CustomerBooking[]> {
    return this.authed(headers => this.http.get<ApiEnvelope<CustomerBooking[]>>(this.auth.url('/bookings'), { headers, context: this.auth.context }));
  }

  createBooking(loaisanId: string, startTime: string, endTime: string): Observable<CustomerBooking> {
    return this.authed(headers => this.http.post<ApiEnvelope<CustomerBooking>>(this.auth.url('/bookings'), { loaisanId, startTime, endTime }, { headers, context: this.auth.context }));
  }

  cancel(id: string, reason: string): Observable<CustomerBooking> {
    return this.authed(headers => this.http.post<ApiEnvelope<CustomerBooking>>(this.auth.url(`/bookings/${id}/cancel`), { reason }, { headers, context: this.auth.context }));
  }

  checkIn(id: string): Observable<CustomerBooking> {
    return this.authed(headers => this.http.post<ApiEnvelope<CustomerBooking>>(this.auth.url(`/bookings/${id}/check-in`), null, { headers, context: this.auth.context }));
  }

  /** Tiền sân dự tính và tiền cọc tối thiểu do backend tính (đúng số sẽ được kiểm khi đặt). */
  depositQuote(loaisanId: string, startTime: string, endTime: string): Observable<DepositQuote> {
    return this.authed(headers => this.http.get<ApiEnvelope<DepositQuote>>(this.auth.url('/deposit-quote'), { headers, params: { loaisanId, startTime, endTime }, context: this.auth.context }));
  }

  deposit(id: string): Observable<CustomerDeposit> {
    return this.authed(headers => this.http.get<ApiEnvelope<CustomerDeposit>>(this.auth.url(`/bookings/${id}/deposit`), { headers, context: this.auth.context }));
  }

  /** Chỉ có ở môi trường demo: giả lập ngân hàng báo đã nhận tiền cọc. */
  simulateDeposit(id: string): Observable<CustomerBooking> {
    return this.authed(headers => this.http.post<ApiEnvelope<CustomerBooking>>(this.auth.url(`/bookings/${id}/deposit/simulate`), null, { headers, context: this.auth.context }));
  }

  private authed<T>(send: (headers: HttpHeaders) => Observable<ApiEnvelope<T>>): Observable<T> {
    const withToken = (token: string) => send(new HttpHeaders({ Authorization: `Bearer ${token}` })).pipe(map((res: ApiEnvelope<T>) => res.data));
    return defer(() => {
      const token = this.auth.accessToken();
      return token ? withToken(token) : this.auth.refresh().pipe(switchMap(withToken));
    }).pipe(
      catchError((err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 401) {
          return this.auth.refresh().pipe(
            switchMap(withToken),
            catchError(refreshErr => {
              this.auth.logout();
              return throwError(() => refreshErr);
            })
          );
        }
        if (!(err instanceof HttpErrorResponse)) {
          // Không còn refresh token hợp lệ
          this.auth.logout();
        }
        return throwError(() => err);
      })
    );
  }
}
