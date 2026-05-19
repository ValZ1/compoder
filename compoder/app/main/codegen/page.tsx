"use client"

import { useState, useEffect } from "react"
import { AppHeader } from "@/components/biz/AppHeader"
import { Button } from "@/components/ui/button"
import { Download, Upload } from "lucide-react"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"

export default function Codegen() {
  const [codegens, setCodegens] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [importModalOpen, setImportModalOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)

  const fetchCodegens = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/codegen")
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setCodegens(data)
    } catch (err) {
      toast.error("Failed to load templates")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCodegens()
  }, [])

  const handleExport = async (id: string, title: string) => {
    try {
      const res = await fetch(`/api/codegen/${id}/export`)
      if (!res.ok) throw new Error("Export failed")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${title}-template.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success("Template exported")
      await fetchCodegens()
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.name.endsWith(".json")) {
      setSelectedFile(file)
    } else {
      toast.error("Please select a JSON file")
      setSelectedFile(null)
    }
  }

  const handleImport = async () => {
    if (!selectedFile) return
    setImporting(true)
    const formData = new FormData()
    formData.append("file", selectedFile)

    try {
      const res = await fetch("/api/codegen/import", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        const errorMsg = data.error || (data.details ? data.details.join(", ") : "Import failed")
        toast.error(errorMsg)
        return
      }
      toast.success("Template imported")
      setImportModalOpen(false)
      setSelectedFile(null)
      await fetchCodegens()
    } catch (err: any) {
      console.error("Import error:", err)
      toast.error(err.message || "Network error")
    } finally {
      setImporting(false)
    }
  }

  const getStackLabel = (fullStack: any) => {
    if (fullStack === "React" || fullStack === true) return "React"
    if (fullStack === "Vue" || fullStack === false) return "Vue"
    return "React"
  }

  if (loading) {
    return (
      <div className="h-screen flex flex-col">
        <AppHeader breadcrumbs={[{ label: "Codegen" }]} />
        <div className="p-8">
          <Skeleton className="h-20 w-full mb-4" />
          <Skeleton className="h-20 w-full mb-4" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col">
      <AppHeader breadcrumbs={[{ label: "Codegen" }]} />
      <div className="flex justify-end px-6 pt-4">
        <Button onClick={() => setImportModalOpen(true)} variant="outline">
          <Upload className="mr-2 h-4 w-4" /> Import Template
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <div className="space-y-4">
          {codegens.map((item) => (
            <div
              key={item._id}
              className="border rounded-lg p-4 flex justify-between items-center hover:bg-gray-50 cursor-pointer"
              onClick={() => (window.location.href = `/main/codegen/${item._id}`)}
            >
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold">{item.title}</h3>
                  {item.isImported && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                      Imported
                    </span>
                  )}
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                    {getStackLabel(item.fullStack)}
                  </span>
                </div>
                <p className="text-sm text-gray-600">{item.description}</p>
                <p className="text-xs text-gray-400">
                  Exported: {item.exportCount ?? 0} times
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation()
                  handleExport(item._id, item.title)
                }}
              >
                <Download className="h-4 w-4" /> Export
              </Button>
            </div>
          ))}
        </div>
      </div>

      {importModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-[90vw] text-gray-900">
            <h2 className="text-xl font-bold mb-4">Import Template</h2>
            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="mb-4 w-full text-gray-900"
            />
            {selectedFile && (
              <div className="text-sm mb-4 text-gray-700">
                <p>File: {selectedFile.name}</p>
                <p>Size: {(selectedFile.size / 1024).toFixed(2)} KB</p>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setImportModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleImport} disabled={!selectedFile || importing}>
                {importing ? "Importing..." : "Import"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}