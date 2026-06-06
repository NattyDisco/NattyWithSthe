import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

const SettingsPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Configure your system preferences.</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid grid-cols-3 md:grid-cols-9 h-auto">
          <TabsTrigger value="profile" className="gap-2"><User className="h-4 w-4" /><span className="hidden sm:inline">Profile</span></TabsTrigger>
          <TabsTrigger value="general" className="gap-2"><SettingsIcon className="h-4 w-4" /><span className="hidden sm:inline">General</span></TabsTrigger>
          <TabsTrigger value="branches" className="gap-2"><Building2 className="h-4 w-4" /><span className="hidden sm:inline">Branches</span></TabsTrigger>
          <TabsTrigger value="notifications" className="gap-2"><Bell className="h-4 w-4" /><span className="hidden sm:inline">Alerts</span></TabsTrigger>
          <TabsTrigger value="pos" className="gap-2"><Receipt className="h-4 w-4" /><span className="hidden sm:inline">POS</span></TabsTrigger>
          <TabsTrigger value="appearance" className="gap-2"><Palette className="h-4 w-4" /><span className="hidden sm:inline">Theme</span></TabsTrigger>
          <TabsTrigger value="security" className="gap-2"><Shield className="h-4 w-4" /><span className="hidden sm:inline">Security</span></TabsTrigger>
          <TabsTrigger value="data" className="gap-2"><Database className="h-4 w-4" /><span className="hidden sm:inline">Data</span></TabsTrigger>
          <TabsTrigger value="audit" className="gap-2"><ScrollText className="h-4 w-4" /><span className="hidden sm:inline">Audit</span></TabsTrigger>
        </TabsList>

        <TabsContent value="profile"><ProfileCard /></TabsContent>
        <TabsContent value="general"><GeneralSection /></TabsContent>
        <TabsContent value="branches"><BranchesSection /></TabsContent>
        <TabsContent value="notifications"><NotificationsSection /></TabsContent>
        <TabsContent value="pos"><PosSection /></TabsContent>
        <TabsContent value="appearance"><AppearanceSection /></TabsContent>
        <TabsContent value="security"><SecuritySection /></TabsContent>
        <TabsContent value="data"><DataSection /></TabsContent>
        <TabsContent value="audit"><AuditLogSection /></TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;

