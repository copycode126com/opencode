import { Hono } from "hono"
import { describeRoute, validator, resolver } from "hono-openapi"
import z from "zod"
import { File } from "../../file"
import { Ripgrep } from "../../file/ripgrep"
import { LSP } from "../../lsp"
import { Instance } from "../../project/instance"
import { lazy } from "../../util/lazy"

export const FileRoutes = lazy(() =>
  new Hono()
    .get(
      "/find",
      describeRoute({
        summary: "Find text",
        description: "Search for text patterns across files in the project using ripgrep.",
        operationId: "find.text",
        responses: {
          200: {
            description: "Matches",
            content: {
              "application/json": {
                schema: resolver(Ripgrep.Match.shape.data.array()),
              },
            },
          },
        },
      }),
      validator(
        "query",
        z.object({
          pattern: z.string(),
        }),
      ),
      async (c) => {
        const pattern = c.req.valid("query").pattern
        const result = await Ripgrep.search({
          cwd: Instance.directory,
          pattern,
          limit: 10,
        })
        return c.json(result)
      },
    )
    .get(
      "/find/file",
      describeRoute({
        summary: "Find files",
        description: "Search for files or directories by name or pattern in the project directory.",
        operationId: "find.files",
        responses: {
          200: {
            description: "File paths",
            content: {
              "application/json": {
                schema: resolver(z.string().array()),
              },
            },
          },
        },
      }),
      validator(
        "query",
        z.object({
          query: z.string(),
          dirs: z.enum(["true", "false"]).optional(),
          type: z.enum(["file", "directory"]).optional(),
          limit: z.coerce.number().int().min(1).max(200).optional(),
        }),
      ),
      async (c) => {
        const query = c.req.valid("query").query
        const dirs = c.req.valid("query").dirs
        const type = c.req.valid("query").type
        const limit = c.req.valid("query").limit
        const results = await File.search({
          query,
          limit: limit ?? 10,
          dirs: dirs !== "false",
          type,
        })
        return c.json(results)
      },
    )
    .get(
      "/find/symbol",
      describeRoute({
        summary: "Find symbols",
        description: "Search for workspace symbols like functions, classes, and variables using LSP.",
        operationId: "find.symbols",
        responses: {
          200: {
            description: "Symbols",
            content: {
              "application/json": {
                schema: resolver(LSP.Symbol.array()),
              },
            },
          },
        },
      }),
      validator(
        "query",
        z.object({
          query: z.string(),
        }),
      ),
      async (c) => {
        /*
      const query = c.req.valid("query").query
      const result = await LSP.workspaceSymbol(query)
      return c.json(result)
      */
        return c.json([])
      },
    )
    .get(
      "/file",
      describeRoute({
        summary: "List files",
        description: "List files and directories in a specified path.",
        operationId: "file.list",
        responses: {
          200: {
            description: "Files and directories",
            content: {
              "application/json": {
                schema: resolver(File.Node.array()),
              },
            },
          },
        },
      }),
      validator(
        "query",
        z.object({
          path: z.string(),
        }),
      ),
      async (c) => {
        const path = c.req.valid("query").path
        const content = await File.list(path)
        return c.json(content)
      },
    )
    .get(
      "/file/content",
      describeRoute({
        summary: "Read file",
        description: "Read the content of a specified file.",
        operationId: "file.read",
        responses: {
          200: {
            description: "File content",
            content: {
              "application/json": {
                schema: resolver(File.Content),
              },
            },
          },
        },
      }),
      validator(
        "query",
        z.object({
          path: z.string(),
        }),
      ),
      async (c) => {
        const path = c.req.valid("query").path
        const content = await File.read(path)
        return c.json(content)
      },
    )
    .get(
      "/file/status",
      describeRoute({
        summary: "Get file status",
        description: "Get the git status of all files in the project.",
        operationId: "file.status",
        responses: {
          200: {
            description: "File status",
            content: {
              "application/json": {
                schema: resolver(File.Info.array()),
              },
            },
          },
        },
      }),
      async (c) => {
        const content = await File.status()
        return c.json(content)
      },
    )
    .post(
      "/file/upload",
      describeRoute({
        summary: "Upload file",
        description: "Upload a file to a specified path in the project.",
        operationId: "file.upload",
        responses: {
          200: {
            description: "Upload result",
            content: {
              "application/json": {
                schema: resolver(
                  z.object({
                    path: z.string(),
                    name: z.string(),
                    size: z.number(),
                    success: z.boolean(),
                  }),
                ),
              },
            },
          },
        },
      }),
      validator(
        "query",
        z.object({
          path: z.string(),
        }),
      ),
      async (c) => {
        const path = c.req.valid("query").path

        // Get file from form data or raw body
        const contentType = c.req.header("content-type") || ""
        let content: Buffer

        if (contentType.includes("multipart/form-data")) {
          const formData = await c.req.formData()
          const file = formData.get("file") as File | null
          if (!file) {
            return c.json({ error: "No file provided" }, 400)
          }
          content = Buffer.from(await file.arrayBuffer())
        } else if (contentType.includes("application/octet-stream")) {
          const arrayBuffer = await c.req.arrayBuffer()
          content = Buffer.from(arrayBuffer)
        } else {
          return c.json({ error: "Invalid content type. Use multipart/form-data or application/octet-stream" }, 400)
        }

        const result = await File.upload({ path, content })
        return c.json(result)
      },
    )
    .delete(
      "/file/delete",
      describeRoute({
        summary: "Delete file or directory",
        description: "Delete a file or directory at the specified path in the project. Directories are deleted recursively.",
        operationId: "file.delete",
        responses: {
          200: {
            description: "Delete result",
            content: {
              "application/json": {
                schema: resolver(
                  z.object({
                    path: z.string(),
                    type: z.enum(["file", "directory"]),
                    success: z.boolean(),
                  }),
                ),
              },
            },
          },
        },
      }),
      validator(
        "query",
        z.object({
          path: z.string(),
        }),
      ),
      async (c) => {
        const path = c.req.valid("query").path
        const result = await File.deleteFile({ path })
        return c.json(result)
      },
    )
    .get(
      "/file/download",
      describeRoute({
        summary: "Download file",
        description: "Download a file from the project.",
        operationId: "file.download",
        responses: {
          200: {
            description: "File content",
          },
          404: {
            description: "File not found",
          },
        },
      }),
      validator(
        "query",
        z.object({
          path: z.string(),
        }),
      ),
      async (c) => {
        const path = c.req.valid("query").path
        const result = await File.download(path)

        if (!result) {
          return c.json({ error: "File not found" }, 404)
        }

        // Extract filename from path
        const filename = path.split("/").pop() || path

        // Set headers for file download
        c.header("Content-Disposition", `attachment; filename="${encodeURIComponent(filename)}"`)
        c.header("Content-Type", "application/octet-stream")

        // Convert Buffer to ArrayBuffer for Hono response
        return c.body(new Uint8Array(result.content))
      },
    )
    .post(
      "/file/move",
      describeRoute({
        summary: "Move file or directory",
        description: "Move a file or directory to a new location.",
        operationId: "file.move",
        responses: {
          200: {
            description: "Move result",
            content: {
              "application/json": {
                schema: resolver(
                  z.object({
                    source: z.string(),
                    destination: z.string(),
                    type: z.enum(["file", "directory"]),
                    success: z.boolean(),
                  }),
                ),
              },
            },
          },
        },
      }),
      validator(
        "json",
        z.object({
          source: z.string(),
          destination: z.string(),
        }),
      ),
      async (c) => {
        const { source, destination } = c.req.valid("json")
        const result = await File.move({ source, destination })
        return c.json(result)
      },
    )
    .post(
      "/file/directory",
      describeRoute({
        summary: "Create directory",
        description: "Create a new directory in the project.",
        operationId: "file.createDirectory",
        responses: {
          200: {
            description: "Create directory result",
            content: {
              "application/json": {
                schema: resolver(
                  z.object({
                    path: z.string(),
                    success: z.boolean(),
                  }),
                ),
              },
            },
          },
        },
      }),
      validator(
        "json",
        z.object({
          path: z.string(),
        }),
      ),
      async (c) => {
        try {
          const { path } = c.req.valid("json")
          const result = await File.createDirectory({ path })
          return c.json(result)
        } catch (error) {
          const message = error instanceof Error ? error.message : "Failed to create directory"
          return c.json({ error: message }, 400)
        }
      },
    ),
)
