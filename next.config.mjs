// output: "standalone" menghasilkan server mandiri (.next/standalone) yang dibungkus Electron untuk versi .exe.
// Di Vercel pengaturan ini tidak mengubah apa pun.
const nextConfig = { output: "standalone", serverExternalPackages: ["exceljs"] };
export default nextConfig;
