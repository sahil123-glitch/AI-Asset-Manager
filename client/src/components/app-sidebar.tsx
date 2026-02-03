import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useFirebaseAuth";
import { Link, useLocation } from "wouter";
import {
  Home,
  Plus,
  Youtube,
  MessageSquare,
  FileText,
  Presentation,
  Calculator,
  CreditCard as Cards,
  BookOpen,
  FileEdit,
  Settings,
  ChevronDown,
  ChevronRight,
  Chrome,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  path: string;
  badge?: string;
  submenu?: { label: string; path: string }[];
}

const menuItems: MenuItem[] = [
  { id: "home", label: "Home", icon: Home, path: "/" },
  { id: "create", label: "Create", icon: Plus, path: "/create" },
  {
    id: "ai-youtube",
    label: "AI YouTube",
    icon: Youtube,
    path: "/youtube",
    submenu: [
      { label: "Transcribe & Summarize", path: "/youtube/transcribe" },
      { label: "Subscriptions", path: "/youtube/subscriptions" },
      { label: "YouTube Notes", path: "/youtube/notes" },
      { label: "Search", path: "/youtube/search" },
    ],
  },
  { id: "ai-chat", label: "AI Chat", icon: MessageSquare, path: "/chat", badge: "New" },
  { id: "ai-pdf", label: "AI PDF", icon: FileText, path: "/pdf" },
  { id: "ai-presentation", label: "AI Presentation", icon: Presentation, path: "/presentation", badge: "Hot" },
  { id: "ai-math", label: "AI Math & Homework", icon: Calculator, path: "/math" },
  { id: "ai-flashcards", label: "AI Flashcards", icon: Cards, path: "/flashcards" },
  { id: "ai-books", label: "AI Book Library", icon: BookOpen, path: "/books" },
];

const bottomItems = [
  { id: "my-notes", label: "My Notes", icon: FileEdit, path: "/notes" },
  { id: "subscriptions", label: "Subscriptions", icon: Settings, path: "/subscriptions" },
];

export function AppSidebar() {
  const { user, signOut } = useAuth();
  const [location] = useLocation();
  const [expandedItems, setExpandedItems] = useState<string[]>(["ai-youtube"]);

  const toggleExpand = (id: string) => {
    setExpandedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  return (
    <Sidebar className="border-r border-white/[0.06] bg-[#0f0f18]">
      <SidebarHeader className="p-4 border-b border-white/[0.06]">
        <Link href="/" data-testid="link-logo">
          <div className="flex items-center gap-3 cursor-pointer">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-lg text-white">StudyTube AI</span>
          </div>
        </Link>
        <Button
          className="mt-4 w-full bg-indigo-600 hover:bg-indigo-500 text-white gap-2"
          size="sm"
          data-testid="button-back-version"
        >
          <ChevronRight className="w-4 h-4" />
          Back to New Version
        </Button>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  {item.submenu ? (
                    <>
                      <SidebarMenuButton
                        onClick={() => toggleExpand(item.id)}
                        isActive={location.startsWith(item.path)}
                        className="text-slate-300 hover:text-white hover:bg-white/[0.05]"
                        data-testid={`nav-${item.id}`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                        {item.badge && (
                          <Badge variant="secondary" className="ml-auto text-xs bg-indigo-500/20 text-indigo-400 border-0">
                            {item.badge}
                          </Badge>
                        )}
                        <ChevronDown
                          className={`w-4 h-4 ml-auto transition-transform ${
                            expandedItems.includes(item.id) ? "rotate-180" : ""
                          }`}
                        />
                      </SidebarMenuButton>
                      {expandedItems.includes(item.id) && (
                        <SidebarMenuSub>
                          {item.submenu.map((sub) => (
                            <SidebarMenuSubItem key={sub.path}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={location === sub.path}
                              >
                                <Link href={sub.path} data-testid={`nav-${sub.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`}>
                                  {sub.label}
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      )}
                    </>
                  ) : (
                    <SidebarMenuButton
                      asChild
                      isActive={location === item.path}
                      className="text-slate-300 hover:text-white hover:bg-white/[0.05]"
                    >
                      <Link href={item.path} data-testid={`nav-${item.id}`}>
                        <item.icon className="w-4 h-4" />
                        <span>{item.label}</span>
                        {item.badge && (
                          <Badge variant="secondary" className="ml-auto text-xs bg-indigo-500/20 text-indigo-400 border-0">
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="mt-4">
          <SidebarGroupContent>
            <SidebarMenu>
              {bottomItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.path}
                    className="text-slate-300 hover:text-white hover:bg-white/[0.05]"
                  >
                    <Link href={item.path} data-testid={`nav-${item.id}`}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                      {item.id === "subscriptions" && (
                        <Badge className="ml-auto bg-orange-500 hover:bg-orange-500 text-white text-xs">
                          Save 30%
                        </Badge>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-white/[0.06]">
        <Button
          variant="outline"
          className="w-full mb-4 border-white/10 text-slate-300 hover:bg-white/[0.05] gap-2"
          size="sm"
          data-testid="button-add-chrome"
        >
          <Chrome className="w-4 h-4" />
          Add to Chrome
        </Button>
        
        {user && (
          <div className="flex items-center gap-3">
            <Avatar className="w-8 h-8">
              <AvatarImage src={user.photoURL || undefined} />
              <AvatarFallback className="bg-indigo-600 text-white text-xs">
                {user.displayName?.charAt(0) || user.email?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user.displayName || "User"}
              </p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
