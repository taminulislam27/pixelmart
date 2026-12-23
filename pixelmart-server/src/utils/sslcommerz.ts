import { env, sslBaseUrl } from "../config/env";
import { HttpError } from "../middleware/errorHandler";

/** SSLCommerz integration — initiation and validation happen only on the server. */
export const sslConfigured = () => Boolean(env.sslStoreId && env.sslStorePass);

export interface InitParams {
  tranId: string;
  totalAmount: number;
  customerName: string;
  customerEmail: string;
  productName: string;
  orderId: string;
}

const base = () => ({ store_id: env.sslStoreId, store_passwd: env.sslStorePass });

export async function initPayment(p: InitParams): Promise<string> {
  if (!sslConfigured()) throw new HttpError(503, "Payment gateway is not configured");
  // Callback URLs point at this API so val_id is received and verified server-side first.
  const serverBase = process.env.PUBLIC_API_URL?.replace(/\/$/, "") ?? `http://localhost:${env.port}`;
  const form = new URLSearchParams({
    ...base(),
    total_amount: String(p.totalAmount),
    currency: "BDT",
    tran_id: p.tranId,
    success_url: `${serverBase}/api/payments/sslcommerz/success`,
    fail_url: `${serverBase}/api/payments/sslcommerz/fail`,
    cancel_url: `${serverBase}/api/payments/sslcommerz/cancel`,
    ipn_url: `${serverBase}/api/payments/sslcommerz/ipn`,
    cus_name: p.customerName,
    cus_email: p.customerEmail,
    cus_phone: "01700000000",
    cus_add1: "Dhaka, Bangladesh",
    cus_city: "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    shipping_method: "NO",
    product_name: p.productName.slice(0, 100),
    product_category: "Digital Product",
    product_profile: "general",
    num_of_item: "1",
    value_a: p.orderId,
  });
  const res = await fetch(`${sslBaseUrl}/gwprocess/v4/api.php`, { method: "POST", body: form });
  const body = (await res.json().catch(() => ({}))) as Record<string, string>;
  if (body.GatewayPageURL) return body.GatewayPageURL;
  throw new HttpError(502, `Payment gateway error: ${body.failedreason ?? res.status}`);
}

export interface ValidationResult {
  status: string;
  tran_id?: string;
  amount?: string;
  bank_tran_id?: string;
  card_type?: string;
  currency?: string;
  val_id?: string;
}

export async function validatePayment(valId: string): Promise<ValidationResult> {
  if (!sslConfigured()) throw new HttpError(503, "Payment gateway is not configured");
  const form = new URLSearchParams({ ...base(), val_id: valId, format: "json" });
  const res = await fetch(`${sslBaseUrl}/validator/api/validationserverAPI.php`, {
    method: "POST",
    body: form,
  });
  return (await res.json().catch(() => ({}))) as ValidationResult;
}
