// ตรวจสิทธิ์ทุกคำขอที่แก้ไขข้อมูลใต้ /api/ (คำขอแบบอ่านอย่างเดียวผ่านได้)
// รหัสผ่านมาจาก secret ชื่อ ADMIN_PASSWORD ใน Cloudflare Pages ห้ามใส่ไว้ในโค้ด

const READ_ONLY_METHODS = ['GET', 'HEAD', 'OPTIONS'];

function jsonError(status, error) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}

async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

// เทียบค่าแฮชครบทุกไบต์ เวลาที่ใช้จึงไม่บอกใบ้ว่ารหัสถูกไปกี่ตัว
async function safeEqual(a, b) {
  const [hashA, hashB] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < hashA.length; i++) {
    diff |= hashA[i] ^ hashB[i];
  }
  return diff === 0;
}

export async function onRequest(context) {
  const { request, env, next } = context;

  if (READ_ONLY_METHODS.includes(request.method)) {
    return next();
  }

  // ยังไม่ได้ตั้งรหัส = ปิดการแก้ไขทั้งหมด
  if (!env.ADMIN_PASSWORD) {
    return jsonError(503, 'ADMIN_PASSWORD is not configured');
  }

  // ฝั่งเว็บเข้ารหัสด้วย encodeURIComponent เพราะ header ใส่อักษรไทยตรง ๆ ไม่ได้
  const header = request.headers.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !(await safeEqual(token, encodeURIComponent(env.ADMIN_PASSWORD)))) {
    return jsonError(401, 'Unauthorized');
  }

  return next();
}
