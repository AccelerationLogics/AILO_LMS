import { CheckoutView } from '../../../components/learn/checkout-view';

function pickSingleParam(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' ? value : Array.isArray(value) ? value[0] : undefined;
}

export default async function CheckoutPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<React.JSX.Element> {
  const resolved = await searchParams;
  const courseId = pickSingleParam(resolved.courseId);
  const batchId = pickSingleParam(resolved.batchId);
  const renew = pickSingleParam(resolved.renew) === '1';

  return <CheckoutView initialCourseId={courseId} initialBatchId={batchId} isRenew={renew} />;
}
