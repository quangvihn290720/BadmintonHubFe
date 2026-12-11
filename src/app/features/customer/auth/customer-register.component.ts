import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CourtBoardPreviewComponent } from '../../../shared/components/court-board-preview/court-board-preview.component';
import { AppIconComponent } from '../../../shared/components/app-icon/app-icon.component';
import { CustomerAuthService } from '../../../core/customer/customer-auth.service';
import { customerErrorMessage } from '../../../core/customer/customer-errors';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('password')?.value;
  const confirm = group.get('confirmPassword')?.value;
  return password && confirm && password !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-customer-register',
  standalone: true,
  imports: [CourtBoardPreviewComponent, ReactiveFormsModule, RouterLink, AppIconComponent],
  templateUrl: './customer-register.component.html',
  styleUrl: './customer-auth.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerRegisterComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(CustomerAuthService);

  /** Khớp ràng buộc phía server (họ tên chữ cái, SĐT VN, mật khẩu 8–72 ký tự có chữ và số). */
  readonly form = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(100), Validators.pattern(/^[\p{L}\p{M} .'-]{2,100}$/u)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    phoneNumber: ['', [Validators.required, Validators.pattern(/^(\+84|0)[0-9]{9,10}$/)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(/^(?=.*\p{L})(?=.*\d).+$/u)]],
    confirmPassword: ['', [Validators.required]]
  }, { validators: passwordsMatch });

  readonly submitted = signal(false);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly registeredEmail = signal<string | null>(null);
  readonly resendState = signal<'idle' | 'sending' | 'sent'>('idle');

  invalid(name: 'fullName' | 'email' | 'phoneNumber' | 'password' | 'confirmPassword'): boolean {
    const c = this.form.controls[name];
    const mismatch = name === 'confirmPassword' && this.form.hasError('mismatch');
    return (c.invalid || mismatch) && (c.touched || this.submitted());
  }

  submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.loading()) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    const { fullName, email, phoneNumber, password } = this.form.getRawValue();
    this.auth.register({ fullName: fullName.trim(), email: email.trim(), phoneNumber: phoneNumber.trim(), password }).subscribe({
      next: result => {
        this.loading.set(false);
        this.registeredEmail.set(result.email);
        this.form.reset();
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(customerErrorMessage(err));
      }
    });
  }

  resend(): void {
    const email = this.registeredEmail();
    if (!email || this.resendState() === 'sending') {
      return;
    }
    this.resendState.set('sending');
    this.auth.resendVerification(email).subscribe({
      next: () => this.resendState.set('sent'),
      error: (err: unknown) => {
        this.resendState.set('idle');
        this.error.set(customerErrorMessage(err));
      }
    });
  }
}
