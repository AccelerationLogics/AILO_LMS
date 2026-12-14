import type { CouponItemsRow, CouponsRow } from './contracts';

export const INSTITUTE_HOME_STATE = 'Maharashtra';
export const GST_RATE_PERCENT = 18;

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

const STATE_BY_COMPARABLE = new Map<string, string>(
  INDIAN_STATES.map((state) => [normalizeStateKey(state), state]),
);

function normalizeStateKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Resolves an Indian state or union territory name to its canonical GST spelling.
 */
export function canonicalIndianState(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  return STATE_BY_COMPARABLE.get(normalizeStateKey(value)) ?? null;
}

export interface FormatInrOptions {
  readonly showDecimals?: boolean;
  readonly zeroLabel?: string;
}

function formatIndianInteger(wholeRupees: number): string {
  const digits = String(Math.max(0, Math.trunc(wholeRupees)));
  if (digits.length <= 3) {
    return digits;
  }
  const lastThree = digits.slice(-3);
  const leading = digits.slice(0, -3);
  const groupedLeading = leading.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedLeading},${lastThree}`;
}

/**
 * Formats integer paise into Indian Rupee currency strings using en-IN grouping.
 */
export function formatInrFromPaise(paise: number, options: FormatInrOptions = {}): string {
  const safePaise = Number.isFinite(paise) ? Math.round(paise) : 0;
  if (safePaise === 0 && options.zeroLabel !== undefined) {
    return options.zeroLabel;
  }

  const sign = safePaise < 0 ? '-' : '';
  const absPaise = Math.abs(safePaise);
  const wholeRupees = Math.floor(absPaise / 100);
  const remainderPaise = absPaise % 100;
  const hasFraction = options.showDecimals ?? remainderPaise !== 0;
  const formattedWhole = formatIndianInteger(wholeRupees);

  if (hasFraction) {
    return `${sign}₹${formattedWhole}.${String(remainderPaise).padStart(2, '0')}`;
  }
  return `${sign}₹${formattedWhole}`;
}

/**
 * Formats a sequential financial-year invoice number (e.g. INV/2026-27/0042).
 */
export function formatInvoiceNumber(financialYear: string, number: number): string {
  const padded = String(Math.max(0, Math.trunc(number))).padStart(4, '0');
  return `INV/${financialYear}/${padded}`;
}

const GSTIN_PATTERN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

/**
 * Validates an optional 15-character Indian GSTIN. Empty input is considered valid.
 */
export function validateGstin(rawGstin: string): boolean {
  const trimmed = rawGstin.trim().toUpperCase();
  if (!trimmed) {
    return true;
  }
  const statePrefix = Number.parseInt(trimmed.slice(0, 2), 10);
  if (Number.isNaN(statePrefix) || statePrefix < 1 || statePrefix > 38) {
    return false;
  }
  return GSTIN_PATTERN.test(trimmed);
}

export interface CouponTarget {
  readonly courseId?: string;
  readonly batchId?: string;
}

export interface CouponApplicationResult {
  readonly valid: boolean;
  readonly discountPaise: number;
  readonly reason?: string;
}

/**
 * Computes coupon discount in integer paise after validating status, expiry, and item scope.
 */
export function applyCouponToAmount(
  basePaise: number,
  coupon: CouponsRow | null,
  nowIso: string = new Date().toISOString(),
  target?: CouponTarget,
  couponItems?: readonly CouponItemsRow[],
): CouponApplicationResult {
  const safeBase = Math.max(0, Math.round(basePaise));
  if (!coupon) {
    return { valid: false, discountPaise: 0, reason: 'Coupon code not found.' };
  }
  if (!coupon.enabled) {
    return { valid: false, discountPaise: 0, reason: 'This coupon is currently disabled.' };
  }
  if (coupon.expires_at !== null) {
    const expiresMs = Date.parse(coupon.expires_at);
    const nowMs = Date.parse(nowIso);
    if (!Number.isNaN(expiresMs) && !Number.isNaN(nowMs) && expiresMs <= nowMs) {
      return { valid: false, discountPaise: 0, reason: 'This coupon has expired.' };
    }
  }

  if (couponItems && target) {
    const scopedRows = couponItems.filter((item) => item.coupon_id === coupon.id);
    if (scopedRows.length > 0) {
      const matchesTarget = scopedRows.some(
        (item) =>
          (target.courseId !== undefined && item.course_id === target.courseId) ||
          (target.batchId !== undefined && item.batch_id === target.batchId),
      );
      if (!matchesTarget) {
        return {
          valid: false,
          discountPaise: 0,
          reason: 'This coupon does not apply to the selected course or batch.',
        };
      }
    }
  }

  if (coupon.discount_type === 'percent') {
    const clampedPct = Math.max(0, Math.min(100, coupon.discount_value));
    const discountPaise = Math.min(safeBase, Math.round((safeBase * clampedPct) / 100));
    return { valid: true, discountPaise };
  }

  if (coupon.discount_type === 'fixed') {
    const discountPaise = Math.min(safeBase, Math.max(0, Math.round(coupon.discount_value)));
    return { valid: true, discountPaise };
  }

  return { valid: false, discountPaise: 0, reason: 'Unsupported coupon discount type.' };
}

export interface CheckoutBreakdownInput {
  readonly basePaise: number;
  readonly coupon: CouponsRow | null;
  readonly couponItems?: readonly CouponItemsRow[];
  readonly target?: CouponTarget;
  readonly billingState: string;
  readonly instituteState?: string;
  readonly nowIso?: string;
}

export interface CheckoutBreakdown {
  readonly basePaise: number;
  readonly discountPaise: number;
  readonly taxablePaise: number;
  readonly gstPaise: number;
  readonly cgstPaise: number;
  readonly sgstPaise: number;
  readonly igstPaise: number;
  readonly totalPaise: number;
  readonly taxMode: 'cgst_sgst' | 'igst';
  readonly couponApplied: boolean;
  readonly couponReason?: string;
}

/**
 * Calculates server-style integer-paise checkout totals and CGST/SGST vs IGST split.
 */
export function calculateCheckoutBreakdown(input: CheckoutBreakdownInput): CheckoutBreakdown {
  const safeBase = Math.max(0, Math.round(input.basePaise));
  const couponResult = input.coupon
    ? applyCouponToAmount(safeBase, input.coupon, input.nowIso, input.target, input.couponItems)
    : { valid: false, discountPaise: 0 };

  const discountPaise = couponResult.valid ? couponResult.discountPaise : 0;
  const taxablePaise = Math.max(0, safeBase - discountPaise);
  const gstPaise = Math.round((taxablePaise * GST_RATE_PERCENT) / 100);

  const canonicalBilling = canonicalIndianState(input.billingState);
  const canonicalInstitute = canonicalIndianState(input.instituteState ?? INSTITUTE_HOME_STATE);
  const isIntraState =
    canonicalBilling !== null &&
    canonicalInstitute !== null &&
    canonicalBilling === canonicalInstitute;

  if (isIntraState) {
    const cgstPaise = Math.floor(gstPaise / 2);
    const sgstPaise = gstPaise - cgstPaise;
    return {
      basePaise: safeBase,
      discountPaise,
      taxablePaise,
      gstPaise,
      cgstPaise,
      sgstPaise,
      igstPaise: 0,
      totalPaise: taxablePaise + gstPaise,
      taxMode: 'cgst_sgst',
      couponApplied: couponResult.valid,
      couponReason: couponResult.reason,
    };
  }

  return {
    basePaise: safeBase,
    discountPaise,
    taxablePaise,
    gstPaise,
    cgstPaise: 0,
    sgstPaise: 0,
    igstPaise: gstPaise,
    totalPaise: taxablePaise + gstPaise,
    taxMode: 'igst',
    couponApplied: couponResult.valid,
    couponReason: couponResult.reason,
  };
}
