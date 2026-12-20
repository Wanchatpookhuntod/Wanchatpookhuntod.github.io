// _middleware.js ตรวจรหัสผ่านให้แล้ว ถ้ามาถึงตรงนี้แปลว่ารหัสถูกต้อง
export async function onRequestPost() {
  return new Response(JSON.stringify({ success: true }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}
