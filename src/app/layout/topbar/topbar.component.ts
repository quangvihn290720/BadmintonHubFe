import { Component, OnInit, OnDestroy, inject, output, ChangeDetectionStrategy, signal } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { AppIconComponent } from '../../shared/components/app-icon/app-icon.component';

@Component({
  selector: 'app-topbar',
  imports: [AppIconComponent],
  template: `
    <header class="topbar">
      <div class="topbar-left">
        <button class="menu-toggle" type="button" (click)="toggleSidebar.emit()" aria-label="Thu gọn hoặc mở thanh điều hướng">
          <app-icon name="menu" [size]="20" />
        </button>
        <span class="today">{{ today() }}</span>
        <span class="clock">{{ currentTime() }}</span>
      </div>
      <div class="topbar-right">
        <div class="staff-info">
          <span class="staff-avatar">{{ staffInitial }}</span>
          <span class="staff-details">
            <span class="staff-name">{{ staffName }}</span>
            <span class="staff-role">{{ currentUser()?.role === 'admin' ? 'Quản trị viên' : 'Nhân viên quầy' }}</span>
          </span>
        </div>
        <button class="logout-btn" type="button" (click)="logout()">
          <app-icon name="logout" [size]="18" />
          <span class="logout-text">Đăng xuất</span>
        </button>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      position: sticky; top: 0; z-index: 50;
      display: flex; align-items: center; justify-content: space-between;
      height: 56px; padding: 0 32px 0 20px;
      background: rgba(250, 250, 250, 0.96); border-bottom: 1px solid var(--hairline);
    }
    .topbar-left, .topbar-right { display: flex; align-items: center; gap: 12px; }
    .menu-toggle {
      display: grid; place-items: center; width: 32px; height: 32px;
      border: none; border-radius: var(--radius-md); background: none; color: var(--text-secondary); cursor: pointer;
    }
    .menu-toggle:hover { background: var(--surface-raised); color: var(--text-primary); }
    .today { font-size: 14px; color: var(--text-primary); }
    .clock { font-family: var(--font-mono); font-size: 13px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
    .staff-info { display: flex; align-items: center; gap: 10px; }
    .staff-avatar {
      width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center;
      background: var(--surface-sunken); color: var(--text-primary); font-size: 13px; font-weight: 500;
    }
    .staff-details { display: flex; flex-direction: column; line-height: 16px; }
    .staff-name { font-size: 13px; font-weight: 500; color: var(--text-primary); }
    .staff-role { font-size: 12px; color: var(--text-muted); }
    .logout-btn {
      display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px;
      border: 1px solid var(--hairline-strong); border-radius: var(--radius-md); background: var(--surface-card);
      color: var(--text-secondary); font-size: 13px; cursor: pointer;
    }
    .logout-btn:hover { color: var(--negative); border-color: rgba(220, 38, 38, 0.3); }
    @media (max-width: 768px) {
      .topbar { padding: 0 16px 0 12px; }
      .today, .staff-details, .logout-text { display: none; }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TopbarComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);

  toggleSidebar = output<void>();
  staffName: string;
  staffInitial: string;
  readonly currentUser = this.authService.currentUser;
  currentTime = signal<string>('');
  today = signal<string>('');
  private timerId: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.staffName = this.authService.getStaffName();
    this.staffInitial = this.staffName.charAt(0).toUpperCase();
  }

  ngOnInit(): void {
    this.updateClock();
    this.timerId = setInterval(() => this.updateClock(), 15000);
  }

  ngOnDestroy(): void {
    if (this.timerId) clearInterval(this.timerId);
  }

  private updateClock(): void {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const mins = now.getMinutes().toString().padStart(2, '0');
    this.currentTime.set(`${hours}:${mins}`);
    const weekday = now.toLocaleDateString('vi-VN', { weekday: 'long' });
    const date = now.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    this.today.set(`${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${date}`);
  }

  logout(): void {
    this.authService.logout();
  }
}
