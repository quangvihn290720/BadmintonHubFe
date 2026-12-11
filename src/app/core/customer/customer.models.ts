export type CustomerBookingStatus = 'CHO_COC' | 'DA_COC' | 'DANG_CHOI' | 'HOAN_THANH' | 'DA_HUY';

export interface CustomerTokenPair {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
  subjectId: string;
  username: string;
  role: string;
}

export interface CustomerSession {
  accountId: string;
  email: string;
  accessToken: string;
  expiresAt: number;
  refreshToken: string;
  refreshExpiresAt: number;
}

export interface CustomerRegisterRequest {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface CustomerRegistrationResult {
  accountId: string;
  email: string;
  emailVerified: boolean;
}

export interface CustomerCourt {
  id: string;
  code: string;
  basePricePerHour: number;
  locationNote: string | null;
  status: string;
}

export interface OccupiedSlot {
  loaisanId: string;
  startTime: string;
  endTime: string;
}

export interface CustomerBooking {
  lichdatId: string;
  lichdatCode: string;
  loaisanId: string;
  loaisanCode: string;
  startTime: string;
  endTime: string;
  status: CustomerBookingStatus;
  depositAmount: number;
  finalAmount: number;
  cancelledReason: string | null;
  createdAt: string | null;
  /** Hạn chót chuyển khoản cọc, chỉ có khi status = CHO_COC */
  depositDueAt: string | null;
}

export interface CustomerDeposit {
  lichdatId: string;
  lichdatCode: string;
  bookingStatus: CustomerBookingStatus;
  amount: number;
  paymentStatus: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'EXPIRED' | 'UNAVAILABLE' | 'NONE';
  qrPayload: string | null;
  dueAt: string | null;
  simulationAvailable: boolean;
}

export interface DepositQuote {
  estimatedAmount: number;
  depositPercent: number;
  minimumDeposit: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
}
