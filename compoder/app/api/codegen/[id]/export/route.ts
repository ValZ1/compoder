import { NextRequest, NextResponse } from "next/server"
import { CodegenModel } from "@/lib/db/codegen/schema"
import { connectToDatabase } from "@/lib/db/mongo"

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase()

    const codegen = await CodegenModel.findById(params.id).lean()
    if (!codegen) {
      return NextResponse.json({ error: "Codegen not found" }, { status: 404 })
    }

    await CodegenModel.updateOne({ _id: params.id }, { $inc: { exportCount: 1 } })

    const fullStackBoolean = codegen.fullStack === "React" ? true : false

    const exportData = {
      title: codegen.title,
      description: codegen.description,
      fullStack: fullStackBoolean,
      guides: codegen.guides,
      model: codegen.model,
      codeRendererUrl: codegen.codeRendererUrl,
      rules: codegen.rules.map((rule: any) => ({
        type: rule.type,
        description: rule.description,
        ...(rule.prompt && { prompt: rule.prompt }),
        ...(rule.dataSet && { dataSet: rule.dataSet }),
        ...(rule.docs && { docs: rule.docs }),
      })),
    }

    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(
          codegen.title
        )}-template.json"`,
      },
    })
  } catch (error) {
    console.error("[CODEGEN_EXPORT]", error)
    return NextResponse.json({ error: "Export failed" }, { status: 500 })
  }
}

export const dynamic = "force-dynamic"