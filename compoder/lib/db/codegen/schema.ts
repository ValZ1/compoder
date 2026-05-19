import mongoose from "mongoose"
import { Codegen } from "./types"

const CodegenRuleSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: [
      "public-components",
      "styles",
      "private-components",
      "file-structure",
      "attention-rules",
    ],
    required: true,
  },
  description: { type: String, default: "", required: true },
  dataSet: { type: [String], default: undefined },
  prompt: { type: String, default: undefined },
  docs: {
    type: Object,
    of: {
      type: Object,
      of: { description: String, api: String },
    },
    default: undefined,
  },
})

const CodegenSchema = new mongoose.Schema<Codegen>(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    fullStack: { type: Boolean, required: true }, 
    guides: { type: [String], default: [], required: true },
    model: { type: String, required: true },
    codeRendererUrl: { type: String, required: true },
    rules: { type: [CodegenRuleSchema], default: [], required: true },

    isImported: { type: Boolean, default: false, required: true },
    importedFrom: { type: String, default: null },
    exportCount: { type: Number, default: 0, required: true },
  },
  { timestamps: true }
)

export const CodegenModel =
  mongoose.models.Codegen || mongoose.model<Codegen>("Codegen", CodegenSchema)