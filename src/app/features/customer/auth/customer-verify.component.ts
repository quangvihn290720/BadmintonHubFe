import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CourtBoardPreviewComponent } from '../../../shared/components/court-board-preview/court-board-preview.component';
import { AppIconComponent } from '../../../shared/components/app-icon/app-icon.component';
import { CustomerAuthService } from '../../../core/customer/customer-auth.service';
import { customerErrorMessage } from '../../../core/customer/customer-errors';

@Component({
  selector: 'app-customer-verify',
  standalone: true,
  imports: [CourtBoardPreviewComponent, RouterLink, AppIconComponent],
  template: `
    <div class="auth-page">
      <div class="auth-main">
      <div class="auth-card">
        <div class="brand">
          <div class="brand-mark"><app-icon name="sports_tennis" [size]="24" /></div>
          <div><h1>BadmintonHub</h1><p>Xác thực tài khoản</p></div>
        </div>
        @switch (state()) {
          @case ('loading') {
            <div class="alert alert-info" role="status"><app-icon name="hourglass_top" [size]="18" /><span>Đang xác thực email…</span></div>
          }
          @case ('success') {
            <div class="alert alert-success" role="status"><app-icon name="verified" [size]="18" /><span>Email đã được xác thực. Bạn có thể đăng nhập để đặt sân.</span></div>
            <a class="btn-primary-block" routerLink="/khach/dang-nhap" style="margin-top: 16px; text-decoration: none">Đăng nhập</a>
          }
          @case ('error') {
            <div class="alert alert-error" role="alert"><app-icon name="error" [size]="18" /><span>{{ error() }}</span></div>
            <div class="footer-links"><a routerLink="/khach/dang-nhap">Về trang đăng nhập để gửi lại email</a></div>
          }
        }
      </div>
      </div>
      <app-court-board-preview class="auth-visual" caption="Chọn ngày, xem khung giờ còn trống của từng sân và giữ chỗ ngay. Đến sân chỉ cần check-in" />
    </div>
  `,
  styleUrl: './customer-auth.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerVerifyComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(CustomerAuthService);

  readonly state = signal<'loading' | 'success' | 'error'>('loading');
  readonly error = signal('');

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    // Xóa token khỏi thanh địa chỉ/lịch sử ngay sau khi đọc
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
    if (!token) {
      this.state.set('error');
      this.error.set('Liên kết xác thực không hợp lệ.');
      return;
    }
    this.auth.verifyEmail(token).subscribe({
      next: () => this.state.set('success'),
      error: (err: unknown) => {
        this.state.set('error');
        this.error.set(customerErrorMessage(err));
      }
    });
  }
}
