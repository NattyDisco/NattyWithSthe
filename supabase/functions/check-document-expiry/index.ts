import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const ALERT_EMAIL = "ndabanattyhlojeng@gmail.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Find documents expiring within 10 days
    const now = new Date();
    const tenDaysFromNow = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
    const todayStr = now.toISOString().split("T")[0];
    const futureStr = tenDaysFromNow.toISOString().split("T")[0];

    const { data: expiringDocs, error } = await supabase
      .from("documents")
      .select("*")
      .gte("expiry_date", todayStr)
      .lte("expiry_date", futureStr);

    if (error) throw error;

    if (!expiringDocs || expiringDocs.length === 0) {
      return new Response(JSON.stringify({ message: "No expiring documents found" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build email content
    const docList = expiringDocs
      .map((doc) => `• ${doc.name} (Type: ${doc.type}) — Expires: ${doc.expiry_date}`)
      .join("\n");

    const emailBody = `Document Expiry Alert\n\nThe following documents are expiring within the next 10 days:\n\n${docList}\n\nPlease take necessary action to renew these documents.`;

    // Use Lovable AI gateway to send notification (log for now, integrate email service)
    console.log(`Alert email to ${ALERT_EMAIL}:\n${emailBody}`);

    return new Response(
      JSON.stringify({
        message: `Found ${expiringDocs.length} expiring document(s)`,
        documents: expiringDocs,
        alertEmail: ALERT_EMAIL,
        emailBody,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error checking document expiry:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
