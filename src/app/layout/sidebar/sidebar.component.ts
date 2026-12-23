import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';
import { Component, input, output, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  imports: [AppIconComponent, RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed()" [class.mobile-open]="mobileOpen()">
      <div class="sidebar-header">
        <span class="logo-mark"><app-icon name="sports_tennis" [size]="18" /></span>
        @if (!collapsed()) {
          <span class="logo-text">BadmintonHub</span>
        }
      </div>

      <nav class="sidebar-nav" aria-label="Điều hướng chính">
        @for (section of navSections(); track section.title) {
          @if (section.items.length > 0) {
            <div class="nav-section">
              @if (!collapsed()) {
                <div class="nav-section-title">{{ section.title }}</div>
              }
              @for (item of section.items; track item.route) {
                <a class="nav-item"
                   [routerLink]="item.route"
                   routerLinkActive="active"
                   [routerLinkActiveOptions]="{ exact: item.route === '/dashboard' }"
                   [attr.title]="collapsed() ? item.label : null">
                  <span class="nav-icon"><app-icon [name]="item.icon" [size]="18" /></span>
                  @if (!collapsed()) {
                    <span class="nav-label">{{ item.label }}</span>
                  }
                </a>
              }
            </div>
          }
        }
      </nav>

      @if (!collapsed()) {
        <div class="sidebar-footer">BadmintonHub · v1.0.0</div>
      }
    </aside>
  `,
  styles: [`
    .sidebar {
      position: fixed; top: 0; left: 0; bottom: 0; width: 248px; z-index: 100;
      display: flex; flex-direction: column; overflow: hidden;
      background: #0f0f10; color: var(--text-on-inverse);
      transition: width var(--dur-enter) var(--ease);
    }
    .sidebar.collapsed { width: 64px; }
    .sidebar-header {
      display: flex; align-items: center; gap: 10px; height: 64px; padding: 0 16px; flex-shrink: 0;
    }
    .logo-mark {
      flex-shrink: 0; width: 32px; height: 32px; border-radius: var(--radius-md);
      display: grid; place-items: center; background: var(--accent); color: #fff;
    }
    .logo-text { font-size: 16px; font-weight: 600; white-space: nowrap; }
    .sidebar-nav { flex: 1; overflow-y: auto; padding: 8px 12px 16px; }
    .nav-section + .nav-section { margin-top: 24px; }
    .nav-section-title {
      padding: 0 8px; margin-bottom: 8px;
      font-size: 12px; font-weight: 500; color: var(--text-on-inverse-muted); white-space: nowrap;
    }
    .nav-item {
      display: flex; align-items: center; gap: 10px; height: 36px; padding: 0 8px;
      border-radius: var(--radius-md); color: var(--text-on-inverse-muted);
      text-decoration: none; font-size: 14px; white-space: nowrap;
    }
    .nav-item + .nav-item { margin-top: 2px; }
    .nav-item:hover { color: var(--text-on-inverse); background: #19191b; }
    .nav-item.active {
      color: #fff; background: var(--surface-inverse-raised);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }
    .nav-item.active .nav-icon { color: #4ade80; }
    .nav-icon { flex-shrink: 0; width: 20px; display: grid; place-items: center; }
    .nav-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .sidebar-footer {
      padding: 16px 20px; font-family: var(--font-mono); font-size: 12px; color: #6b6b70;
    }
    .sidebar.collapsed .sidebar-header { justify-content: center; padding: 0; }
    .sidebar.collapsed .sidebar-nav { padding: 8px; }
    .sidebar.collapsed .nav-item { justify-content: center; padding: 0; }
    @media (max-width: 768px) {
      .sidebar {
        max-width: 85vw; transform: translateX(-100%); visibility: hidden;
        transition: transform var(--dur-enter) var(--ease), visibility var(--dur-enter);
      }
      .sidebar.mobile-open { transform: none; visibility: visible; box-shadow: var(--shadow-float); }
      .nav-item { height: 44px; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SidebarComponent {
  collapsed = input<boolean>(false);
  mobileOpen = input<boolean>(false);
  toggleCollapse = output<void>();

  private readonly authService = inject(AuthService);

  readonly navSections = computed<NavSection[]>(() => {
    const isAdmin = this.authService.currentUser()?.role === 'admin';
    const sections: NavSection[] = [
      {
        title: 'Vận hành',
        items: [
          { label: 'Lịch sân', route: '/dashboard', icon: 'calendar_month' },
          { label: 'Đặt sân mới', route: '/booking/new', icon: 'event_available' }
        ]
      },
      {
        title: 'Kinh doanh',
        items: [
          { label: 'Thanh toán', route: '/payment', icon: 'credit_card' },
          { label: 'Khách hàng', route: '/customers', icon: 'groups' }
        ]
      }
    ];

    if (isAdmin) {
      sections.push({
        title: 'Quản trị',
        items: [
          { label: 'Sân và loại sân', route: '/courts', icon: 'stadium' },
          { label: 'Bảng giá', route: '/pricing', icon: 'payments' },
          { label: 'Dịch vụ', route: '/services', icon: 'local_cafe' },
          { label: 'Khuyến mãi', route: '/promotions', icon: 'redeem' },
          { label: 'Báo cáo', route: '/reports', icon: 'trending_up' },
          { label: 'Nhật ký thao tác', route: '/audit', icon: 'assignment' },
          { label: 'Nhân viên', route: '/staff', icon: 'key' }
        ]
      });
    }

    return sections;
  });
}
