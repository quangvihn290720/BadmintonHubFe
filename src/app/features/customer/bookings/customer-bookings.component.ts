import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppIconComponent } from '../../../shared/components/app-icon/app-icon.component';
import { CustomerApiService } from '../../../core/customer/customer-api.service';
import { customerErrorMessage } from '../../../core/customer/customer-errors';
import { CustomerBooking, CustomerBookingStatus } from '../../../core/customer/customer.models';
import { formatDate, formatMoney, formatTime, parseLocal } from '../customer-format';
import { DepositPanelComponent } from '../deposit/deposit-panel.component';

const CHECKIN_EARLY_MS = 30 * 60000;
const CHECKIN_LATE_MS = 15 * 60000;
const CANCEL_CUTOFF_MS = 2 * 60 * 60000;

interface BookingView {
  booking: CustomerBooking;
  start: Date;
  end: Date;
  dateLabel: string;
  timeLabel: string;
  canCheckIn: boolean;
  canCancel: boolean;
  hint: string | null;
}

const STATUS: Record<CustomerBookingStatus, { label: string; cls: string }> = {
  CHO_COC: { label: 'Chờ cọc', cls: 'pending' },
  DA_COC: { label: 'Đã cọc', cls: 'booked' },
  DANG_CHOI: { label: 'Đang chơi', cls: 'playing' },
  HOAN_THANH: { label: 'Hoàn thành', cls: 'done' },
  DA_HUY: { label: 'Đã hủy', cls: 'cancelled' }
};

@Component({
  selector: 'app-customer-bookings',
  standalone: true,
  imports: [RouterLink, AppIconComponent, DepositPanelComponent],
  templateUrl: './customer-bookings.component.html',
  styleUrl: './customer-bookings.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerBookingsComponent implements OnInit, OnDestroy {
  private readonly api = inject(CustomerApiService);
  private timer?: ReturnType<typeof setInterval>;

  readonly bookings = signal<CustomerBooking[]>([]);
  readonly now = signal(Date.now());
  readonly tab = signal<'upcoming' | 'history'>('upcoming');
  readonly loading = signal(true);
  readonly busyId = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly message = signal<string | null>(null);
  readonly cancelTarget = signal<BookingView | null>(null);
  readonly cancelReason = signal('');
  readonly depositFor = signal<string | null>(null);
  readonly status = STATUS;
  readonly formatMoney = formatMoney;

  readonly views = computed<BookingView[]>(() => {
    const now = this.now();
    return this.bookings().map(booking => {
      const start = parseLocal(booking.startTime);
      const end = parseLocal(booking.endTime);
      const active = booking.status === 'DA_COC';
      const awaitingDeposit = booking.status === 'CHO_COC';
      const canCheckIn = active && now >= start.getTime() - CHECKIN_EARLY_MS && now <= start.getTime() + CHECKIN_LATE_MS;
      // Lịch chưa cọc hủy lúc nào cũng được vì chưa thu tiền
      const canCancel = awaitingDeposit || (active && now < start.getTime() - CANCEL_CUTOFF_MS);
      let hint: string | null = null;
      if (awaitingDeposit && booking.depositDueAt) {
        hint = `Chuyển khoản cọc trước ${formatTime(parseLocal(booking.depositDueAt))}, quá hạn lịch sẽ tự hủy`;
      }
      if (active && !canCheckIn && now < start.getTime() - CHECKIN_EARLY_MS) {
        hint = `Check-in mở từ ${formatTime(new Date(start.getTime() - CHECKIN_EARLY_MS))} ${start.toLocaleDateString('vi-VN')}`;
      } else if (active && now > start.getTime() + CHECKIN_LATE_MS) {
        hint = 'Đã quá giờ check-in, vui lòng liên hệ quầy.';
      }
      if (active && !canCancel && !hint) {
        hint = 'Đã sát giờ chơi, hủy lịch vui lòng liên hệ quầy.';
      }
      return { booking, start, end, dateLabel: formatDate(start), timeLabel: `${formatTime(start)} – ${formatTime(end)}`, canCheckIn, canCancel, hint };
    });
  });

  readonly upcoming = computed(() => this.views()
    .filter(v => (v.booking.status === 'CHO_COC' || v.booking.status === 'DA_COC' || v.booking.status === 'DANG_CHOI') && v.end.getTime() > this.now())
    .sort((a, b) => a.start.getTime() - b.start.getTime()));
  readonly history = computed(() => this.views().filter(v => !this.upcoming().includes(v)).sort((a, b) => b.start.getTime() - a.start.getTime()));
  readonly visible = computed(() => (this.tab() === 'upcoming' ? this.upcoming() : this.history()));

  ngOnInit(): void {
    this.load();
    // Cập nhật trạng thái nút check-in/hủy theo thời gian thực
    this.timer = setInterval(() => this.now.set(Date.now()), 30000);
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
  }

  load(): void {
    this.loading.set(true);
    this.api.myBookings().subscribe({
      next: list => {
        this.bookings.set(list);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(customerErrorMessage(err, 'Không tải được lịch đặt sân.'));
      }
    });
  }

  checkIn(view: BookingView): void {
    this.busyId.set(view.booking.lichdatId);
    this.clearAlerts();
    this.api.checkIn(view.booking.lichdatId).subscribe({
      next: updated => {
        this.replace(updated);
        this.message.set(`Check-in thành công ${updated.lichdatCode}`);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.error.set(customerErrorMessage(err));
      }
    });
  }

  onDepositPaid(updated: CustomerBooking): void {
    this.depositFor.set(null);
    this.replace(updated);
    this.message.set(`Đã nhận cọc cho lịch ${updated.lichdatCode}`);
  }

  askCancel(view: BookingView): void {
    this.cancelReason.set('');
    this.cancelTarget.set(view);
  }

  confirmCancel(): void {
    const view = this.cancelTarget();
    if (!view) {
      return;
    }
    this.cancelTarget.set(null);
    this.busyId.set(view.booking.lichdatId);
    this.clearAlerts();
    this.api.cancel(view.booking.lichdatId, this.cancelReason().trim().slice(0, 200)).subscribe({
      next: updated => {
        this.replace(updated);
        this.message.set(`Đã hủy lịch ${updated.lichdatCode}`);
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.error.set(customerErrorMessage(err));
      }
    });
  }

  onReason(event: Event): void {
    this.cancelReason.set((event.target as HTMLTextAreaElement).value);
  }

  private replace(updated: CustomerBooking): void {
    this.bookings.update(list => list.map(b => (b.lichdatId === updated.lichdatId ? updated : b)));
    this.busyId.set(null);
    this.now.set(Date.now());
  }

  private clearAlerts(): void {
    this.error.set(null);
    this.message.set(null);
  }
}
