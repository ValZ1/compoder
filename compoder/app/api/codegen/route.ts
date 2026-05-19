import { NextResponse } from "next/server"
import { CodegenModel } from "@/lib/db/codegen/schema"
import { connectToDatabase } from "@/lib/db/mongo"

export async function GET() {
  try {
    await connectToDatabase()
    const codegens = await CodegenModel.find().sort({ createdAt: -1 }).lean()
    return NextResponse.json(codegens)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 })
  }
}