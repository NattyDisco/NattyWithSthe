import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, CalendarCheck, CalendarOff, DollarSign } from "lucide-react";
import { useEmployees } from "@/context/EmployeeContext";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import dashboardHero from "@/assets/dashboard-hero.jpg";

const Dashboard = () => {
  const { employees } = useEmployees();
  const { formatCurrency } = useSystemSettings();

  const stats = [
    { title: "Total Employees", value: employees.length, icon: Users, color: "text-primary" },
    { title: "Present Today", value: Math.floor(employees.length * 0.8), icon: CalendarCheck, color: "text-success" },
    { title: "Pending Leaves", value: 3, icon: CalendarOff, color: "text-warning" },
    { title: "Monthly Payroll", value: formatCurrency(employees.reduce((s, e) => s + e.salary, 0), { decimals: 0 }), icon: DollarSign, color: "text-info" },
  ];

  return (
    <div className="space-y-6">
      <div
        className="relative overflow-hidden rounded-xl border shadow-sm"
        style={{
          backgroundImage: `linear-gradient(135deg, hsl(var(--primary) / 0.85), hsl(var(--accent) / 0.65)), url(${dashboardHero})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="px-6 py-10 md:px-10 md:py-14 text-primary-foreground">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Welcome back 👋</h1>
          <p className="mt-2 text-primary-foreground/80 max-w-xl">
            Here's a snapshot of your workforce, attendance, and payroll performance today.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <stat.icon className={`h-5 w-5 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { text: "Ahmed Al-Rashid requested annual leave", time: "2 hours ago" },
              { text: "Sara Johnson's work visa updated", time: "5 hours ago" },
              { text: "Payroll processed for February", time: "1 day ago" },
              { text: "New employee John Smith added", time: "3 days ago" },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
                <span className="text-sm">{item.text}</span>
                <span className="text-xs text-muted-foreground">{item.time}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Department Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(
              employees.reduce((acc, e) => {
                acc[e.department] = (acc[e.department] || 0) + 1;
                return acc;
              }, {} as Record<string, number>)
            ).map(([dept, count]) => (
              <div key={dept} className="flex items-center justify-between py-2 border-b last:border-0">
                <span className="text-sm font-medium">{dept}</span>
                <span className="text-sm text-muted-foreground">{count} employees</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
