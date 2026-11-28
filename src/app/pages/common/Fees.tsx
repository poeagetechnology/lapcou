import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import {
  DollarSign,
  CheckCircle,
  Clock,
  Download,
  CreditCard,
} from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState";

const feeStructure: Array<{ category: string; amount: number; paid: number; status: string }> = [];
const paymentHistory: Array<{ id: string; date: string; amount: number; method: string; receipt: string; status: string }> = [];

export function Fees() {
  const totalFee = feeStructure.reduce((sum, item) => sum + item.amount, 0);
  const totalPaid = feeStructure.reduce((sum, item) => sum + item.paid, 0);
  const totalDue = totalFee - totalPaid;
  const paidPercentage = totalFee ? ((totalPaid / totalFee) * 100).toFixed(1) : "—";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Fee Management</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">View and pay your fees</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 rounded-xl">
                <DollarSign className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-3xl font-bold">{totalFee ? `$${totalFee}` : "—"}</p>
                <p className="text-sm text-muted-foreground">Total Fee</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-accent/10 rounded-lg">
                <CheckCircle className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-3xl font-bold text-accent">{totalFee ? `$${totalPaid}` : "—"}</p>
                <p className="text-sm text-muted-foreground">{totalFee ? `Paid (${paidPercentage}%)` : "Paid"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-destructive/10 rounded-lg">
                <Clock className="w-6 h-6 text-destructive" />
              </div>
              <div>
                <p className="text-3xl font-bold text-destructive">
                  {totalFee ? `$${totalDue}` : "—"}
                </p>
                <p className="text-sm text-muted-foreground">Due</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Fee Structure</CardTitle>
            {totalDue > 0 && (
              <Button variant="primary">
                <CreditCard className="w-4 h-4 mr-2" />
                Pay Now
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {feeStructure.length === 0 && (
              <EmptyState title="No fee records yet" description="Billing information will appear here when your institution adds it." />
            )}
            {feeStructure.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 border border-border rounded-lg"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`p-2 rounded-lg ${
                      item.status === "paid"
                        ? "bg-accent/10"
                        : "bg-orange-100 dark:bg-orange-900/20"
                    }`}
                  >
                    {item.status === "paid" ? (
                      <CheckCircle className="w-5 h-5 text-accent" />
                    ) : (
                      <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-medium">{item.category}</h4>
                    <p className="text-sm text-muted-foreground">
                      {item.status === "paid"
                        ? `Paid: $${item.paid}`
                        : `Due: $${item.amount}`}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold">${item.amount}</p>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      item.status === "paid"
                        ? "bg-accent/10 text-accent"
                        : "bg-orange-100 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400"
                    }`}
                  >
                    {item.status === "paid" ? "Paid" : "Pending"}
                  </span>
                </div>
              </div>
            ))}

            <div className="pt-4 border-t-2 border-border">
              <div className="flex items-center justify-between text-lg font-semibold">
                <span>Total</span>
                <span>{totalFee ? `$${totalFee}` : "—"}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 font-medium">Date</th>
                  <th className="text-left py-3 px-4 font-medium">Amount</th>
                  <th className="text-left py-3 px-4 font-medium">Method</th>
                  <th className="text-left py-3 px-4 font-medium">
                    Receipt No.
                  </th>
                  <th className="text-left py-3 px-4 font-medium">Status</th>
                  <th className="text-right py-3 px-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paymentHistory.length === 0 && (
                  <tr><td colSpan={6} className="p-4"><EmptyState title="No payment history" description="Your completed payments will appear here." /></td></tr>
                )}
                {paymentHistory.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-b border-border hover:bg-muted/50"
                  >
                    <td className="py-3 px-4">{payment.date}</td>
                    <td className="py-3 px-4 font-semibold">
                      ${payment.amount}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {payment.method}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm">
                      {payment.receipt}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-3 py-1 bg-accent/10 text-accent rounded-full text-sm font-medium">
                        {payment.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button variant="outline" size="sm">
                        <Download className="w-4 h-4 mr-2" />
                        Receipt
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
