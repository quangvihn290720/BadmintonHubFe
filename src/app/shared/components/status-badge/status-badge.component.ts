import { Component, input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  template: `
    <span class="badge"
          [class.badge-available]="status() === 'available'"
          [class.badge-deposited]="status() === 'deposited'"
          [class.badge-playing]="status() === 'playing'"
          [class.badge-cancelled]="status() === 'cancelled'"
          [class.badge-completed]="status() === 'completed'"
          [class.badge-paid]="status() === 'paid'"
          [class.badge-pending]="status() === 'pending'"
          [class.badge-partial]="status() === 'partial'">
      {{ label() }}
    </span>
  `,
  styles: [`
    .badge {
      display: inline-flex; align-items: center; gap: 6px;
      font-size: 13px; color: var(--text-secondary); white-space: nowrap;
    }
    .badge::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: #a3a3a3; flex-shrink: 0; }
    .badge-available::before { background: var(--hairline-strong); box-shadow: inset 0 0 0 1px var(--text-muted); }
    .badge-deposited::before, .badge-partial::before { background: var(--info); }
    .badge-playing { color: var(--accent-ink); }
    .badge-playing::before { background: var(--accent); }
    .badge-paid::before { background: var(--positive); }
    .badge-pending { color: var(--warning); }
    .badge-pending::before { background: #d97706; }
    .badge-cancelled { color: var(--negative); }
    .badge-cancelled::before { background: var(--negative); }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class StatusBadgeComponent {
  status = input<string>('available');
  label = input<string>('');
}
