import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { AppIconComponent } from '../../../shared/components/app-icon/app-icon.component';
import { CustomerApiService } from '../../../core/customer/customer-api.service';
import { customerErrorMessage } from '../../../core/customer/customer-errors';
import { CustomerBooking, CustomerCourt, DepositQuote, OccupiedSlot } from '../../../core/customer/customer.models';
import { DepositPanelComponent } from '../deposit/deposit-panel.component';
import { formatDate, formatMoney, formatTime, parseLocal, toDateKey, toLocalIso } from '../customer-format';

interface Slot {
  start: Date;
  label: string;
  available: boolean;
}

const OPEN_HOUR = 6;
const CLOSE_HOUR = 23;
const DAYS_AHEAD = 14;

@Component({
  selector: 'app-customer-book',
  standalone: true,
  imports: [RouterLink, AppIconComponent, DepositPanelComponent],
  templateUrl: './customer-book.component.html',
  styleUrl: './customer-book.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomerBookComponent implements OnInit {
  private readonly api = inject(CustomerApiService);

  readonly durations = [60, 90, 120];
  readonly days: Date[] = Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + i);
    return d;
  });

  readonly courts = signal<CustomerCourt[]>([]);
  readonly occupied = signal<OccupiedSlot[]>([]);
  readonly selectedDay = signal<Date>(this.days[0]);
  readonly duration = signal<number>(60);
  readonly selection = signal<{ court: CustomerCourt; start: Date } | null>(null);
  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly created = signal<CustomerBooking | null>(null);
  /** Báo giá cọc của khung giờ đang chọn, lấy từ backend */
  readonly quote = signal<DepositQuote | null>(null);
  /** Đơn đang mở bước cọc */
  readonly depositFor = signal<string | null>(null);

  /** Lưới khung giờ cho từng sân: ô bị khóa nếu đã qua hoặc chồng lấn với lịch đã có. */
  readonly grid = computed(() => {
    const day = this.selectedDay();
    const minutes = this.duration();
    const now = Date.now();
    const busy = this.occupied().map(o => ({ court: o.loaisanId, start: parseLocal(o.startTime).getTime(), end: parseLocal(o.endTime).getTime() }));
    return this.courts().map(court => {
      const slots: Slot[] = [];
      for (let m = OPEN_HOUR * 60; m + minutes <= CLOSE_HOUR * 60; m += 30) {
        const start = new Date(day);
        start.setMinutes(m);
        const s = start.getTime();
        const e = s + minutes * 60000;
        const free = s > now + 5 * 60000 && !busy.some(b => b.court === court.id && s < b.end && b.start < e);
        slots.push({ start, label: formatTime(start), available: free });
      }
      return { court, slots, freeCount: slots.filter(x => x.available).length };
    });
  });

  readonly summary = computed(() => {
    const sel = this.selection();
    if (!sel) {
      return null;
    }
    const end = new Date(sel.start.getTime() + this.duration() * 60000);
    const quote = this.quote();
    return {
      court: sel.court,
      start: sel.start,
      end,
      when: `${formatDate(sel.start)} · ${formatTime(sel.start)}–${formatTime(end)}`,
      price: formatMoney(quote ? quote.estimatedAmount : sel.court.basePricePerHour * this.duration() / 60),
      deposit: quote ? formatMoney(quote.minimumDeposit) : null,
      depositPercent: quote?.depositPercent ?? 30
    };
  });

  readonly formatMoney = formatMoney;

  durationLabel(minutes: number): string {
    return `${(minutes / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giờ`;
  }
  readonly formatDate = formatDate;

  ngOnInit(): void {
    this.load();
  }

  dayLabel(d: Date): { weekday: string; date: string } {
    const today = toDateKey(new Date());
    const key = toDateKey(d);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const short = d.toLocaleDateString('vi-VN', { weekday: 'short' });
    const weekday = key === today ? 'Hôm nay' : key === toDateKey(tomorrow) ? 'Ngày mai' : short.charAt(0).toUpperCase() + short.slice(1);
    return { weekday, date: d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) };
  }

  isSelectedDay(d: Date): boolean {
    return toDateKey(d) === toDateKey(this.selectedDay());
  }

  isSelected(court: CustomerCourt, slot: Slot): boolean {
    const sel = this.selection();
    return !!sel && sel.court.id === court.id && sel.start.getTime() === slot.start.getTime();
  }

  selectDay(d: Date): void {
    this.selectedDay.set(d);
    this.selection.set(null);
    this.loadAvailability();
  }

  selectDuration(minutes: number): void {
    this.duration.set(minutes);
    const sel = this.selection();
    if (sel) {
      const stillFree = this.grid().find(g => g.court.id === sel.court.id)?.slots.find(s => s.start.getTime() === sel.start.getTime())?.available;
      if (!stillFree) {
        this.selection.set(null);
      }
    }
    this.refreshQuote();
  }

  pick(court: CustomerCourt, slot: Slot): void {
    if (slot.available) {
      this.created.set(null);
      this.selection.set({ court, start: slot.start });
      this.refreshQuote();
    }
  }

  dueTime(booking: CustomerBooking): string {
    return booking.depositDueAt ? formatTime(parseLocal(booking.depositDueAt)) : '';
  }

  onDepositPaid(booking: CustomerBooking): void {
    this.depositFor.set(null);
    this.created.set(booking);
  }

  confirm(): void {
    const s = this.summary();
    if (!s || this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    this.api.createBooking(s.court.id, toLocalIso(s.start), toLocalIso(s.end)).subscribe({
      next: booking => {
        this.submitting.set(false);
        this.created.set(booking);
        this.selection.set(null);
        this.quote.set(null);
        this.loadAvailability();
        if (booking.status === 'CHO_COC') {
          this.depositFor.set(booking.lichdatId);
        }
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.error.set(customerErrorMessage(err));
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.selection.set(null);
          this.loadAvailability();
        }
      }
    });
  }

  private refreshQuote(): void {
    const s = this.summary();
    this.quote.set(null);
    if (!s) {
      return;
    }
    this.api.depositQuote(s.court.id, toLocalIso(s.start), toLocalIso(s.end)).subscribe({
      next: quote => {
        const current = this.summary();
        if (current && current.court.id === s.court.id && current.start.getTime() === s.start.getTime() && current.end.getTime() === s.end.getTime()) {
          this.quote.set(quote);
        }
      },
      error: () => this.quote.set(null)
    });
  }

  private load(): void {
    this.loading.set(true);
    forkJoin({ courts: this.api.courts(), occupied: this.api.availability(toDateKey(this.selectedDay())) }).subscribe({
      next: ({ courts, occupied }) => {
        this.courts.set(courts.filter(c => c.status === 'SAN_SONG'));
        this.occupied.set(occupied);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(customerErrorMessage(err, 'Không tải được danh sách sân.'));
      }
    });
  }

  private loadAvailability(): void {
    this.api.availability(toDateKey(this.selectedDay())).subscribe({
      next: occupied => this.occupied.set(occupied),
      error: (err: unknown) => this.error.set(customerErrorMessage(err))
    });
  }
}
