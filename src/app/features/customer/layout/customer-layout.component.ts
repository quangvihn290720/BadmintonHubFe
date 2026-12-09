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
          <span class="brand-mark"><app-icon name="sports_tennis" [size]="20" /></span>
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
    :host { display: block; min-height: 100vh; background: var(--bg-primary); }
    .topbar { position: sticky; top: 0; z-index: 20; background: #fff; border-bottom: 1px solid var(--border-color); }
    .inner { max-width: 1120px; margin: 0 auto; padding: 0 20px; height: 60px; display: flex; align-items: center; gap: 24px; }
    .brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: var(--color-dark); font-weight: 800; font-size: 17px; }
    .brand-mark { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; color: #fff; background: linear-gradient(135deg, #16a34a, #2563eb); }
    nav { display: flex; gap: 4px; }
    nav a { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: var(--radius-md); color: var(--text-secondary); text-decoration: none; font-weight: 600; }
    nav a:hover { background: var(--bg-secondary); color: var(--text-primary); }
    nav a.active { background: #eff6ff; color: var(--color-primary); }
    .account { margin-left: auto; display: flex; align-items: center; gap: 12px; min-width: 0; }
    .email { color: var(--text-secondary); font-size: 13px; max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .logout { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--border-color); background: #fff; border-radius: var(--radius-md); padding: 7px 12px; cursor: pointer; font: inherit; font-weight: 600; color: var(--text-primary); }
    .logout:hover { border-color: #fecaca; color: var(--color-error); }
    .content { max-width: 1120px; margin: 0 auto; padding: 24px 20px 120px; }
    @media (max-width: 720px) {
      .inner { gap: 12px; padding: 0 12px; }
      .brand-name, .email, nav a span, .logout span { display: none; }
      nav a { padding: 8px; }
      .content { padding: 16px 12px 140px; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerLayoutComponent {
  readonly auth = inject(CustomerAuthService);
}
