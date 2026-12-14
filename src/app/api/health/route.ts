import { NextResponse } from "next/server";
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "credresolve-sales-agent",
    model_configured: !!process.env.GEMINI_API_KEY,
    database_configured: !!(
      process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ),
    version: "1.0.0",
  });
}
