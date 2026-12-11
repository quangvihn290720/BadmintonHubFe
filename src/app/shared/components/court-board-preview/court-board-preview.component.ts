import { ChangeDetectionStrategy, Component, input } from '@angular/core';

type SlotState = 'free' | 'booked' | 'playing';

interface PreviewRow {
  court: string;
  slots: SlotState[];
}

/**
 * Minh họa tĩnh (aria-hidden) cho màn đăng nhập: thảm sân cầu lông vẽ bằng SVG theo đúng tỉ lệ sân đôi
 * 13,4 m × 6,1 m, và một bảng giờ mẫu đặt lên trên. Không gọi API, không hiển thị dữ liệu thật.
 */
@Component({
  selector: 'app-court-board-preview',
  standalone: true,
  template: `
    <div class="court" aria-hidden="true">
      <svg class="lines" viewBox="0 0 1340 610" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="rgba(255,255,255,0.78)" stroke-width="5">
          <rect x="2.5" y="2.5" width="1335" height="605" />
          <line x1="0" y1="46" x2="1340" y2="46" />
          <line x1="0" y1="564" x2="1340" y2="564" />
          <line x1="76" y1="0" x2="76" y2="610" />
          <line x1="1264" y1="0" x2="1264" y2="610" />
          <line x1="472" y1="0" x2="472" y2="610" />
          <line x1="868" y1="0" x2="868" y2="610" />
          <line x1="0" y1="305" x2="472" y2="305" />
          <line x1="868" y1="305" x2="1340" y2="305" />
        </g>
        <line x1="670" y1="0" x2="670" y2="610" stroke="rgba(255,255,255,0.9)" stroke-width="7" stroke-dasharray="14 10" />
      </svg>

      <div class="board">
        <div class="board-head">
          <span class="board-title">Lịch sân tối nay</span>
          <span class="board-meta">17:00 – 22:00</span>
        </div>
        <div class="hours">
          <span></span>
          @for (h of hours; track h) { <span>{{ h }}</span> }
        </div>
        @for (row of rows; track row.court) {
          <div class="row">
            <span class="court-name">{{ row.court }}</span>
            @for (s of row.slots; track $index) { <span class="slot" [class]="s"></span> }
          </div>
        }
        <div class="legend">
          <span><i class="slot free"></i>Còn trống</span>
          <span><i class="slot booked"></i>Đã đặt</span>
          <span><i class="slot playing"></i>Đang chơi</span>
        </div>
      </div>

      @if (caption()) { <p class="caption">{{ caption() }}</p> }
    </div>
  `,
  styles: [`
    :host { display: block; min-height: 100%; }
    .court {
      position: relative; height: 100%; min-height: 560px; overflow: hidden;
      display: flex; flex-direction: column; justify-content: center; gap: 24px; padding: 48px;
      background: #1d6b40;
      border-radius: var(--radius-xl);
    }
    .lines { position: absolute; inset: 24px; width: calc(100% - 48px); height: calc(100% - 48px); }
    .board {
      position: relative; width: 100%; max-width: 440px; margin: 0 auto;
      padding: 20px; border-radius: var(--radius-lg);
      background: var(--surface-card); box-shadow: var(--shadow-float);
    }
    .board-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 16px; }
    .board-title { font-size: 14px; font-weight: 500; color: var(--text-primary); }
    .board-meta, .hours span, .court-name { font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); }
    .hours, .row { display: grid; grid-template-columns: 56px repeat(5, 1fr); gap: 4px; align-items: center; }
    .hours { margin-bottom: 8px; }
    .row + .row { margin-top: 4px; }
    .court-name { color: var(--text-secondary); }
    .slot { display: block; height: 24px; border-radius: var(--radius-xs); }
    .slot.free { background: var(--surface-raised); box-shadow: inset 0 0 0 1px var(--hairline); }
    .slot.booked { background: rgba(37, 99, 235, 0.14); box-shadow: inset 2px 0 0 var(--info); }
    .slot.playing { background: var(--accent); }
    .legend { display: flex; gap: 16px; margin-top: 16px; font-size: 12px; color: var(--text-secondary); }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .legend .slot { width: 12px; height: 12px; }
    .caption {
      position: absolute; left: 40px; bottom: 40px; width: calc(50% - 64px); max-width: 340px;
      padding: 12px 16px; border-radius: var(--radius-md); background: #175a36;
      font-size: 14px; line-height: 20px; color: rgba(255, 255, 255, 0.9);
    }
    @media (max-width: 1200px) { .caption { display: none; } }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CourtBoardPreviewComponent {
  readonly caption = input<string>('');

  readonly hours = ['17', '18', '19', '20', '21'];
  readonly rows: PreviewRow[] = [
    { court: 'Sân 01', slots: ['playing', 'playing', 'booked', 'free', 'free'] },
    { court: 'Sân 02', slots: ['free', 'booked', 'booked', 'booked', 'free'] },
    { court: 'Sân 03', slots: ['playing', 'free', 'free', 'booked', 'booked'] },
    { court: 'Sân 04', slots: ['free', 'free', 'booked', 'booked', 'free'] },
    { court: 'Sân 05', slots: ['booked', 'booked', 'free', 'free', 'free'] }
  ];
}
