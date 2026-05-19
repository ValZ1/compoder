export interface CodegenRule {
  type:
    | "public-components"
    | "styles"
    | "private-components"
    | "file-structure"
    | "attention-rules"
  description: string
  prompt?: string
  dataSet?: string[]
  docs?: {
    [libraryName: string]: {
      [componentName: string]: { description: string; api: string }
    }
  }
}

export interface Codegen {
  title: string
  description: string
  fullStack: boolean
  guides: string[]
  model: string
  codeRendererUrl: string
  rules: CodegenRule[]
  isImported: boolean
  importedFrom: string | null
  exportCount: number
  createdAt?: Date
  updatedAt?: Date
}