import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppIconComponent } from '../../../shared/components/app-icon/app-icon.component';
import { CustomerAuthService } from '../../../core/customer/customer-auth.service';

@Component({
  selector: 'app-customer-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AppIconComponent],
  template: `
    <header class="topbar">
      <div class="inner">
        <a class="brand" routerLink="/khach/dat-san">
          <span class="brand-mark"><app-icon name="sports_tennis" [size]="16" /></span>
          <span class="brand-name">BadmintonHub</span>
        </a>
        <nav aria-label="Khu vực khách hàng">
          <a routerLink="/khach/dat-san" routerLinkActive="active"><app-icon name="calendar_add_on" [size]="18" /><span>Đặt sân</span></a>
          <a routerLink="/khach/lich-cua-toi" routerLinkActive="active"><app-icon name="event_note" [size]="18" /><span>Lịch của tôi</span></a>
        </nav>
        <div class="account">
          <span class="email" [title]="auth.session()?.email">{{ auth.session()?.email }}</span>
          <button type="button" class="logout" (click)="auth.logout()" aria-label="Đăng xuất"><app-icon name="logout" [size]="18" /><span>Đăng xuất</span></button>
        </div>
      </div>
    </header>
    <main class="content"><router-outlet /></main>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; background: var(--surface-page); }
    .topbar { position: sticky; top: 0; z-index: 20; background: rgba(250, 250, 250, 0.96); border-bottom: 1px solid var(--hairline); }
    .inner { max-width: 1120px; height: 56px; margin: 0 auto; padding: 0 20px; display: flex; align-items: center; gap: 32px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; color: var(--text-primary); font-size: 16px; font-weight: 600; text-decoration: none; }
    .brand-mark { width: 28px; height: 28px; border-radius: var(--radius-md); display: grid; place-items: center; background: var(--accent); color: #fff; }
    nav { display: flex; gap: 4px; }
    nav a { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border-radius: var(--radius-md); color: var(--text-secondary); text-decoration: none; }
    nav a:hover { background: var(--surface-raised); color: var(--text-primary); }
    nav a.active { background: var(--surface-sunken); color: var(--text-primary); font-weight: 500; }
    .account { margin-left: auto; display: flex; align-items: center; gap: 12px; min-width: 0; }
    .email { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; color: var(--text-muted); }
    .logout {
      display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px;
      border: 1px solid var(--hairline-strong); border-radius: var(--radius-md); background: var(--surface-card);
      font: inherit; font-size: 13px; color: var(--text-secondary); cursor: pointer;
    }
    .logout:hover { color: var(--negative); border-color: rgba(220, 38, 38, 0.3); }
    .content { max-width: 1120px; margin: 0 auto; padding: 32px 20px 128px; animation: page-enter var(--dur-enter) var(--ease) backwards; }
    @media (max-width: 720px) {
      .inner { gap: 12px; padding: 0 12px; }
      .brand-name, .email, nav a span, .logout span { display: none; }
      nav a { padding: 0 8px; }
      .content { padding: 20px 12px 144px; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerLayoutComponent {
  readonly auth = inject(CustomerAuthService);
}
