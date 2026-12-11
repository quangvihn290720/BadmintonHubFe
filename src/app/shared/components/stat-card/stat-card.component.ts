import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  template: `
    <div class="stat-card">
      <span class="stat-label">{{ label() }}</span>
      <span class="stat-value">{{ value() }}</span>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .stat-card {
      display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
      height: 100%; padding: 16px 20px;
      background: var(--surface-card); border: 1px solid var(--hairline); border-radius: var(--radius-lg);
    }
    .stat-label { font-size: 13px; color: var(--text-secondary); }
    .stat-value {
      font-family: var(--font-mono); font-size: 28px; line-height: 1; font-weight: 500;
      color: var(--text-primary); font-variant-numeric: tabular-nums;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatCardComponent {
  /** Giữ để tương thích; thẻ số liệu không còn hiển thị icon (unslop: stat card chỉ là con số). */
  icon = input<string>('analytics');
  label = input<string>('');
  value = input<string>('0');
  color = input<string>('#2563EB');
  filled = input<boolean>(false);
}
