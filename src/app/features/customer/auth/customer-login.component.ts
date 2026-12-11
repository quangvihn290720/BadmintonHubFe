import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { CourtBoardPreviewComponent } from '../../../shared/components/court-board-preview/court-board-preview.component';
import { AppIconComponent } from '../../../shared/components/app-icon/app-icon.component';
import { CustomerAuthService } from '../../../core/customer/customer-auth.service';
import { customerErrorMessage } from '../../../core/customer/customer-errors';

@Component({
  selector: 'app-customer-login',
  standalone: true,
  imports: [CourtBoardPreviewComponent, ReactiveFormsModule, RouterLink, AppIconComponent],
  templateUrl: './customer-login.component.html',
  styleUrl: './customer-auth.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerLoginComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(CustomerAuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });
  readonly submitted = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly needsVerification = signal(false);
  readonly info = signal<string | null>(this.route.snapshot.queryParamMap.get('verified') ? 'Email đã được xác thực. Bạn có thể đăng nhập.' : null);
  readonly resending = signal(false);

  invalid(name: 'email' | 'password'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.submitted());
  }

  submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.needsVerification.set(false);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email.trim(), password).subscribe({
      next: () => this.router.navigate(['/khach/dat-san']),
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(customerErrorMessage(err));
        this.needsVerification.set(err instanceof HttpErrorResponse && err.error?.code === 'EMAIL_NOT_VERIFIED');
      }
    });
  }

  resend(): void {
    const email = this.form.controls.email.value.trim();
    if (!email || this.resending()) {
      return;
    }
    this.resending.set(true);
    this.auth.resendVerification(email).subscribe({
      next: () => {
        this.resending.set(false);
        this.error.set(null);
        this.info.set('Nếu tài khoản tồn tại và chưa xác thực, email xác thực mới đã được gửi.');
      },
      error: (err: unknown) => {
        this.resending.set(false);
        this.error.set(customerErrorMessage(err));
      }
    });
  }
}
