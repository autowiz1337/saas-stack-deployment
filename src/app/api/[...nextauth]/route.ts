import { GET, POST } from "@/server/auth";
export { GET, POST };
export const runtime = "edge";
// Unique comment to prevent symlink optimization on Windows
console.log("Auth route initialized");
