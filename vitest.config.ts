import { defineConfig } from "vitest/config";
import path from "node:path";

// 화면 없이 돌릴 수 있는 함수(lib)만 시험한다. 서울 DB·네트워크는 쓰지 않는다.
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
