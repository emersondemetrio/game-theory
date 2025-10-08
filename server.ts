const PORT = Number(process.env.PORT || 3000);

const server = Bun.serve({
  port: PORT,
  fetch(req) {
    const url = new URL(req.url);
    let pathname = url.pathname;
    if (pathname === '/') pathname = '/index.html';
    const filePath = `${import.meta.dir}/public${pathname}`;
    try {
      const file = Bun.file(filePath);
      if (!file.size) return new Response('Not Found', { status: 404 });
      return new Response(file);
    } catch {
      return new Response('Not Found', { status: 404 });
    }
  },
});

console.log(`listening on http://localhost:${PORT}`);


