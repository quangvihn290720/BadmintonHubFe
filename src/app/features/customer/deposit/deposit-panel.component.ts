import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { CustomerApiService } from '../../../core/customer/customer-api.service';
import { customerErrorMessage } from '../../../core/customer/customer-errors';
import { CustomerBooking, CustomerDeposit } from '../../../core/customer/customer.models';
import { formatMoney, formatTime, parseLocal } from '../customer-format';

/**
 * Bước cọc của đơn online: số tiền cọc do backend tính, nội dung chuyển khoản và đồng hồ đếm ngược tới hạn chót.
 * Cổng thanh toán hiện là QR giả lập nên có nút "mô phỏng đã chuyển khoản" thay cho webhook của ngân hàng.
 */
@Component({
  selector: 'app-deposit-panel',
  standalone: true,
  template: `
    <div class="backdrop" (click)="closed.emit()"></div>
    <section class="panel" role="dialog" aria-modal="true" aria-labelledby="deposit-title">
      <header>
        <h2 id="deposit-title">Cọc để giữ sân</h2>
        <button type="button" class="close" (click)="closed.emit()" aria-label="Đóng">×</button>
      </header>

      @if (loading()) {
        <p class="muted">Đang lấy thông tin cọc…</p>
      } @else if (deposit(); as d) {
        @if (d.paymentStatus === 'PENDING' && d.bookingStatus === 'CHO_COC') {
          <p class="lead">Chuyển khoản tiền cọc trước hạn để giữ chỗ. Quá hạn, lịch sẽ tự hủy và nhả sân cho người khác.</p>

          <dl class="transfer">
            <div><dt>Số tiền cọc</dt><dd class="amount">{{ money(d.amount) }}</dd></div>
            <div><dt>Nội dung chuyển khoản</dt><dd class="mono">{{ d.lichdatCode }}</dd></div>
            <div><dt>Hạn chót</dt><dd class="mono">{{ dueLabel() }} <span class="countdown" [class.urgent]="urgent()">còn {{ remaining() }}</span></dd></div>
          </dl>

          <p class="sandbox">Cổng thanh toán đang ở chế độ thử nghiệm, chưa nối với ngân hàng thật.</p>

          @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

          <div class="actions">
            <button type="button" class="btn-ghost" (click)="closed.emit()">Để sau</button>
            @if (d.simulationAvailable) {
              <button type="button" class="btn-primary" [disabled]="paying() || expired()" (click)="simulate()">
                {{ paying() ? 'Đang xác nhận…' : 'Mô phỏng đã chuyển khoản' }}
              </button>
            }
          </div>
        } @else if (d.bookingStatus === 'DA_COC' || d.paymentStatus === 'CONFIRMED') {
          <p class="lead">Đã nhận cọc {{ money(d.amount) }} cho lịch {{ d.lichdatCode }}.</p>
          <div class="actions"><button type="button" class="btn-primary" (click)="closed.emit()">Xong</button></div>
        } @else {
          <p class="lead">Lịch {{ d.lichdatCode }} không còn chờ cọc.</p>
          <div class="actions"><button type="button" class="btn-ghost" (click)="closed.emit()">Đóng</button></div>
        }
      } @else if (error()) {
        <p class="error" role="alert">{{ error() }}</p>
      }
    </section>
  `,
  styles: [`
    .backdrop { position: fixed; inset: 0; z-index: 50; background: rgba(20, 20, 21, 0.48); animation: overlay-in var(--dur-menu) var(--ease) both; }
    .panel {
      position: fixed; z-index: 51; left: 50%; top: 50%; transform: translate(-50%, -50%);
      width: min(440px, calc(100vw - 32px)); padding: 24px; border-radius: var(--radius-xl);
      background: var(--surface-card); box-shadow: var(--shadow-float);
    }
    header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    h2 { font-size: 18px; font-weight: 600; }
    .close { width: 32px; height: 32px; border: none; border-radius: var(--radius-md); background: none; font-size: 20px; color: var(--text-muted); cursor: pointer; }
    .close:hover { background: var(--surface-raised); color: var(--text-primary); }
    .lead { font-size: 14px; line-height: 20px; color: var(--text-secondary); }
    .muted { color: var(--text-muted); }
    .transfer { margin: 20px 0 16px; border: 1px solid var(--hairline); border-radius: var(--radius-lg); }
    .transfer div { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 12px 16px; }
    .transfer div + div { border-top: 1px solid var(--hairline); }
    dt { font-size: 13px; color: var(--text-secondary); }
    dd { font-size: 14px; color: var(--text-primary); text-align: right; }
    .mono { font-family: var(--font-mono); }
    .amount { font-family: var(--font-mono); font-size: 22px; font-weight: 500; }
    .countdown { margin-left: 8px; font-size: 12px; color: var(--text-muted); }
    .countdown.urgent { color: var(--negative); }
    .sandbox { font-size: 12px; color: var(--text-muted); }
    .error { margin-top: 12px; font-size: 13px; color: var(--negative); }
    .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
    .btn-primary, .btn-ghost { height: 40px; padding: 0 16px; border-radius: var(--radius-md); font: inherit; font-weight: 500; cursor: pointer; }
    .btn-primary { border: none; background: var(--accent); color: #fff; }
    .btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-ghost { border: 1px solid var(--hairline-strong); background: var(--surface-card); color: var(--text-primary); }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DepositPanelComponent implements OnInit {
  private readonly api = inject(CustomerApiService);

  readonly bookingId = input.required<string>();
  readonly paid = output<CustomerBooking>();
  readonly closed = output<void>();

  readonly deposit = signal<CustomerDeposit | null>(null);
  readonly loading = signal(true);
  readonly paying = signal(false);
  readonly error = signal('');
  private readonly now = signal(Date.now());

  private readonly dueAt = computed(() => {
    const due = this.deposit()?.dueAt;
    return due ? parseLocal(due) : null;
  });
  readonly dueLabel = computed(() => (this.dueAt() ? formatTime(this.dueAt()!) : ''));
  private readonly remainingMs = computed(() => (this.dueAt() ? this.dueAt()!.getTime() - this.now() : 0));
  readonly expired = computed(() => this.dueAt() !== null && this.remainingMs() <= 0);
  readonly urgent = computed(() => this.remainingMs() < 2 * 60 * 1000);
  readonly remaining = computed(() => {
    const ms = Math.max(0, this.remainingMs());
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  });

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  ngOnInit(): void {
    this.api.deposit(this.bookingId()).subscribe({
      next: d => { this.deposit.set(d); this.loading.set(false); },
      error: err => { this.error.set(customerErrorMessage(err)); this.loading.set(false); }
    });
  }

  simulate(): void {
    this.paying.set(true);
    this.error.set('');
    this.api.simulateDeposit(this.bookingId()).subscribe({
      next: booking => { this.paying.set(false); this.paid.emit(booking); },
      error: err => { this.paying.set(false); this.error.set(customerErrorMessage(err)); }
    });
  }

  money(value: number): string {
    return formatMoney(value);
  }
}
