import { NextRequest, NextResponse } from "next/server"
import { CodegenModel } from "@/lib/db/codegen/schema"
import { connectToDatabase } from "@/lib/db/mongo"

export async function POST(req: NextRequest) {
  try {
    console.log("=== IMPORT START ===")
    await connectToDatabase()
    console.log("DB connected")

    const formData = await req.formData()
    const file = formData.get("file") as File | null
    if (!file || !file.name.endsWith(".json")) {
      return NextResponse.json({ error: "Please upload a JSON file" }, { status: 400 })
    }
    console.log("File received:", file.name)

    const text = await file.text()
    let json
    try {
      json = JSON.parse(text)
      console.log("JSON parsed successfully")
    } catch (e) {
      console.error("JSON parse error:", e)
      return NextResponse.json({ error: "Invalid JSON format" }, { status: 400 })
    }

    const required = ["title", "description", "fullStack", "guides", "model", "codeRendererUrl", "rules"]
    for (const field of required) {
      if (json[field] === undefined) {
        console.error(`Missing field: ${field}`)
        return NextResponse.json({ error: `Missing field: ${field}` }, { status: 400 })
      }
    }
    console.log("All required fields present")

    let sample = await CodegenModel.findOne()
    let isFullStackString = sample && typeof sample.fullStack === "string"
    console.log("FullStack type in DB:", isFullStackString ? "string" : "boolean (or unknown)")

    let fullStackValue: any
    if (isFullStackString) {
      fullStackValue = json.fullStack === true ? "React" : (json.fullStack === false ? "Vue" : json.fullStack)
    } else {
      fullStackValue = json.fullStack === "React" ? true : (json.fullStack === "Vue" ? false : json.fullStack)
    }
    console.log("fullStack resolved to:", fullStackValue)

    if (!Array.isArray(json.rules)) {
      return NextResponse.json({ error: "rules must be array" }, { status: 400 })
    }
    const validTypes = ["public-components", "styles", "private-components", "file-structure", "attention-rules"]
    for (const rule of json.rules) {
      if (!validTypes.includes(rule.type)) {
        return NextResponse.json({ error: `Invalid rule type: ${rule.type}` }, { status: 400 })
      }
      if (!rule.description || typeof rule.description !== "string") {
        return NextResponse.json({ error: "Each rule must have description string" }, { status: 400 })
      }
    }
    console.log("Rules validated")

    const existing = await CodegenModel.findOne({ title: json.title })
    if (existing) {
      return NextResponse.json({ error: `Template with title "${json.title}" already exists` }, { status: 409 })
    }
    console.log("Title is unique")

    const newCodegen = new CodegenModel({
      title: json.title,
      description: json.description,
      fullStack: fullStackValue,
      guides: json.guides,
      model: json.model,
      codeRendererUrl: json.codeRendererUrl,
      rules: json.rules,
      isImported: true,
      importedFrom: "user-import",
      exportCount: 0,
    })

    console.log("Saving new codegen...")
    await newCodegen.save()
    console.log("Saved successfully")

    return NextResponse.json({ id: newCodegen._id, message: "Imported successfully" }, { status: 201 })
  } catch (error: any) {
    console.error("[CODEGEN_IMPORT] ERROR:", error)
    return NextResponse.json({ error: error.message || "Import failed" }, { status: 500 })
  }
}