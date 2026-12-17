import type {
  Customer,
  Dataset,
  PaymentMethod,
  Plan,
  Transaction,
  TransactionStatus,
} from "./types";

export const DEMO_AS_OF = "2026-10-30T12:00:00.000Z";
export const demoPlans: Plan[] = [
  {
    id: "plan-starter",
    plan_name: "Starter",
    monthly_price: 49,
  },
  {
    id: "plan-growth",
    plan_name: "Growth",
    monthly_price: 149,
  },
  {
    id: "plan-scale",
    plan_name: "Scale",
    monthly_price: 499,
  },
];

const companies = [
  "Harbor Freight Tech",
  "Kestrel Medical",
  "Brampton Industrial",
  "Oakhaven Logistics",
  "Redwood Packaging",
  "Cinder Materials",
  "Solano Bio",
  "Alder & Finch",
  "Granite Payroll",
  "Linden Cold Chain",
  "Caldera Robotics",
  "Marrow Diagnostics",
  "Trellis AgTech",
  "Vanguard Marine",
  "Sable Printing",
  "Barrow Acoustics",
  "Portside Customs",
  "Verbena Foods",
  "Rowan Instruments",
  "Hearthstone HVAC",
  "Corvus Fleet",
  "Dover Chemical",
  "Kiln Ceramics Co.",
  "Pendleton Millwork",
];

function choosePaymentMethod(
  planName: string,
  selector: number,
): PaymentMethod {
  if (planName === "Scale") {
    return selector % 4 === 0 ? "Card" : selector % 2 === 0 ? "ACH" : "Wire";
  }
  if (planName === "Growth") {
    return selector % 3 === 0 ? "Card" : "ACH";
  }
  return selector % 4 === 0 ? "ACH" : "Card";
}

function describeStatusNote(
  status: TransactionStatus,
  method: PaymentMethod,
  variant: number,
): string {
  if (status === "Success") {
    if (method === "ACH") return "Settled via ACH clearing";
    if (method === "Wire") return "Wire settlement confirmed";
    return "Captured on corporate card";
  }
  if (status === "Pending") {
    if (method === "ACH") return "ACH clearing — est. 2 business days";
    if (method === "Wire") return "Awaiting incoming wire confirmation";
    return variant % 2 === 0
      ? "Net-15 remittance in review"
      : "Authorization hold — pending capture";
  }
  if (method === "ACH") return "ACH return (R01) — insufficient funds";
  if (method === "Wire") return "Wire reference mismatch — returned";
  return variant % 2 === 0
    ? "Card expired — renewal requested"
    : "Issuer declined — retry pending";
}

export function createDemoDataset(): Dataset {
  const customers: Customer[] = companies.map((name, index) => {
    const createdAt =
      index >= 22
        ? new Date(Date.UTC(2026, 9, 4 + (index - 22) * 7)).toISOString()
        : new Date(
            Date.UTC(2025, 9 + Math.floor(index / 2), 2 + (index % 12)),
          ).toISOString();
    return {
      id: `CUS-${String(index + 1).padStart(4, "0")}`,
      name,
      email: `billing@${name.toLowerCase().replace(/[^a-z0-9]/g, "")}.example`,
      created_at: createdAt,
      status: index % 7 === 0 ? "Inactive" : "Active",
    };
  });

  const transactions: Transaction[] = [];
  for (let month = 0; month < 12; month++) {
    const size = 34 + month * 3;
    for (let index = 0; index < size; index++) {
      const customer = customers[(index + month * 3) % customers.length];
      const plan = demoPlans[(index + month) % demoPlans.length];
      const marker = (index * 7 + month) % 20;
      const createdAt = new Date(
        Date.UTC(2025, 10 + month, 1 + (index % 28), 9 + (index % 9)),
      ).toISOString();
      // Only customers acquired by this payment's date can appear in the ledger.
      if (createdAt < customer.created_at) continue;
      const status: TransactionStatus =
        marker < 16 ? "Success" : marker < 19 ? "Pending" : "Failed";
      const paymentMethod = choosePaymentMethod(
        plan.plan_name,
        index + month * 5,
      );
      const year = createdAt.slice(0, 4);
      transactions.push({
        id: `PAY-${year}-${String(transactions.length + 1).padStart(4, "0")}`,
        amount: plan.monthly_price,
        status,
        payment_method: paymentMethod,
        status_note: describeStatusNote(status, paymentMethod, index + month),
        created_at: createdAt,
        customer: { name: customer.name, email: customer.email },
        plan: plan.plan_name,
      });
    }
  }
  return { customers, transactions };
}
