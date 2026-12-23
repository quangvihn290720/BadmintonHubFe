import { Component, DestroyRef, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationSkipped, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  template: `
    <div class="app-layout" [class.sidebar-collapsed]="sidebarCollapsed()">
      <app-sidebar [collapsed]="sidebarCollapsed() && !isMobile()" [mobileOpen]="mobileMenuOpen()" (toggleCollapse)="toggleSidebar()"></app-sidebar>
      @if (isMobile() && mobileMenuOpen()) {
        <div class="sidebar-backdrop" aria-hidden="true" (click)="mobileMenuOpen.set(false)"></div>
      }
      <div class="main-area">
        <app-topbar (toggleSidebar)="toggleSidebar()"></app-topbar>
        <main class="main-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .app-layout {
      display: flex;
      min-height: 100vh;
      background: var(--bg-primary);
    }
    .main-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      margin-left: 248px;
    }
    .sidebar-collapsed .main-area {
      margin-left: 64px;
    }
    .main-content {
      flex: 1;
      padding: 24px 32px 48px;
      overflow-y: auto;
    }
    .sidebar-backdrop {
      position: fixed;
      inset: 0;
      z-index: 90;
      background: rgba(20, 20, 21, 0.48);
    }
    @media (max-width: 768px) {
      .main-area,
      .sidebar-collapsed .main-area {
        margin-left: 0;
      }
      .main-content {
        padding: 16px;
      }
    }
  `],
  host: { '(document:keydown.escape)': 'mobileMenuOpen.set(false)' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AppLayoutComponent {
  /** Desktop: thu gọn sidebar thành cột icon. */
  sidebarCollapsed = signal<boolean>(false);
  /** Điện thoại: sidebar là menu trượt đè lên nội dung, nên luôn đóng khi mới vào trang. */
  mobileMenuOpen = signal<boolean>(false);

  // Phải khớp với breakpoint 768px trong CSS của layout, sidebar và topbar.
  private readonly mobileQuery = window.matchMedia('(max-width: 768px)');
  isMobile = signal<boolean>(this.mobileQuery.matches);

  constructor() {
    const onChange = (event: MediaQueryListEvent) => {
      this.isMobile.set(event.matches);
      this.mobileMenuOpen.set(false);
    };
    this.mobileQuery.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => this.mobileQuery.removeEventListener('change', onChange));

    // Đóng ngay khi bắt đầu chuyển trang, không chờ tải xong (mạng 4G chậm).
    // NavigationSkipped: bấm lại đúng trang đang mở cũng đóng menu.
    inject(Router).events.pipe(takeUntilDestroyed()).subscribe(event => {
      if (event instanceof NavigationStart || event instanceof NavigationSkipped) {
        this.mobileMenuOpen.set(false);
      }
    });
  }

  toggleSidebar(): void {
    const state = this.isMobile() ? this.mobileMenuOpen : this.sidebarCollapsed;
    state.update(value => !value);
  }
}
