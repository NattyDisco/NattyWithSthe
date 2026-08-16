import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { User, Settings as SettingsIcon, Bell, Receipt, Palette, Shield, Database, Building2, ScrollText } from "lucide-react";
import ProfileCard from "@/components/settings/ProfileCard";
import GeneralSection from "@/components/settings/GeneralSection";
import NotificationsSection from "@/components/settings/NotificationsSection";
import PosSection from "@/components/settings/PosSection";
import AppearanceSection from "@/components/settings/AppearanceSection";
import SecuritySection from "@/components/settings/SecuritySection";
import DataSection from "@/components/settings/DataSection";
import BranchesSection from "@/components/settings/BranchesSection";
import AuditLogSection from "@/components/settings/AuditLogSection";
import { PageBackground } from "@/components/PageBackground";

const SettingsPage = () => {
  const navigate = useNavigate();
  return (
    <PageBackground variant="settings">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground">Configure your system preferences.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/")} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <div className="w-full overflow-x-auto">
            <TabsList className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-9 h-auto p-1 bg-muted/50 min-w-[640px]">
              <TabsTrigger value="profile" className="gap-1 sm:gap-2 rounded-xl"><User className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">Profile</span></TabsTrigger>
              <TabsTrigger value="general" className="gap-1 sm:gap-2 rounded-xl"><SettingsIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">General</span></TabsTrigger>
              <TabsTrigger value="branches" className="gap-1 sm:gap-2 rounded-xl"><Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">Branches</span></TabsTrigger>
              <TabsTrigger value="notifications" className="gap-1 sm:gap-2 rounded-xl"><Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">Alerts</span></TabsTrigger>
              <TabsTrigger value="pos" className="gap-1 sm:gap-2 rounded-xl"><Receipt className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">POS</span></TabsTrigger>
              <TabsTrigger value="appearance" className="gap-1 sm:gap-2 rounded-xl"><Palette className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">Theme</span></TabsTrigger>
              <TabsTrigger value="security" className="gap-1 sm:gap-2 rounded-xl"><Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">Security</span></TabsTrigger>
              <TabsTrigger value="data" className="gap-1 sm:gap-2 rounded-xl"><Database className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">Data</span></TabsTrigger>
              <TabsTrigger value="audit" className="gap-1 sm:gap-2 rounded-xl"><ScrollText className="h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="hidden sm:inline text-xs sm:text-sm">Audit</span></TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="profile" className="animate-enter"><ProfileCard /></TabsContent>
          <TabsContent value="general" className="animate-enter"><GeneralSection /></TabsContent>
          <TabsContent value="branches" className="animate-enter"><BranchesSection /></TabsContent>
          <TabsContent value="notifications" className="animate-enter"><NotificationsSection /></TabsContent>
          <TabsContent value="pos" className="animate-enter"><PosSection /></TabsContent>
          <TabsContent value="appearance" className="animate-enter"><AppearanceSection /></TabsContent>
          <TabsContent value="security" className="animate-enter"><SecuritySection /></TabsContent>
          <TabsContent value="data" className="animate-enter"><DataSection /></TabsContent>
          <TabsContent value="audit" className="animate-enter"><AuditLogSection /></TabsContent>
        </Tabs>
      </div>
    </PageBackground>
  );
};

export default SettingsPage;
