import { Link } from "react-router-dom";
import { Wallet, TrendingUp, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <header className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-lg">
          <Wallet className="h-5 w-5 text-primary" />
          Expense Tracker
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" asChild>
            <Link to="/login">Login</Link>
          </Button>
          <Button asChild>
            <Link to="/register">Get Started</Link>
          </Button>
        </div>
      </header>

      <main className="container py-20 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl mb-6">
          Take control of your finances
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          Track your expenses and income, understand your spending patterns, and reach your
          financial goals.
        </p>
        <Button size="lg" asChild>
          <Link to="/register">Start for free</Link>
        </Button>

        <div className="grid sm:grid-cols-3 gap-8 mt-20 text-left">
          {[
            {
              icon: <Wallet className="h-8 w-8 text-primary" />,
              title: "Track Everything",
              desc: "Log expenses and income across customizable categories.",
            },
            {
              icon: <TrendingUp className="h-8 w-8 text-primary" />,
              title: "Understand Trends",
              desc: "Visual reports reveal where your money goes each month.",
            },
            {
              icon: <Shield className="h-8 w-8 text-primary" />,
              title: "Secure & Private",
              desc: "Your data is encrypted and belongs only to you.",
            },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="rounded-lg border bg-card p-6">
              {icon}
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
