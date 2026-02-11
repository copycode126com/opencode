// 测试下载 API
const directory = process.cwd()
const filePath = "test.txt"

fetch(`http://localhost:4096/file/download?path=${encodeURIComponent(filePath)}`, {
  method: "GET",
  headers: {
    "x-opencode-directory": directory,
  },
})
  .then(async (response) => {
    console.log("状态码:", response.status)
    console.log("Content-Type:", response.headers.get("Content-Type"))
    console.log("Content-Disposition:", response.headers.get("Content-Disposition"))

    const contentType = response.headers.get("Content-Type")
    if (contentType?.includes("application/json")) {
      const json = await response.json()
      console.log("JSON 响应:", json)
    } else if (contentType?.includes("text/html")) {
      const text = await response.text()
      console.log("HTML 响应（前200字符）:", text.substring(0, 200))
    } else {
      const buffer = await response.arrayBuffer()
      console.log("二进制响应，长度:", buffer.byteLength)
    }
  })
  .catch((error) => {
    console.error("请求失败:", error)
  })
