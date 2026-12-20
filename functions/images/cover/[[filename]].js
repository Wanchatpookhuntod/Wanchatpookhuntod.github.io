export async function onRequestGet(context) {
  const { env, params } = context;
  const filename = params.filename; // Array of path segments or string depending on setup. For [[filename]], params.filename is array if slashes, or string.
  
  // Since we are in functions/images/cover/[[filename]].js
  // filename will capture everything after images/cover/
  
  // In Pages functions [[var]] captures array of path segments
  const path = Array.isArray(filename) ? filename.join('/') : filename;

  if (!path) {
    return new Response('Not Found', { status: 404 });
  }

  try {
    // params ยังเป็นรูปแบบ %E0%B8... จึงต้องถอดรหัสก่อน ไม่งั้นหาไฟล์ชื่อไทยใน R2 ไม่เจอ
    const key = `images/cover/${decodeURIComponent(path)}`;
    const object = env.BUCKET ? await env.BUCKET.get(key) : null;

    if (object === null) {
      // Functions ทำงานก่อนไฟล์ static เสมอ จึงต้องส่งต่อไปหาไฟล์ที่มากับเว็บเอง
      const asset = await env.ASSETS.fetch(context.request);
      const type = asset.headers.get('Content-Type') || '';
      // ถ้าไม่มีไฟล์ Pages อาจตอบเป็น index.html แทน จึงต้องเช็กว่าเป็นรูปจริง
      if (asset.status === 304 || (asset.ok && type.startsWith('image/'))) {
        return asset;
      }
      return new Response('Image not found', { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set('etag', object.httpEtag);
    // Ensure cache control
    headers.set('Cache-Control', 'public, max-age=31536000');

    return new Response(object.body, {
      headers,
    });
  } catch (err) {
    return new Response('Error loading image', { status: 500 });
  }
}
