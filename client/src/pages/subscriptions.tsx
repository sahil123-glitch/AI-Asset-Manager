import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Crown,
  Check,
  Sparkles,
  Zap,
  Shield,
  Users,
  Gift,
} from "lucide-react";

const plans = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    features: [
      "3 video summaries per day",
      "Basic AI chat",
      "5 flashcard decks",
      "Community support",
    ],
    cta: "Current Plan",
    current: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$9.99",
    period: "per month",
    badge: "Most Popular",
    features: [
      "Unlimited video summaries",
      "Advanced AI chat with context",
      "Unlimited flashcard decks",
      "PDF upload & analysis",
      "Priority support",
      "Export to PDF/Word",
    ],
    cta: "Upgrade to Pro",
    highlight: true,
  },
  {
    id: "team",
    name: "Team",
    price: "$29.99",
    period: "per month",
    features: [
      "Everything in Pro",
      "5 team members",
      "Shared workspaces",
      "Admin dashboard",
      "API access",
      "Dedicated support",
    ],
    cta: "Contact Sales",
  },
];

const features = [
  {
    icon: Sparkles,
    title: "AI-Powered Summaries",
    description: "Get instant summaries of any YouTube video with key insights highlighted.",
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Analyze videos in seconds, not minutes. Save hours of manual note-taking.",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Your data is encrypted and never shared. We respect your privacy.",
  },
  {
    icon: Users,
    title: "Team Collaboration",
    description: "Share notes and insights with your team. Learn together.",
  },
];

export default function Subscriptions() {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="text-center mb-12">
        <Badge className="mb-4 bg-gradient-to-r from-orange-500/20 to-yellow-500/20 text-orange-400 border-0">
          <Gift className="w-3 h-3 mr-1" />
          Limited Time: Save 30%
        </Badge>
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center justify-center gap-2">
          <Crown className="w-8 h-8 text-yellow-400" />
          Upgrade Your Learning
        </h1>
        <p className="text-slate-400 max-w-xl mx-auto">
          Unlock the full power of AI-assisted learning with our premium plans
        </p>
      </div>

      <div className="grid grid-cols-3 gap-6 mb-12">
        {plans.map((plan) => (
          <Card
            key={plan.id}
            className={`p-6 ${
              plan.highlight
                ? "bg-gradient-to-b from-indigo-500/10 to-purple-500/10 border-indigo-500/30"
                : "bg-white/[0.02] border-white/[0.06]"
            }`}
            data-testid={`plan-${plan.id}`}
          >
            {plan.badge && (
              <Badge className="mb-4 bg-indigo-500 text-white border-0">
                {plan.badge}
              </Badge>
            )}
            <h2 className="text-xl font-semibold text-white mb-2">{plan.name}</h2>
            <div className="flex items-baseline gap-1 mb-4">
              <span className="text-3xl font-bold text-white">{plan.price}</span>
              <span className="text-slate-500">/{plan.period}</span>
            </div>
            <ul className="space-y-3 mb-6">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-center gap-2 text-slate-300 text-sm">
                  <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
            <Button
              className={`w-full ${
                plan.current
                  ? "bg-white/[0.05] text-slate-400 cursor-default"
                  : plan.highlight
                  ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                  : "bg-white/[0.05] text-white hover:bg-white/[0.1]"
              }`}
              disabled={plan.current}
              data-testid={`button-${plan.id}`}
            >
              {plan.cta}
            </Button>
          </Card>
        ))}
      </div>

      <div className="mb-12">
        <h2 className="text-2xl font-semibold text-white text-center mb-8">
          Why Upgrade?
        </h2>
        <div className="grid grid-cols-4 gap-6">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="bg-white/[0.02] border-white/[0.06] p-6 text-center"
            >
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-4">
                <feature.icon className="w-6 h-6 text-indigo-400" />
              </div>
              <h3 className="text-white font-medium mb-2">{feature.title}</h3>
              <p className="text-sm text-slate-500">{feature.description}</p>
            </Card>
          ))}
        </div>
      </div>

      <Card className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border-indigo-500/20 p-8 text-center">
        <h2 className="text-xl font-semibold text-white mb-2">
          Need a custom plan for your organization?
        </h2>
        <p className="text-slate-400 mb-4">
          We offer custom pricing for educational institutions and enterprises
        </p>
        <Button variant="outline" className="border-white/10 text-slate-300" data-testid="button-contact-sales">
          Contact Sales
        </Button>
      </Card>
    </div>
  );
}
