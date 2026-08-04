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
          <TabsList className="grid grid-cols-3 md:grid-cols-9 h-auto p-1 bg-muted/50">
            <TabsTrigger value="profile" className="gap-2 rounded-xl"><User className="h-4 w-4" /><span className="hidden sm:inline">Profile</span></TabsTrigger>
            <TabsTrigger value="general" className="gap-2 rounded-xl"><SettingsIcon className="h-4 w-4" /><span className="hidden sm:inline">General</span></TabsTrigger>
            <TabsTrigger value="branches" className="gap-2 rounded-xl"><Building2 className="h-4 w-4" /><span className="hidden sm:inline">Branches</span></TabsTrigger>
            <TabsTrigger value="notifications" className="gap-2 rounded-xl"><Bell className="h-4 w-4" /><span className="hidden sm:inline">Alerts</span></TabsTrigger>
            <TabsTrigger value="pos" className="gap-2 rounded-xl"><Receipt className="h-4 w-4" /><span className="hidden sm:inline">POS</span></TabsTrigger>
            <TabsTrigger value="appearance" className="gap-2 rounded-xl"><Palette className="h-4 w-4" /><span className="hidden sm:inline">Theme</span></TabsTrigger>
            <TabsTrigger value="security" className="gap-2 rounded-xl"><Shield className="h-4 w-4" /><span className="hidden sm:inline">Security</span></TabsTrigger>
            <TabsTrigger value="data" className="gap-2 rounded-xl"><Database className="h-4 w-4" /><span className="hidden sm:inline">Data</span></TabsTrigger>
            <TabsTrigger value="audit" className="gap-2 rounded-xl"><ScrollText className="h-4 w-4" /><span className="hidden sm:inline">Audit</span></TabsTrigger>
          </TabsList>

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
