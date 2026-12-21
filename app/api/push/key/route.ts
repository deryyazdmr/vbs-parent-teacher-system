import { NextResponse } from "next/server";
import { vapidPublicKey } from "@/lib/services/push-notifications";

export async function GET() {
  if (!vapidPublicKey) {
    // Web push is not configured on this deployment.
    return NextResponse.json({ publicKey: null }, { status: 404 });
  }

  return NextResponse.json({ publicKey: vapidPublicKey });
}
