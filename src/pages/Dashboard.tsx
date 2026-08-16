import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, CalendarCheck, CalendarOff, DollarSign, TrendingUp, Clock, Activity, Building2 } from "lucide-react";
import { useEmployees } from "@/context/EmployeeContext";
import { useSystemSettings } from "@/context/SystemSettingsContext";
import { PageBackground } from "@/components/PageBackground";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const Dashboard = () => {
  const { employees } = useEmployees();
  const { formatCurrency } = useSystemSettings();
  const navigate = useNavigate();
  const [pendingCompanies, setPendingCompanies] = useState(0);

  useEffect(() => {
    const loadPending = async () => {
      const { count } = await supabase
        .from("companies")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending_approval");
      setPendingCompanies(count || 0);
    };
    loadPending();
  }, []);

  const stats = [
    { title: "Total Employees", value: employees.length, icon: Users, color: "text-primary", bg: "bg-primary/10" },
    { title: "Present Today", value: Math.floor(employees.length * 0.8), icon: CalendarCheck, color: "text-success", bg: "bg-success/10" },
    { title: "Pending Leaves", value: 3, icon: CalendarOff, color: "text-warning", bg: "bg-warning/10" },
    { title: "Monthly Payroll", value: formatCurrency(employees.reduce((s, e) => s + e.salary, 0), { decimals: 0 }), icon: DollarSign, color: "text-info", bg: "bg-info/10" },
    ...(pendingCompanies > 0 ? [{ title: "Pending Company Approvals", value: pendingCompanies, icon: Building2, color: "text-warning", bg: "bg-warning/10", link: "/company-approvals" }] : []),
  ];

  return (
    <PageBackground variant="dashboard">
      <div className="space-y-8">
        {}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-primary/90 to-accent p-8 md:p-12 text-white shadow-2xl animate-enter-up">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-3">
                Welcome back
              </h1>
              <p className="text-white/80 text-lg max-w-xl">
                Here's a snapshot of your workforce, attendance, and payroll performance today.
              </p>
            </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <Button variant="secondary" size="sm" onClick={() => navigate("/")} className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm w-full sm:w-auto">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            <Link to="/employees" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm w-full sm:w-auto">
                <Users className="h-4 w-4 mr-2" /> Manage Team
              </Button>
            </Link>
            <Link to="/attendance" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm w-full sm:w-auto">
                <Activity className="h-4 w-4 mr-2" /> Attendance
              </Button>
            </Link>
          </div>
          </div>
        </div>

        {}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, idx) => {
            const CardComponent = stat.link ? Link : "div";
            return (
              <CardComponent key={stat.title} to={stat.link || "#"} className={stat.link ? "" : ""}>
                <Card className="animate-enter-up" style={{ animationDelay: `${idx * 100}ms` }}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1">{stat.title}</p>
                        <p className="text-3xl font-bold tracking-tight">{stat.value}</p>
                      </div>
                      <div className={`h-12 w-12 rounded-2xl ${stat.bg} flex items-center justify-center`}>
                        <stat.icon className={`h-6 w-6 ${stat.color}`} />
                      </div>
                    </div>
                    <div className="mt-4 flex items-center gap-1 text-xs text-muted-foreground">
                      <TrendingUp className="h-3 w-3 text-success" />
                      <span className="text-success font-medium">+12%</span>
                      <span>from last month</span>
                    </div>
                  </CardContent>
                </Card>
              </CardComponent>
            );
          })}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="animate-enter-up" style={{ animationDelay: "400ms" }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { text: "Ahmed Al-Rashid requested annual leave", time: "2 hours ago", icon: CalendarCheck },
                { text: "Sara Johnson's work visa updated", time: "5 hours ago", icon: Users },
                { text: "Payroll processed for February", time: "1 day ago", icon: DollarSign },
                { text: "New employee John Smith added", time: "3 days ago", icon: Users },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-4 py-3 border-b last:border-0 hover:bg-muted/30 rounded-xl px-3 transition-colors">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium block truncate">{item.text}</span>
                    <span className="text-xs text-muted-foreground">{item.time}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="animate-enter-up" style={{ animationDelay: "500ms" }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Department Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(
                employees.reduce((acc, e) => {
                  acc[e.department] = (acc[e.department] || 0) + 1;
                  return acc;
                }, {} as Record<string, number>)
              ).map(([dept, count]) => (
                <div key={dept} className="flex items-center justify-between py-3 border-b last:border-0 hover:bg-muted/30 rounded-xl px-3 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
                      <span className="text-sm font-bold">{dept.charAt(0)}</span>
                    </div>
                    <span className="text-sm font-medium">{dept}</span>
                  </div>
                  <span className="text-sm font-bold text-primary">{count} employees</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageBackground>
  );
};

export default Dashboard;
