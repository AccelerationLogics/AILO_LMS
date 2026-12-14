export type Product = {
  id: string;
  kind: 'course' | 'batch';
  pricePaise: number;
  published: boolean;
};
export type Coupon = {
  id: string;
  enabled: boolean;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  expiresAt: Date | null;
  usageLimit: number | null;
  redemptionCount: number;
  appliesTo: readonly { kind: 'course' | 'batch'; id: string }[];
};

/** Product price and coupon state must come from a trusted server-side database read. */
export interface PaymentRepository {
  getProduct(kind: 'course' | 'batch', id: string): Promise<Product | null>;
  getCoupon(code: string): Promise<Coupon | null>;
}

export interface TaxConfig {
  rateBasisPoints: number;
  instituteState: string;
}

export interface QuoteRequest {
  kind: 'course' | 'batch';
  productId: string;
  couponCode?: string;
  buyerState: string;
}

export interface OrderQuote {
  productId: string;
  kind: 'course' | 'batch';
  couponId: string | null;
  basePaise: number;
  discountPaise: number;
  taxablePaise: number;
  gstPaise: number;
  cgstPaise: number;
  sgstPaise: number;
  igstPaise: number;
  totalPaise: number;
}

function validMoney(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

/** Frappe price/GST behaviour, using configurable tax and integer paise. */
export async function quoteOrder(
  repository: PaymentRepository,
  request: QuoteRequest,
  tax: TaxConfig,
  now: Date = new Date(),
): Promise<OrderQuote> {
  if (
    !Number.isSafeInteger(tax.rateBasisPoints) ||
    tax.rateBasisPoints < 0 ||
    tax.rateBasisPoints > 10_000
  )
    throw new Error('invalid-tax-config');
  if (!request.buyerState.trim() || !tax.instituteState.trim()) throw new Error('state-required');
  const product = await repository.getProduct(request.kind, request.productId);
  if (
    !product ||
    !product.published ||
    product.kind !== request.kind ||
    product.id !== request.productId
  )
    throw new Error('product-unavailable');
  if (!validMoney(product.pricePaise)) throw new Error('invalid-product-price');

  let couponId: string | null = null;
  let discountPaise = 0;
  if (request.couponCode) {
    const coupon = await repository.getCoupon(request.couponCode.trim().toUpperCase());
    if (!coupon || !coupon.enabled || (coupon.expiresAt !== null && coupon.expiresAt <= now))
      throw new Error('coupon-unavailable');
    if (coupon.usageLimit !== null && coupon.redemptionCount >= coupon.usageLimit)
      throw new Error('coupon-exhausted');
    if (
      coupon.appliesTo.length &&
      !coupon.appliesTo.some((item) => item.kind === request.kind && item.id === request.productId)
    )
      throw new Error('coupon-wrong-item');
    if (!Number.isSafeInteger(coupon.discountValue) || coupon.discountValue <= 0)
      throw new Error('invalid-coupon');
    if (coupon.discountType === 'percent') {
      if (coupon.discountValue > 100) throw new Error('invalid-coupon');
      discountPaise = Math.round((product.pricePaise * coupon.discountValue) / 100);
    } else {
      discountPaise = Math.min(product.pricePaise, coupon.discountValue);
    }
    couponId = coupon.id;
  }

  const taxablePaise = product.pricePaise - discountPaise;
  const gstPaise = Math.round((taxablePaise * tax.rateBasisPoints) / 10_000);
  const totalPaise = taxablePaise + gstPaise;
  if (!validMoney(gstPaise) || !validMoney(totalPaise)) throw new Error('amount-overflow');
  const intrastate =
    request.buyerState.trim().toLowerCase() === tax.instituteState.trim().toLowerCase();
  const cgstPaise = intrastate ? Math.floor(gstPaise / 2) : 0;
  const sgstPaise = intrastate ? gstPaise - cgstPaise : 0;
  return {
    productId: product.id,
    kind: product.kind,
    couponId,
    basePaise: product.pricePaise,
    discountPaise,
    taxablePaise,
    gstPaise,
    cgstPaise,
    sgstPaise,
    igstPaise: intrastate ? 0 : gstPaise,
    totalPaise,
  };
}
