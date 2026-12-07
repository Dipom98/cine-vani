import { connection, NextResponse } from "next/server";
import { fetchMetadata } from "@/lib/streaming-api";

export async function GET() {
  await connection();

  const meta = await fetchMetadata();
  return NextResponse.json(meta, {
    status: 200,
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
