export async function onRequestGet(context) {
  try {
    const { env } = context;
    let object = null;

    // 1. Try to get from R2 if BUCKET is bound
    // ถ้า R2 ขัดข้อง ให้ตอบ error (catch ด้านล่าง) ห้ามส่งสำเนาเก่าแทน
    // เพราะหน้าแอดมินจะบันทึกสำเนาเก่านั้นทับข้อมูลจริง
    if (env.BUCKET) {
      object = await env.BUCKET.get('data/videos.json');
    }

    // 2. If not found in R2, fallback to static asset
    if (object === null) {
      console.log('Falling back to static videos.json...');

      // Use env.ASSETS.fetch for Cloudflare Pages assets if available
      // otherwise fallback to normal fetch
      const url = new URL(context.request.url);
      const staticUrl = `${url.origin}/data/videos.json`;

      let response;
      if (env.ASSETS) {
        response = await env.ASSETS.fetch(staticUrl);
      } else {
        response = await fetch(staticUrl);
      }

      if (response.ok) {
        return response;
      }
      return new Response(JSON.stringify({ error: 'videos.json not found' }), {
        status: 502,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    headers.set('Content-Type', 'application/json');
    headers.set('Access-Control-Allow-Origin', '*');
    headers.set('Cache-Control', 'no-store');

    return new Response(object.body, {
      headers,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}